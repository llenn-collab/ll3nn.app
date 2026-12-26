import {expect,it} from 'vitest'
import {openLibrary} from '../src/core/library'
import {structuralSelection,sectionStructuralSelection} from '../src/core/canvasControls'
import {execute} from '../src/core/commands'
import {pathOf} from '../src/core/groups'
import {fixtureById,catalogue} from '../src/ui/t3/catalogue'
import {generatedProjectColor} from '../src/ui/t3/ProjectMonogram'
import {projectMonogram} from '../src/ui/t3/projectMonogramText'
const setup=()=>{const l=openLibrary(':memory:'),w=l.createWorkspace('Canvas','Structure'),[a,b,c,d]=[0,130,300,600].map(x=>l.add(w.id,{x,y:100,width:100}));return {l,w,a,b,c,d}}
it('nested structural selection groups only sibling units and preserves outer membership',()=>{
 const {l,w,a,b,c,d}=setup()
 try{
  const inner=l.group([a.id,b.id])[0].groupId!,outer=l.group([a.id,c.id])[0].groupId!
  const v=l.readWorkspace(w.id)
  expect(structuralSelection(v,[a.id])).toMatchObject({disabled:true,kind:'group'})
  expect(structuralSelection(v,[a.id,b.id])).toMatchObject({disabled:false,kind:'ungroup'})
  expect(structuralSelection(v,[a.id,c.id])).toMatchObject({disabled:true})
  expect(structuralSelection(v,[a.id,b.id,d.id])).toMatchObject({disabled:true})
  // ungroup the inner and regroup two direct siblings inside the outer
  l.ungroup([a.id,b.id]);const before=l.readWorkspace(w.id)
  expect(structuralSelection(before,[a.id,b.id])).toMatchObject({disabled:false,kind:'group'})
  execute(l,{type:'group',ids:[a.id,b.id],exact:true})
  expect(pathOf(l.placement(a.id)).map(g=>g.id)).toEqual([outer,expect.any(String)])
  expect(pathOf(l.placement(c.id)).map(g=>g.id)).toEqual([outer])
  l.undo(w.id);expect(l.readWorkspace(w.id)).toEqual(before)
 }finally{l.close()}
})
it('groups sibling sections in an atomic parent, keeps coordinates and internal edges, blanks new outer explanation',()=>{
 const {l,w,a,b,c,d}=setup()
 try{
  const aS=l.createSection(w.id,'A',{x:-24,y:56,width:160,height:160},[a.id]),bS=l.createSection(w.id,'B',{x:106,y:56,width:160,height:160},[b.id])
  const internal=l.connect(aS.id,bS.id,'internal','section','section'),outer=l.connect(aS.id,d.id,'clear','section')
  const before=l.readWorkspace(w.id)
  expect(sectionStructuralSelection(before,[aS.id,bS.id])).toMatchObject({kind:'group',disabled:false})
  const wrapper=execute(l,{type:'groupSections',ids:[aS.id,bS.id]})
  const after=l.readWorkspace(w.id)
  expect(after.sections!.filter(s=>s.parentId===wrapper.id).map(s=>s.id)).toEqual([aS.id,bS.id])
  expect(after.placements).toEqual(before.placements)
  expect(after.connections.find(e=>e.id===internal.id)).toEqual(internal)
  expect(after.connections.find(e=>e.id===outer.id)).toMatchObject({fromKind:'section',fromId:wrapper.id,explanation:''})
  expect(sectionStructuralSelection(after,[wrapper.id])).toMatchObject({kind:'ungroup',disabled:false})
  l.undo(w.id);expect(l.readWorkspace(w.id)).toEqual(before)
  l.redo(w.id);expect(l.readWorkspace(w.id)).toEqual(after)
  l.deleteSection(wrapper.id);expect(l.readWorkspace(w.id).sections!.every(s=>s.parentId===null)).toBe(true)
  l.flags([a.id],{locked:true});const locked=l.readWorkspace(w.id)
  expect(sectionStructuralSelection(locked,[aS.id,bS.id]).disabled).toBe(true)
  expect(()=>l.groupSections([aS.id,bS.id])).toThrow(/lock/i);expect(l.readWorkspace(w.id)).toEqual(locked)
 }finally{l.close()}
})
it('sectioning a direct member does not wrap its entire group',()=>{
 const {l,w,a,b,c}=setup()
 try{
  const g=l.group([a.id,b.id])[0].groupId!
  const s=execute(l,{type:'createSection',workspaceId:w.id,title:'Direct',geometry:{x:0,y:0,width:160,height:200},ids:[a.id],exact:true})
  expect(l.placement(a.id)).toMatchObject({sectionId:s.id,groupId:null})
  expect(l.placement(b.id)).toMatchObject({sectionId:null,groupId:g})
 }finally{l.close()}
})
it('name-derived identity matches every pinned identity resolver and owner vectors',()=>{
 for(const f of catalogue.fixtures.filter(f=>f.family==='identity'&&f.verification==='pinned-resolver')){
  const {name}=f.input as {name:string}
  expect({monogram:projectMonogram(name),color:generatedProjectColor(name)}).toEqual(f.expected)
 }
 expect(generatedProjectColor('Alpha')).toBe('orange');expect(generatedProjectColor('Blue Sky')).toBe('violet');expect(generatedProjectColor('Beta')).toBe('pink')
 expect(generatedProjectColor('  SAMPLE PROJECT  ')).toBe(generatedProjectColor('sample project'))
})
