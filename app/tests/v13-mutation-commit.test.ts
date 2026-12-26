import {expect,it} from 'vitest'
import {openLibrary} from '../src/core/library'
import {textDocument} from '../src/core/types'
import {defaultUISettings} from '../src/core/preferences'
const setup=()=>{const l=openLibrary(':memory:');const w=l.createWorkspace('Canvas','Mutation acceptance');return {l,w}}
it('creation commits the nearest permitted gap and undoes exactly',()=>{
 const {l,w}=setup()
 try{
  const a=l.add(w.id,{x:0,y:0,width:100}),b=l.add(w.id,{x:117,y:0,width:100})
  expect(b.x).toBe(121);expect(l.placement(a.id).x).toBe(0)
  expect(l.placement(b.id)).toEqual(b)
  l.undo(w.id);expect(l.readWorkspace(w.id).placements.map(p=>p.id)).toEqual([a.id])
  l.redo(w.id);expect(l.placement(b.id).x).toBe(121)
 }finally{l.close()}
})
it('coordinate commands repair only the affected gap and preserve historical undo',()=>{
 const {l,w}=setup()
 try{
  const a=l.add(w.id,{x:0,y:0,width:100}),b=l.add(w.id,{x:113,y:0,width:100})
  expect(l.arrange(b.id,{x:117}).x).toBe(121)
  l.undo(w.id);expect(l.placement(b.id).x).toBe(113)
  const [moved]=l.transformSelection([b.id],{x:113,y:0},{x:4,y:0},1,null,false,{[a.id]:100,[b.id]:100},undefined,true)
  expect(moved.x).toBe(121)
  l.undo(w.id)
  const [applied]=l.applyLayout([{id:b.id,expected:{x:113,y:0,width:100,revisionId:b.revisionId},geometry:{x:117,y:0,width:100}}],{[a.id]:100,[b.id]:100})
  expect(applied.x).toBe(121);expect(l.placement(a.id).x).toBe(0)
  l.undo(w.id);expect(l.placement(b.id).x).toBe(113)
 }finally{l.close()}
})
it('manual resize honors both fixed neighbors and rejects infeasible width atomically',()=>{
 const {l,w}=setup()
 try{
  const a=l.add(w.id,{x:0,y:0,width:100}),b=l.add(w.id,{x:113,y:0,width:100}),c=l.add(w.id,{x:226,y:0,width:100})
  l.flags([a.id,c.id],{locked:true})
  l.setSetting('uiSettings',{...defaultUISettings,fibonacciMin:13,fibonacciMax:13,reflowStrategy:'preserve-positions'})
  const before=l.readWorkspace(w.id)
  expect(()=>l.arrange(b.id,{width:111})).toThrow()
  expect(l.readWorkspace(w.id)).toEqual(before)
 }finally{l.close()}
})
it('explicitly disabled spacing preserves arbitrary coordinates and enabling does not rewrite history',()=>{
 const {l,w}=setup()
 try{
  l.setSetting('uiSettings',{...defaultUISettings,fibonacciSpacing:false})
  l.add(w.id,{x:0,y:0,width:100});const b=l.add(w.id,{x:117,y:0,width:100})
  expect(b.x).toBe(117)
  l.setSetting('uiSettings',defaultUISettings)
  expect(l.placement(b.id).x).toBe(117)
  expect(l.arrange(b.id,{x:118}).x).toBe(121)
  l.undo(w.id);expect(l.placement(b.id).x).toBe(117)
 }finally{l.close()}
})
it('finds a less-near Fibonacci pair when the nearest individual gap cannot fit fixed neighbors',()=>{
 const {l,w}=setup()
 try{
  l.setSetting('uiSettings',{...defaultUISettings,fibonacciSpacing:false})
  const a=l.add(w.id,{x:0,y:0,width:100}),b=l.add(w.id,{x:102,y:0,width:100}),c=l.add(w.id,{x:236,y:0,width:100})
  l.flags([a.id,c.id],{locked:true});l.setSetting('uiSettings',defaultUISettings)
  const result=l.arrange(b.id,{x:117})
  expect(result.x).toBe(102)
  expect(l.placement(a.id).x).toBe(0);expect(l.placement(c.id).x).toBe(236)
 }finally{l.close()}
})
it('does not expose a newly invalid gap between locked stationary neighbours',()=>{
 const {l,w}=setup()
 try{
  const a=l.add(w.id,{x:0,y:0,width:100}),b=l.add(w.id,{x:113,y:0,width:100}),c=l.add(w.id,{x:226,y:0,width:100})
  l.flags([a.id,c.id],{locked:true})
  const before=l.readWorkspace(w.id)
  expect(()=>l.transformSelection([b.id],{x:b.x,y:b.y},{x:0,y:113},1,undefined,false,{[a.id]:100,[b.id]:100,[c.id]:100})).toThrow()
  expect(l.readWorkspace(w.id)).toEqual(before)
 }finally{l.close()}
})
it('checked multi-placement commits cannot introduce a non-Fibonacci root gap',()=>{
 const {l,w}=setup()
 try{
  const a=l.add(w.id,{x:0,y:0,width:100}),b=l.add(w.id,{x:113,y:0,width:100})
  const heights={[a.id]:100,[b.id]:100}
  const [first,second]=l.applyLayout([a,b].map((p,i)=>({id:p.id,expected:{x:p.x,y:p.y,width:p.width,revisionId:p.revisionId},geometry:{x:i?127:10,y:0,width:100}})),heights)
  expect([second.x-first.x-first.width]).toEqual([21])
  l.undo(w.id);expect(l.placement(a.id).x).toBe(0);expect(l.placement(b.id).x).toBe(113)
 }finally{l.close()}
})
it('the shared preview plan commits identical independent geometry with the frozen measured heights',async()=>{
 const {l,w}=setup()
 try{
  const {planIndependentGeometry}=await import('../src/core/planner')
  const {spacingPolicy}=await import('../src/core/preferences')
  const a=l.add(w.id,{x:0,y:0,width:100}),b=l.add(w.id,{x:113,y:0,width:100})
  const view=l.readWorkspace(w.id),heights={[a.id]:100,[b.id]:100}
  const plan=planIndependentGeometry({placements:view.placements,sections:view.sections,heights},{[b.id]:{x:117,y:0,width:100,height:100}},spacingPolicy(defaultUISettings))
  expect(plan.ok).toBe(true)
  if(!plan.ok)throw new Error(plan.reason)
  const next=plan.units.find(u=>u.id==='placement:'+b.id)!
  expect(next.x).toBe(121)
  const committed=l.applyLayout([{id:b.id,expected:{x:113,y:0,width:100,revisionId:b.revisionId},geometry:{x:next.x,y:next.y,width:next.width}}],heights)
  expect(committed[0]).toMatchObject({x:next.x,y:next.y,width:next.width})
  expect(l.placement(a.id).x).toBe(0)
 }finally{l.close()}
})
