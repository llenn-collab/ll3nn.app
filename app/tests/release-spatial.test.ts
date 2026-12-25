import {test,expect} from 'vitest'
import {openLibrary} from '../src/core/library'
import {textDocument} from '../src/core/types'
test('abandoned newly created empty text can be discarded without a Trash entry or undo resurrection',()=>{
 const l=openLibrary(':memory:');try{
  const w=l.createWorkspace('Canvas','A'),kept=l.addAutoText(w.id,{x:10,y:10},textDocument('keep')),empty=l.addAutoText(w.id,{x:100,y:100})
  expect(l.discardEmptyText(empty.id,empty.revisionId)).toBe(true)
  expect(l.readWorkspace(w.id).placements.map(p=>p.id)).toEqual([kept.id]);expect(l.bin(w.id)).toEqual([])
  l.undo(w.id);expect(l.readWorkspace(w.id).placements).toEqual([])
  l.redo(w.id);expect(l.readWorkspace(w.id).placements.map(p=>p.id)).toEqual([kept.id])
 }finally{l.close()}
})
test('discard does not remove an edited, connected, copied, or historically committed box',()=>{
 const l=openLibrary(':memory:');try{
  const w=l.createWorkspace('Canvas','A'),v=l.createWorkspace('Universe','B'),a=l.addAutoText(w.id,{x:0,y:0}),b=l.addAutoText(w.id,{x:200,y:0}),c=l.addAutoText(w.id,{x:400,y:0}),d=l.addAutoText(w.id,{x:600,y:0})
  l.edit(a.id,textDocument('typed'));expect(l.discardEmptyText(a.id,a.revisionId)).toBe(false)
  l.connect(a.id,b.id);expect(l.discardEmptyText(b.id,b.revisionId)).toBe(false)
  l.pull(c.id,v.id,{x:0,y:0,width:100},c.revisionId);expect(l.discardEmptyText(c.id,c.revisionId)).toBe(false)
  l.commitWorkspace(w.id,'before');expect(l.discardEmptyText(d.id,d.revisionId)).toBe(false)
  expect(l.readWorkspace(w.id).placements).toHaveLength(4)
 }finally{l.close()}
})
test('section drag preview translates descendants without changing identities, respects locks and zoom',async()=>{
 const {sectionDrag,sectionLocked}=await import('../src/ui/spatial')
 const l=openLibrary(':memory:');try{
  const w=l.createWorkspace('Universe','A'),p=l.add(w.id,{x:100,y:100,width:200}),a=l.createSection(w.id,'Parent',{x:0,y:0,width:800,height:500},[p.id]),b=l.createSection(w.id,'Child',{x:50,y:50,width:300,height:300},[p.id],a.id)
  const v=l.readWorkspace(w.id)
  const plan=sectionDrag(v,a.id,{x:40,y:20},2,'move')
  expect(plan.patch).toEqual({x:20,y:10});expect(plan.placements.get(p.id)).toMatchObject({x:120,y:110});expect(plan.sections.get(b.id)).toMatchObject({x:70,y:60})
  expect(sectionDrag(v,a.id,{x:40,y:20},2,'resize').patch).toEqual({width:820,height:510})
  expect(l.placement(p.id)).toMatchObject({x:100,y:100})
  l.updateSection(a.id,{locked:true});expect(sectionLocked(l.readWorkspace(w.id).sections!,b.id)).toBe(true)
  expect(()=>sectionDrag(l.readWorkspace(w.id),b.id,{x:40,y:20},2,'move')).toThrow(/lock/i)
 }finally{l.close()}
})
