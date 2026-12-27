import {expect,test} from 'vitest'
import {openLibrary} from '../src/core/library'
import {execute} from '../src/core/commands'
import {validateRendererCommand} from '../src/core/commandBoundary'
import {estimateRoleHeight} from '../src/core/rhythm'
import {resolveTypography} from '../src/core/typography'
import {textDocument} from '../src/core/types'
function setup(){
 const l=openLibrary(':memory:')
 const p=execute(l,{type:'createProject',name:'A'}).projects[0].id
 const q=execute(l,{type:'createProject',name:'B'}).projects[1].id
 const make=(projectId:string,name:string)=>{
  const w=execute(l,{type:'create',kind:'Canvas',name,projectId})
  const a=l.add(w.id,{x:0,y:0,width:220},textDocument('Heading'))
  l.setTextRole([a.id],{role:'heading'})
  const height=estimateRoleHeight(l.placement(a.id),resolveTypography(execute(l,{type:'uiSettings'}),projectId,w.id))
  const b=l.add(w.id,{x:0,y:height+13,width:220},textDocument('Body'))
  const far=l.add(w.id,{x:0,y:900,width:220},textDocument('Unrelated'))
  return {w,a,b,far,height}
 }
 return {l,p,q,a:make(p,'A canvas'),b:make(q,'B canvas')}
}
test('project update and reset reflow only established old-profile runs in scope',()=>{
 const {l,p,a,b}=setup()
 try{
  const before=l.readWorkspace(b.w.id)
  const result=execute(l,{type:'setTypography',patch:{scope:'project',id:p,patch:{vertical:{heading:{body:34}}}}})
  expect(result.blocked).toEqual([])
  expect(l.placement(a.b.id).y).toBeCloseTo(a.height+34)
  expect(l.readWorkspace(b.w.id)).toEqual(before);expect(l.placement(a.far.id).y).toBe(900)
  l.updateTypographyProfile({scope:'project',id:p,patch:null})
  expect(l.placement(a.b.id).y).toBeCloseTo(a.height+13)
 }finally{l.close()}
})
test('global size updates preserve explicit workspace overrides; base size follows same propagation',()=>{
 const {l,p,q,a,b}=setup()
 try{
  l.updateTypographyProfile({scope:'workspace',id:b.w.id,patch:{roles:{heading:{size:37}}}})
  const oldB=l.readWorkspace(b.w.id)
  l.updateTypographyProfile({scope:'global',patch:{roles:{heading:{size:42}}}})
  expect(l.placement(a.b.id).y).toBeGreaterThan(a.height+13)
  expect(l.readWorkspace(b.w.id)).toEqual(oldB)
  l.updateTypographyProfile({scope:'global',patch:{roles:{heading:{size:null}}}})
  expect(l.placement(a.b.id).y).toBeCloseTo(a.height+13)
  execute(l,{type:'setUISettings',patch:{canvasFontSize:16}})
  expect(l.placement(a.b.id).y).toBeGreaterThan(a.height+13)
  expect(l.readWorkspace(b.w.id)).toEqual(oldB)
 }finally{l.close()}
})
test('invalid patches and unknown scopes fail closed; project move alone does not teleport',()=>{
 const {l,p,q,a,b}=setup()
 try{
  const prior=execute(l,{type:'uiSettings'}),snap=l.readWorkspace(a.w.id)
  expect(()=>l.updateTypographyProfile({scope:'project',id:p,patch:{vertical:{heading:{body:-1}}}})).toThrow()
  expect(()=>l.updateTypographyProfile({scope:'project',id:'missing',patch:{magnetic:false}})).toThrow()
  expect(()=>validateRendererCommand({type:'setTypography',patch:{scope:'workspace',id:a.w.id,patch:{spacing:{magnetic:false}}}})).toThrow()
  expect(()=>execute(l,{type:'setUISettings',patch:{typography:prior.typography}})).toThrow()
  expect(execute(l,{type:'uiSettings'})).toEqual(prior);expect(l.readWorkspace(a.w.id)).toEqual(snap)
  l.updateTypographyProfile({scope:'project',id:q,patch:{vertical:{heading:{body:34}}}})
  execute(l,{type:'moveWorkspaceProject',id:a.w.id,projectId:q})
  expect(l.readWorkspace(a.w.id)).toEqual(snap)
 }finally{l.close()}
})
test('locked downstream is reported but valid preference persists and independent workspace still reflows',()=>{
 const {l,a,b}=setup()
 try{
  l.flags([a.b.id],{locked:true})
  const before=l.placement(a.b.id)
  const result=l.updateTypographyProfile({scope:'global',patch:{spacing:{vertical:{heading:{body:34}}}}})
  expect(result.blocked).toContain(a.b.id);expect(l.placement(a.b.id)).toEqual(before)
  expect(l.placement(b.b.id).y).toBeCloseTo(b.height+34)
  expect(result.ui.typography.global.spacing.vertical.heading.body).toBe(34)
 }finally{l.close()}
})
test('native measured heading envelope is recognized with a locked leading anchor',()=>{
 const l=openLibrary(':memory:')
 try{
  const p=execute(l,{type:'createProject',name:'Native'}).projects[0].id,w=execute(l,{type:'create',kind:'Canvas',name:'Native',projectId:p})
  const h=l.add(w.id,{x:30,y:30,width:220},textDocument('Anchor')),b=l.add(w.id,{x:30,y:128.6484375,width:220},textDocument('Body')),n=l.add(w.id,{x:30,y:193.9984375,width:220},textDocument('Downstream'))
  l.db.prepare("UPDATE placements SET textRole='heading',locked=1 WHERE id=?").run(h.id);l.db.prepare("UPDATE placements SET textRole='subheading' WHERE id=?").run(b.id)
  const profile=resolveTypography(execute(l,{type:'uiSettings'}),p,w.id)
  expect(estimateRoleHeight(l.placement(h.id),profile)).toBeCloseTo(77.65,1)
  const result=l.updateTypographyProfile({scope:'project',id:p,patch:{vertical:{heading:{subheading:34}}}})
  expect(result.blocked).toEqual([]);expect(l.placement(h.id).y).toBe(30);expect(l.placement(b.id).y).toBeCloseTo(141.65,1);expect(l.placement(n.id).y).toBeCloseTo(207,1)
 }finally{l.close()}
})
