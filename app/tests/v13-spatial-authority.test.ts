import {expect,it} from 'vitest'
import {openLibrary} from '../src/core/library'
import {evaluateSpatial} from '../src/core/spatialGrammar'
import {defaultSpacingPolicy} from '../src/core/spatialGrammar'
import {estimatePortableHeight} from '../src/core/portable'

const setup=()=>{const l=openLibrary(':memory:');const w=l.createWorkspace('Canvas','Authority');return {l,w}}
const box=(x:number)=>({x,y:0,width:100})
const compliant=(l:ReturnType<typeof openLibrary>,id:string)=>{
 const view=l.readWorkspace(id)
 return evaluateSpatial({placements:view.placements,sections:view.sections,heights:Object.fromEntries(view.placements.map(p=>[p.id,estimatePortableHeight(p)]))},defaultSpacingPolicy)
}
it('collective root move preserves internal offsets and commits a permitted exterior gap',()=>{
 const {l,w}=setup()
 try{
  const a=l.add(w.id,box(0)),b=l.add(w.id,box(113)),c=l.add(w.id,box(226))
  l.flags([a.id],{locked:true})
  const before=l.readWorkspace(w.id)
  const moved=l.transformSelection([b.id,c.id],{x:b.x,y:b.y},{x:4,y:0},1)
  expect(compliant(l,w.id).violations).toEqual([])
  expect(l.placement(b.id).x).toBe(121)
  expect(l.placement(c.id).x-l.placement(b.id).x).toBe(113)
  expect(moved).toEqual([l.placement(b.id),l.placement(c.id)])
  l.undo(w.id);expect(l.readWorkspace(w.id)).toEqual(before)
 }finally{l.close()}
})
it('group movement treats its envelope as one spatial unit',()=>{
 const {l,w}=setup()
 try{
  const a=l.add(w.id,box(0)),b=l.add(w.id,box(113)),c=l.add(w.id,box(226))
  l.flags([a.id],{locked:true});l.group([b.id,c.id])
  l.transformSelection([b.id],{x:b.x,y:b.y},{x:4,y:0},1)
  expect(compliant(l,w.id).violations).toEqual([])
  expect(l.placement(b.id).x).toBe(121)
  expect(l.placement(c.id).x-l.placement(b.id).x).toBe(113)
 }finally{l.close()}
})
it('Pull uses destination spatial policy and retains source identity',()=>{
 const {l,w}=setup()
 try{
  const source=l.createWorkspace('Canvas','Source'),p=l.add(source.id,box(0))
  l.add(w.id,box(0))
  const pulled=l.pull(p.id,w.id,box(117),p.revisionId)
  expect(pulled.x).toBe(121);expect(pulled.originId).toBe(p.id)
  expect(compliant(l,w.id).violations).toEqual([])
  expect(l.placement(p.id)).toEqual(p)
  l.undo(w.id);expect(l.readWorkspace(w.id).placements).toHaveLength(1)
 }finally{l.close()}
})
it('group keyboard nudge uses the same root envelope authority',()=>{
 const {l,w}=setup()
 try{
  const a=l.add(w.id,box(0)),b=l.add(w.id,box(113)),c=l.add(w.id,box(226))
  l.flags([a.id],{locked:true});l.group([b.id,c.id])
  l.arrangeSelection([b.id],'nudge',4,0)
  expect(l.placement(b.id).x).toBe(121)
  expect(l.placement(c.id).x-l.placement(b.id).x).toBe(113)
  expect(compliant(l,w.id).violations).toEqual([])
 }finally{l.close()}
})
it('checked collective layout commits the same rigid translation without splitting a group',()=>{
 const {l,w}=setup()
 try{
  const a=l.add(w.id,box(0)),b=l.add(w.id,box(113)),c=l.add(w.id,box(226))
  l.flags([a.id],{locked:true});l.group([b.id,c.id])
  const old=[l.placement(b.id),l.placement(c.id)]
  const heights={[a.id]:100,[b.id]:100,[c.id]:100}
  l.applyLayout(old.map(p=>({id:p.id,expected:{x:p.x,y:p.y,width:p.width,revisionId:p.revisionId},geometry:{x:p.x+4,y:p.y,width:p.width}})),heights)
  expect(l.placement(b.id).x).toBe(121);expect(l.placement(c.id).x).toBe(234)
  expect(compliant(l,w.id).violations).toEqual([])
 }finally{l.close()}
})
it('moving a root section translates its complete subtree to a compliant gap',()=>{
 const {l,w}=setup()
 try{
  const a=l.add(w.id,box(0)),b=l.add(w.id,box(113))
  const s=l.createSection(w.id,'Section',{...box(113),height:100},[b.id])
  l.flags([a.id],{locked:true})
  const before=l.readWorkspace(w.id)
  const moved=l.updateSection(s.id,{x:117})
  expect(moved.x).toBe(121);expect(l.placement(b.id).x).toBe(121)
  expect(compliant(l,w.id).violations).toEqual([])
  l.undo(w.id);expect(l.readWorkspace(w.id)).toEqual(before)
 }finally{l.close()}
})
it('Pull of a whole group places its envelope without changing its inner offsets',()=>{
 const {l,w}=setup()
 try{
  const source=l.createWorkspace('Canvas','Source'),b=l.add(source.id,box(0)),c=l.add(source.id,box(113))
  l.group([b.id,c.id]);l.add(w.id,box(0))
  const copy=l.pull(b.id,w.id,box(117),b.revisionId,true)
  expect(copy.x).toBe(121)
  const peer=l.readWorkspace(w.id).placements.find(p=>p.originId===c.id)!
  expect(peer.x-copy.x).toBe(113);expect(peer.groupId).toBe(copy.groupId)
  expect(compliant(l,w.id).violations).toEqual([])
 }finally{l.close()}
})
it('a direct one-item capture uses strict destination spacing and its receipt reports committed geometry',()=>{
 const {l,w}=setup()
 try{
  l.add(w.id,box(0))
  const entries=[{kind:'text' as const,content:{type:'doc',content:[{type:'paragraph'}]}}]
  const [copy]=l.captureBatch(w.id,box(117),entries,'strict-capture',l.sessionId)
  expect(copy.x).toBe(121)
  expect(l.captureBatch(w.id,box(117),entries,'strict-capture',l.sessionId)).toEqual([copy])
  expect(compliant(l,w.id).violations).toEqual([])
 }finally{l.close()}
})
it('equal-distance rigid translation prefers the larger gap on either side',()=>{
 const {l,w}=setup()
 try{
  const a=l.add(w.id,box(0)),b=l.add(w.id,box(113)),c=l.add(w.id,box(226))
  l.group([a.id,b.id]);l.flags([c.id],{locked:true})
  l.transformSelection([a.id],{x:0,y:0},{x:-4,y:0},1)
  expect(l.placement(a.id).x).toBe(-8)
  expect(l.placement(c.id).x-l.placement(b.id).x-100).toBe(21)
 }finally{l.close()}
})
it('native section gesture geometry and checked database commit share the frozen world measurements',async()=>{
 const {l,w}=setup()
 try{
  const {sectionDrag}=await import('../src/ui/spatial')
  const a=l.add(w.id,box(0)),b=l.add(w.id,box(113))
  const s=l.createSection(w.id,'Section',{...box(113),height:100},[b.id])
  const view=l.readWorkspace(w.id),heights={[a.id]:100,[b.id]:100}
  const plan=sectionDrag(view,s.id,{x:8,y:0},2,'move',defaultSpacingPolicy,heights)
  expect(plan.patch.x).toBe(121)
  const moved=l.updateSection(s.id,plan.patch,heights)
  expect(moved.x).toBe(plan.patch.x)
  expect(l.placement(b.id).x).toBe(plan.placements.get(b.id)?.x)
 }finally{l.close()}
})
