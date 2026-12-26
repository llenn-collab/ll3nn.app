import {seedLegacyGeometry} from './helpers/legacyGeometry'
import {expect,it} from 'vitest'
import {openLibrary} from '../src/core/library'
import {execute,defaultUISettings} from '../src/core/commands'
import {resetFibonacciSettings,spacingPolicy} from '../src/core/preferences'
import {evaluateSpatial} from '../src/core/spatialGrammar'
import {estimatePortableHeight,interpretPaste} from '../src/core/portable'
import {textDocument} from '../src/core/types'
const setup=()=>{const l=openLibrary(':memory:'),w=l.createWorkspace('Canvas','Spacing fixture');return {l,w}}
const report=(l:ReturnType<typeof openLibrary>,id:string)=>{const v=l.readWorkspace(id);return evaluateSpatial({placements:v.placements,sections:v.sections,heights:Object.fromEntries(v.placements.map(p=>[p.id,estimatePortableHeight(p)]))},spacingPolicy(execute(l,{type:'uiSettings'})))}
it('empty normalization is a harmless no-op and settings never implicitly move geometry',()=>{
 const {l,w}=setup()
 try{
  expect(l.normalizeSpacing(w.id)).toBe(true)
  const [a,b]=seedLegacyGeometry(l,()=>[l.add(w.id,{x:0,y:0,width:100}),l.add(w.id,{x:117,y:0,width:100})])
  execute(l,{type:'setUISettings',patch:{fibonacciMin:13,fibonacciMax:21,preferredGap:8,hierarchyGap:55,sidebarWidth:333}})
  expect(execute(l,{type:'uiSettings'})).toMatchObject({fibonacciMin:13,fibonacciMax:21,preferredGap:13,hierarchyGap:21})
  expect(l.placement(b.id).x).toBe(117)
  execute(l,{type:'setUISettings',patch:resetFibonacciSettings(execute(l,{type:'uiSettings'}))})
  expect(execute(l,{type:'uiSettings'})).toMatchObject({fibonacciMin:1,fibonacciMax:121393,preferredGap:13,sidebarWidth:333})
  expect(l.placement(a.id).x).toBe(0)
 }finally{l.close()}
})
it('normalizes child scopes before outer envelopes and restores exact coordinates on undo',()=>{
 const {l,w}=setup()
 try{
  const [a,b,c]=seedLegacyGeometry(l,()=>[l.add(w.id,{x:0,y:0,width:100}),l.add(w.id,{x:117,y:0,width:100}),l.add(w.id,{x:230,y:0,width:100})])
  l.group([a.id,b.id]);const before=l.readWorkspace(w.id)
  expect(report(l,w.id).ok).toBe(false)
  l.normalizeSpacing(w.id);expect(report(l,w.id).ok).toBe(true)
  const after=l.readWorkspace(w.id)
  l.undo(w.id);expect(l.readWorkspace(w.id)).toEqual(before)
  l.redo(w.id);expect(l.readWorkspace(w.id)).toEqual(after)
 }finally{l.close()}
})
it('normalization translates an unlocked section as a rigid subtree and is atomic on locked failure',()=>{
 const {l,w}=setup()
 try{
  const a=l.add(w.id,{x:250,y:44,width:100}),b=l.add(w.id,{x:0,y:0,width:100})
  const s=l.createSection(w.id,'Section',{x:117,y:0,width:300,height:200},[a.id])
  const before=l.readWorkspace(w.id)
  l.flags([b.id],{locked:true})
  l.normalizeSpacing(w.id);expect(report(l,w.id).ok).toBe(true)
  const after=l.readWorkspace(w.id),section=after.sections!.find(t=>t.id===s.id)!
  expect(l.placement(a.id).x-section.x).toBe(a.x-s.x)
  l.undo(w.id)
  expect(l.placement(a.id).x).toBe(a.x)
  l.updateSection(s.id,{locked:true})
  const locked=l.readWorkspace(w.id)
  expect(()=>l.normalizeSpacing(w.id)).toThrow()
  expect(l.readWorkspace(w.id)).toEqual(locked)
 }finally{l.close()}
})
it('preferred gap affects generated capture and import placements with preview parity',()=>{
 const {l,w}=setup()
 try{
  execute(l,{type:'setUISettings',patch:{preferredGap:21}})
  const ps=l.captureBatch(w.id,{x:0,y:0,width:100},[{kind:'text',content:textDocument('a')},{kind:'text',content:textDocument('b')}],'test',l.sessionId)
  expect(ps[1].x-ps[0].x-ps[0].width).toBe(21)
  const pkg=interpretPaste('a').document
  const second=l.createWorkspace('Canvas','Source');l.add(second.id,{x:0,y:0,width:100});l.add(second.id,{x:200,y:0,width:100})
  const doc=l.exportPortable({workspaceIds:[second.id],outside:'omit'})
  const preview=execute(l,{type:'previewPortable',destination:null,document:doc,offset:{x:0,y:0},layout:'horizontal flow'})
  const result=l.importPortable(null,doc,{x:0,y:0},'horizontal flow')
  const placements=l.readWorkspace(result.workspaceIds[0]).placements.sort((a,b)=>a.x-b.x)
  expect(placements[1].x-placements[0].x-placements[0].width).toBe(21)
  expect(placements.map(p=>p.x)).toEqual(Object.values(preview.positions).map(p=>p.x))
  expect(pkg.workspaces).toHaveLength(1)
 }finally{l.close()}
})
it('hierarchy Tidy uses its own preference without changing root Tidy',()=>{
 const {l,w}=setup()
 try{
  const a=l.add(w.id,{x:0,y:0,width:100}),b=l.add(w.id,{x:180,y:0,width:100})
  execute(l,{type:'setUISettings',patch:{preferredGap:21,hierarchyGap:34}})
  l.tidy([a.id,b.id]);expect(l.placement(b.id).x-l.placement(a.id).x-100).toBe(21)
  const c=l.add(w.id,{x:500,y:0,width:100});l.group([a.id,b.id,c.id]);l.tidy([a.id,b.id],undefined,true)
  expect(l.placement(b.id).x-l.placement(a.id).x-100).toBe(34)
 }finally{l.close()}
})
it('duplicates land at the preferred gap from the original instead of overlapping it',()=>{
 const {l,w}=setup()
 try{
  const a=l.add(w.id,{x:0,y:0,width:100})
  execute(l,{type:'setUISettings',patch:{preferredGap:34}})
  const [copy]=l.duplicateSelection([a.id])
  expect(copy).toMatchObject({x:134,y:0,width:100})
  expect(l.placement(a.id).x).toBe(0)
 }finally{l.close()}
})
