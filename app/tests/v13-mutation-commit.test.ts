import {expect,it} from 'vitest'
import {openLibrary} from '../src/core/library'
import {textDocument} from '../src/core/types'
import {execute} from '../src/core/commands'
import {resolveMovement,FIBONACCI_MOVEMENT} from '../src/core/movement'
import {snapMovement,sectionDrag} from '../src/ui/spatial'

it('signed displacement uses the nearest sequence value independently on each axis',()=>{
 expect(resolveMovement({x:17,y:-30},'fibonacci')).toEqual({x:21,y:-34})
 expect(resolveMovement({x:0,y:-10},'fibonacci')).toEqual({x:0,y:-8})
 expect(resolveMovement({x:17,y:0},'free')).toEqual({x:17,y:0})
 expect(resolveMovement({x:121393*2,y:0},'fibonacci').x).toBe(196418)
 expect(FIBONACCI_MOVEMENT.at(-1)).toBeGreaterThan(1000000)
 expect(()=>resolveMovement({x:NaN,y:0},'fibonacci')).toThrow()
})
it('Fibonacci drag overrides grid and alignment at every zoom',()=>{
 const moving={x:101.25,y:-30.5,width:100,height:80},peer={...moving,x:220}
 for(const zoom of [.5,1,2])expect(snapMovement(moving,[peer],{x:17,y:-10},zoom,'strong',24,'fibonacci')).toEqual({delta:{x:21,y:-8},guides:[]})
})
it('mode only affects gestures; direct commands, capture, text and history are independent',()=>{
 const l=openLibrary(':memory:')
 try{
  const w=l.createWorkspace('Canvas','Movement'),a=l.add(w.id,{x:0,y:0,width:100}),b=l.add(w.id,{x:117,y:0,width:100},textDocument('short'),{widthMode:'auto'})
  const c=l.connect(a.id,b.id,'keep')
  execute(l,{type:'setUISettings',patch:{fibonacciMovementWorkspaces:{[w.id]:true}}})
  l.flags([a.id],{locked:true})
  const before=l.readWorkspace(w.id),delta=resolveMovement({x:17,y:-30},'fibonacci')
  l.transformSelection([b.id],{x:b.x,y:b.y},delta,1)
  expect(l.placement(b.id)).toMatchObject({x:138,y:-34})
  expect(l.placement(a.id)).toEqual(before.placements.find(p=>p.id===a.id))
  expect(l.readWorkspace(w.id).connections).toEqual([c])
  l.undo(w.id);expect(l.readWorkspace(w.id)).toEqual(before)
  expect(l.arrange(b.id,{x:118}).x).toBe(118)
  expect(l.add(w.id,{x:217,y:17,width:100}).x).toBe(217)
  expect(()=>l.transformSelection([a.id],{x:0,y:0},delta,1)).toThrow(/lock/i)
 }finally{l.close()}
})
it('section movement quantizes at any depth and leaves resize untouched',()=>{
 const l=openLibrary(':memory:')
 try{
  const w=l.createWorkspace('Universe','Sections'),a=l.add(w.id,{x:0,y:0,width:100})
  const s=l.createSection(w.id,'Section',{x:0,y:0,width:200,height:200},[a.id])
  const v=l.readWorkspace(w.id),p=sectionDrag(v,s.id,{x:34,y:-20},2,'move','fibonacci')
  expect(p.patch).toMatchObject({x:s.x+21,y:s.y-8})
  l.updateSection(s.id,p.patch);expect(l.placement(a.id)).toMatchObject({x:a.x+21,y:a.y-8})
  expect(sectionDrag(l.readWorkspace(w.id),s.id,{x:34,y:20},2,'resize','fibonacci').patch.width).toBe(s.width+17)
 }finally{l.close()}
})
