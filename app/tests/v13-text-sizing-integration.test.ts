import {expect,it} from 'vitest'
import {openLibrary} from '../src/core/library'
import {textDocument} from '../src/core/types'
import {defaultUISettings} from '../src/core/preferences'
const setup=()=>{const l=openLibrary(':memory:');l.setSetting('uiSettings',{...defaultUISettings,fibonacciSpacing:false});const w=l.createWorkspace('Canvas','Prose');return {l,w}}
it('Fit to text recovers contextual automatic sizing and remains automatic through edits',()=>{
 const {l,w}=setup()
 try{
  const a=l.add(w.id,{x:0,y:0,width:440},textDocument('column'))
  const b=l.add(w.id,{x:0,y:113,width:230},textDocument('small'))
  expect(l.fitText(b.id)).toMatchObject({width:440,widthMode:'auto'})
  expect(l.edit(b.id,textDocument('slightly longer')).width).toBe(440)
  expect(l.placement(a.id).width).toBe(440)
  l.undo(w.id);l.undo(w.id)
  expect(l.placement(b.id)).toMatchObject({width:230,widthMode:'manual'})
 }finally{l.close()}
})
it('locked text cannot be fitted',()=>{
 const {l,w}=setup()
 try{
  const b=l.add(w.id,{x:0,y:0,width:300},textDocument('short'))
  l.flags([b.id],{locked:true})
  expect(()=>l.fitText(b.id)).toThrow(/lock/i)
  expect(l.placement(b.id)).toMatchObject({width:300,widthMode:'manual'})
 }finally{l.close()}
})
it('moving auto prose into a column and out recalculates width but manual text is durable',()=>{
 const {l,w}=setup()
 try{
  l.add(w.id,{x:0,y:0,width:440},textDocument('column'))
  const b=l.addAutoText(w.id,{x:800,y:500},textDocument('short'))
  const original=b.width
  const [moved]=l.transformSelection([b.id],{x:b.x,y:b.y},{x:-800,y:-387},1)
  expect(moved).toMatchObject({x:0,y:113,width:440,widthMode:'auto'})
  const [out]=l.transformSelection([b.id],{x:0,y:113},{x:800,y:387},1)
  expect(out.width).toBe(original)
  l.undo(w.id);expect(l.placement(b.id).width).toBe(440)
  l.arrange(b.id,{width:310})
  l.transformSelection([b.id],{x:0,y:113},{x:800,y:387},1)
  expect(l.placement(b.id)).toMatchObject({width:310,widthMode:'manual'})
 }finally{l.close()}
})
it('creation inherits a manual column width and independent settings can disable it',()=>{
 const {l,w}=setup()
 try{
  l.add(w.id,{x:0,y:0,width:440},textDocument('column'))
  expect(l.addAutoText(w.id,{x:0,y:113},textDocument('short'))).toMatchObject({width:440,widthMode:'auto'})
  l.setSetting('uiSettings',{...defaultUISettings,fibonacciSpacing:false,columnWidthInheritance:false})
  expect(l.addAutoText(w.id,{x:0,y:226},textDocument('short')).width).toBeLessThan(440)
 }finally{l.close()}
})
it('Fit uses strict planner and preserves a locked neighbour and undo geometry',()=>{
 const {l,w}=setup()
 try{
  const a=l.add(w.id,{x:0,y:0,width:100},textDocument('abcdefghijklmnopqrstuvxyz'))
  const b=l.add(w.id,{x:113,y:0,width:100},textDocument('other'))
  l.flags([b.id],{locked:true})
  l.setSetting('uiSettings',{...defaultUISettings,columnWidthInheritance:false,rowHeightAdaptation:false})
  const result=l.fitText(a.id)
  const right=l.placement(b.id)
  expect(right.x).toBe(113)
  const gap=right.x-result.x-result.width
  expect([1,2,3,5,8,13,21,34,55,89,144,233,377,610,987,1597,2584,4181,6765,10946,17711,28657,46368,75025,121393]).toContain(gap)
  l.undo(w.id)
  expect(l.placement(a.id)).toMatchObject({x:0,width:100,widthMode:'manual'})
 }finally{l.close()}
})
it('a blocked automatic edit still commits its wording without changing width or locked coordinates',()=>{
 const {l,w}=setup()
 try{
  const a=l.add(w.id,{x:0,y:0,width:100},textDocument('left'))
  const b=l.add(w.id,{x:113,y:0,width:100},textDocument('middle'),{widthMode:'auto'})
  const c=l.add(w.id,{x:226,y:0,width:100},textDocument('right'))
  l.flags([a.id,c.id],{locked:true})
  l.setSetting('uiSettings',{...defaultUISettings,fibonacciMin:13,fibonacciMax:13,columnWidthInheritance:false,rowHeightAdaptation:false,reflowStrategy:'preserve-positions'})
  const doc=textDocument('a very very very very long edit')
  const result=l.edit(b.id,doc,false,b.revisionId,330)
  expect(result.content).toEqual(doc)
  expect(result.layoutWarning).toBeTruthy()
  expect(l.placement(b.id)).toMatchObject({x:113,width:100})
  expect(l.placement(a.id).x).toBe(0)
  expect(l.placement(c.id).x).toBe(226)
 }finally{l.close()}
})
it('layout commit and coordinate arrangement recalculate automatic widths without manual override',()=>{
 const {l,w}=setup()
 try{
  l.add(w.id,{x:0,y:0,width:440},textDocument('column'))
  const b=l.addAutoText(w.id,{x:800,y:500},textDocument('short'))
  l.applyLayout([{id:b.id,expected:{x:b.x,y:b.y,width:b.width,revisionId:b.revisionId},geometry:{x:0,y:113,width:b.width}}])
  expect(l.placement(b.id)).toMatchObject({width:440,widthMode:'auto'})
  expect(l.arrange(b.id,{x:800,y:500})).toMatchObject({width:b.width,widthMode:'auto'})
 }finally{l.close()}
})
