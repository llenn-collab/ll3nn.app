import {seedLegacyGeometry} from './helpers/legacyGeometry'
import {test,expect} from 'vitest'
import {openLibrary} from '../src/core/library'
import {textDocument} from '../src/core/types'
import {nearestSpatial,snapMovement,connectionPath} from '../src/ui/spatial'
import {defaultUISettings,spacingPolicy} from '../src/core/preferences'
const policy=spacingPolicy(defaultUISettings),disabled=spacingPolicy({...defaultUISettings,fibonacciSpacing:false})
const a={id:'a',x:0,y:0,width:100,height:60},b={id:'b',x:200,y:0,width:100,height:60},c={id:'c',x:0,y:150,width:100,height:60}
test('directional spatial selection is deterministic and excludes items behind the direction',()=>{
 expect(nearestSpatial([a,b,c],{x:50,y:30},'ArrowRight',['a'])).toBe('b')
 expect(nearestSpatial([a,b,c],{x:50,y:30},'ArrowDown',['a'])).toBe('c')
 expect(nearestSpatial([a,b,c],{x:50,y:30},'ArrowLeft',['a'])).toBeNull()
 expect(nearestSpatial([a,b,c],{x:50,y:30},'ArrowRight',[])).toBe('a')
})
test('screen-pixel snapping threshold scales with camera and the rigid grid is independent',()=>{
 const moving={x:0,y:0,width:100,height:60}
 expect(snapMovement(moving,[b],{x:97,y:0},1,'subtle',0,policy).delta.x).toBe(100)
 expect(snapMovement(moving,[b],{x:97,y:0},2,'subtle',0,policy).delta.x).toBe(97)
 expect(snapMovement(moving,[b],{x:97,y:0},1,'off',24,policy).delta.x).toBe(96)
 expect(snapMovement(moving,[b],{x:97,y:0},1,'strong',24,disabled).delta).toEqual({x:96,y:0})
})
test('ordinary connections default to a curved path, geometry remains independent of relationships',()=>{
 expect(connectionPath({x:100,y:0},{x:200,y:100})).toMatch(/^M 100 0 C /)
})
test('collective transform expands groups once, preserves relative geometry, undo and lock',()=>{
 const l=openLibrary(':memory:')
 try{
  const w=l.createWorkspace('Canvas','A'),[p,q,r]=seedLegacyGeometry(l,()=>[l.add(w.id,{x:10,y:20,width:100}),l.add(w.id,{x:210,y:120,width:100}),l.add(w.id,{x:800,y:400,width:100})])
  l.group([p.id,q.id])
  l.transformSelection([p.id,q.id],{x:10,y:20},{x:20,y:10},2)
  expect(l.placement(p.id)).toMatchObject({x:30,y:30,width:200})
  expect(l.placement(q.id)).toMatchObject({x:430,y:230,width:200})
  expect(l.placement(r.id)).toMatchObject({x:800,y:400,width:100})
  l.undo(w.id);expect(l.placement(q.id)).toMatchObject({x:210,y:120,width:100})
  l.flags([q.id],{locked:true})
  expect(()=>l.transformSelection([p.id],{x:0,y:0},{x:0,y:0},2)).toThrow(/lock/i)
 }finally{l.close()}
})
test('duplicate preserves selected internal links without sharing identities or moving originals',()=>{
 const l=openLibrary(':memory:')
 try{
  const w=l.createWorkspace('Universe','A'),p=l.add(w.id,{x:10,y:20,width:100},textDocument('one')),q=l.add(w.id,{x:210,y:120,width:100},textDocument('two')),r=l.add(w.id,{x:800,y:400,width:100})
  l.connect(p.id,q.id,'inside');l.connect(q.id,r.id,'outside')
  l.flags([p.id],{locked:true})
  const copies=l.duplicateSelection([p.id,q.id])
  expect(copies).toHaveLength(2);expect(copies[0].itemId).not.toBe(p.itemId);expect(copies[0].content).toEqual(p.content)
  // Q51: duplicates are placed one preferred gap beyond the source envelope.
  expect(copies[0]).toMatchObject({x:q.x+q.width+13,y:p.y,locked:false})
  expect(copies[1].x-copies[0].x).toBe(q.x-p.x);expect(copies[1].y-copies[0].y).toBe(q.y-p.y)
  expect(l.readWorkspace(w.id).connections.filter(c=>copies.some(p=>p.id===c.fromId))).toHaveLength(1)
  expect(l.placement(p.id).x).toBe(10);l.undo(w.id);expect(l.readWorkspace(w.id).placements).toHaveLength(3)
 }finally{l.close()}
})

import {scrubZoom,toWorld} from '../src/ui/camera'
test('alignment spans distant rows and no modifier bypasses the spacing policy',()=>{
 const far={...b,y:960}
 expect(snapMovement(a,[far],{x:93,y:0},1,'standard',0,policy).delta.x).toBe(100)
 expect(snapMovement(a,[far],{x:93,y:0},1,'standard',0,disabled).delta.x).toBe(100)
 // Only Settings can disable the strict constraint; a modifier cannot.
 expect(snapMovement(a,[far],{x:93,y:0},1,'standard',0,policy).delta.x).toBe(snapMovement(a,[far],{x:93,y:0},1,'standard',0,disabled).delta.x)
})
test('scrub zoom stays under the initial pointer and reverses',()=>{
 const c={x:10,y:-90,scale:1},p={x:420,y:180},b={left:0,top:0}
 const next=scrubZoom(c,p,180)
 expect(next.scale).toBe(2)
 expect(toWorld(p,b,next)).toEqual(toWorld(p,b,c))
 expect(scrubZoom(next,p,-180)).toEqual(c)
})
