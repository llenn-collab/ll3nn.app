import {test,expect} from 'vitest'
import {openLibrary} from '../src/core/library'
import {execute,defaultUISettings} from '../src/core/commands'
import * as camera from '../src/ui/camera'

test('new libraries have independent approved typography and app zoom defaults',()=>{
 const l=openLibrary(':memory:')
 try{
  expect(execute(l,{type:'uiSettings'})).toMatchObject({fontSize:16,canvasFontSize:14,codeFontSize:13,appZoom:100,gridVisible:true,gridSpacing:24,justify:true,reducedMotion:false})
  const next=execute(l,{type:'setUISettings',patch:{fontSize:18,canvasFontSize:24,codeFontSize:12,appZoom:125,gridVisible:false,gridSpacing:32,justify:false,reducedMotion:true}})
  expect(next).toMatchObject({fontSize:18,canvasFontSize:24,codeFontSize:12,appZoom:125,gridVisible:false,gridSpacing:32,justify:false,reducedMotion:true})
  execute(l,{type:'setUISettings',patch:{fontSize:13,canvasFontSize:13,codeFontSize:50,appZoom:999,gridSpacing:NaN}})
  expect(execute(l,{type:'uiSettings'})).toMatchObject({fontSize:18,canvasFontSize:24,codeFontSize:12,appZoom:125,gridSpacing:32})
  execute(l,{type:'setUISettings',patch:{canvasFontSize:defaultUISettings.canvasFontSize}})
  expect(execute(l,{type:'uiSettings'})).toMatchObject({fontSize:18,canvasFontSize:14,codeFontSize:12,appZoom:125})
 }finally{l.close()}
})
test('legacy settings preserve valid interface size and initialize missing canvas preference',()=>{
 const l=openLibrary(':memory:')
 try{
  l.setSetting('uiSettings',{sidebarWidth:300,collapsed:true,folded:{Canvas:true,Universe:false},grid:.4,fontSize:14})
  expect(execute(l,{type:'uiSettings'})).toMatchObject({sidebarWidth:300,collapsed:true,grid:.4,fontSize:14,canvasFontSize:14,codeFontSize:13,appZoom:100})
  execute(l,{type:'setUISettings',patch:{fontSize:17}})
  expect(execute(l,{type:'uiSettings'})).toMatchObject({fontSize:17,canvasFontSize:14,sidebarWidth:300})
 }finally{l.close()}
})
test('resize preserves the world point at the center, without changing camera zoom',()=>{
 const old={x:-158,y:91,scale:.65},before={w:940,h:748},after={w:542,h:552}
 const next=camera.recenterCamera(old,before,after)
 expect(next).toBeDefined()
 expect(next.scale).toBe(old.scale)
 expect(camera.toWorld({x:after.w/2,y:after.h/2},{left:0,top:0},next)).toEqual(camera.toWorld({x:before.w/2,y:before.h/2},{left:0,top:0},old))
 expect(camera.recenterCamera(next,after,before)).toEqual(old)
})

test('superseded sizing baseline resets to T3 defaults without changing unrelated preferences',()=>{
 const l=openLibrary(':memory:');try{
 l.setSetting('uiSettings',{sizingBaseline:1,fontSize:18,canvasFontSize:20,codeFontSize:16,appZoom:125,sidebarWidth:340,detailsWidth:320,grid:.4,detailsOpen:true})
 expect(execute(l,{type:'uiSettings'})).toMatchObject({sizingBaseline:2,fontSize:16,canvasFontSize:14,codeFontSize:13,appZoom:100,sidebarWidth:256,detailsWidth:280,grid:.4,detailsOpen:true})
 }finally{l.close()}
})
