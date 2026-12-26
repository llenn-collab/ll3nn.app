import {expect,it} from 'vitest'
import {openLibrary} from '../src/core/library'
import {textDocument} from '../src/core/types'

it('free movement preserves locked neighbours, connections and undo; direct placement remains exact',()=>{
 const l=openLibrary(':memory:')
 try{
  const w=l.createWorkspace('Canvas','Movement'),a=l.add(w.id,{x:0,y:0,width:100}),b=l.add(w.id,{x:117,y:0,width:100},textDocument('short'),{widthMode:'auto'})
  const c=l.connect(a.id,b.id,'keep')
  l.flags([a.id],{locked:true})
  const before=l.readWorkspace(w.id),delta={x:21,y:-34}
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
