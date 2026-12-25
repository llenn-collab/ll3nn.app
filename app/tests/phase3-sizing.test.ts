import {test,expect} from 'vitest'
import {openLibrary} from '../src/core/library'
import {textDocument} from '../src/core/types'
test('auto text grows and shrinks within preference, manual resize is durable and reset restores auto',()=>{
 const l=openLibrary(':memory:')
 try{
  const w=l.createWorkspace('Canvas','Text'),p=l.addAutoText(w.id,{x:40,y:50},textDocument('one'))
  expect(p.width).toBeLessThan(100);expect(p.widthMode).toBe('auto')
  // Q36: no fixed 520-unit cap; automatic prose width grows with its content.
  const grown=l.edit(p.id,textDocument('a'.repeat(500)));expect(grown.width).toBeGreaterThan(520);expect(grown.width).toBeLessThan(100000)
  l.edit(p.id,textDocument('one'));expect(l.placement(p.id).width).toBe(p.width)
  l.arrange(p.id,{width:300});l.edit(p.id,textDocument('short'))
  expect(l.placement(p.id)).toMatchObject({widthMode:'manual',width:300,x:40,y:50})
  l.setTextStyle(p.id,{widthMode:'auto',textSize:24})
  expect(l.placement(p.id).width).toBeLessThan(300);expect(l.placement(p.id).textSize).toBe(24)
  l.undo(w.id);expect(l.placement(p.id)).toMatchObject({widthMode:'manual',width:300,textSize:null})
  l.flags([p.id],{locked:true});expect(()=>l.setTextStyle(p.id,{textSize:18})).toThrow(/lock/i)
 }finally{l.close()}
})
