import {test,expect} from 'vitest'
import {snapRoleGap,snapMovement,snapRhythmMovement} from '../src/ui/spatial'
import {defaultTypography} from '../src/core/typography'
import type {RhythmBox} from '../src/core/rhythm'
const profile=defaultTypography.global.spacing
const h:RhythmBox={id:'h',role:'heading',x:0,y:0,width:100,height:40,context:'root',locked:true}
const b:RhythmBox={id:'b',role:'body',x:0,y:100,width:100,height:20,context:'root',locked:false}
test('role attraction commits exact world gaps at every camera zoom, including stationary locked anchors',()=>{
 for(const zoom of [.5,1,2]){
  expect(snapRoleGap(b,[h],{x:0,y:-48},zoom,profile)?.delta.y).toBe(-47)
  expect(snapRoleGap(b,[h],{x:0,y:-174},zoom,profile)?.delta.y).toBe(-175)
  const right={...b,x:200,y:0}
  expect(snapRoleGap(right,[h],{x:-80,y:0},zoom,profile)?.delta.x).toBe(-79)
 }
})
test('role attraction is local, context constrained, and can be disabled without altering ordinary snapping',()=>{
 expect(snapRoleGap(b,[h],{x:0,y:300},1,profile)).toBeNull()
 expect(snapRoleGap(b,[{...h,context:'else'}],{x:0,y:-48},1,profile)).toBeNull()
 expect(snapRoleGap({...b,locked:true},[h],{x:0,y:-48},1,profile)).toBeNull()
 expect(snapRoleGap(b,[h],{x:0,y:-48},1,{...profile,magnetic:false})).toBeNull()
 const raw={x:1,y:-48}
 expect(snapRhythmMovement(b,[h],raw,1,'standard',10,b,[h],{...profile,magnetic:false})).toEqual(snapMovement(b,[h],raw,1,'standard',10))
})
test('role gap wins only its axis; ordinary grid or edge alignment remains on the other',()=>{
 const raw={x:1,y:-48}
 expect(snapRhythmMovement(b,[h],raw,1,'standard',10,b,[h],profile).delta).toEqual({x:0,y:-47})
 expect(snapRhythmMovement(b,[h],raw,1,'standard',0,b,[h],profile).delta).toEqual({x:0,y:-47})
 expect(snapRhythmMovement(b,[h],{x:5,y:300},1,'off',0,b,[h],profile).delta).toEqual({x:5,y:300})
})
test('nearby intervening material prevents attraction through a nearer peer',()=>{
 const middle={...b,id:'middle',y:42,height:5}
 expect(snapRoleGap(b,[h,middle],{x:0,y:-48},1,profile)?.delta.y).not.toBe(-47)
})
