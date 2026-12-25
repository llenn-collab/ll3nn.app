import {test,expect} from 'vitest'
import {sectionDropTarget} from '../src/ui/spatial'
import type {Section} from '../src/core/types'
const outer:Section={id:'outer',workspaceId:'fixture',parentId:null,title:'Outer',x:300,y:150,width:250,height:200,color:'neutral',collapsed:false,locked:false}
const inner:Section={...outer,id:'inner',parentId:'outer',title:'Inner',x:330,y:185,width:180,height:130}
test('section entry follows the pointer in world space, regardless of the dragged box centre or camera zoom',()=>{
 for(const scale of [.5,1,2]){
  const viewport={left:256,top:52},camera={x:40,y:25,scale}
  const screen=(x:number,y:number)=>({x:viewport.left+camera.x+x*scale,y:viewport.top+camera.y+y*scale})
  expect(sectionDropTarget([outer],screen(365,215),viewport,camera)?.id).toBe('outer')
  expect(sectionDropTarget([outer],screen(230,217),viewport,camera)).toBeUndefined()
  expect(sectionDropTarget([outer,inner],screen(365,240),viewport,camera)?.id).toBe('inner')
  expect(sectionDropTarget([outer,{...inner,collapsed:true}],screen(365,240),viewport,camera)?.id).toBe('outer')
  expect(sectionDropTarget([{...outer,locked:true},inner],screen(365,240),viewport,camera)).toBeUndefined()
 }
})
