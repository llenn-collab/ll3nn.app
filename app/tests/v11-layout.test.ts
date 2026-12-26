import {seedLegacyGeometry} from './helpers/legacyGeometry'
import {test,expect} from 'vitest'
import {compactGrid,gridShape,tidyUnits,reflowColumn,nearestFibonacci,edgeGap,planReorder} from '../src/core/arrangement'
const unit=(id:string,x:number,y:number,width=100,height=80,locked=false)=>({id,x,y,width,height,locked})
test('compact capture grids have one extra column and independently compact mixed heights',()=>{
 expect(gridShape(1)).toEqual({columns:1,rows:1})
 expect(gridShape(7)).toEqual({columns:4,rows:3})
 expect(gridShape(20)).toEqual({columns:5,rows:4})
 const nodes=Array.from({length:7},(_,i)=>unit(String(i),0,0,100+i*5,80+i*10))
 const r=compactGrid(nodes,{x:10,y:20},13)
 expect(r.map(n=>n.id)).toEqual(nodes.map(n=>n.id))
 expect(r[4].x).toBe(r[0].x);expect(r[4].y).toBe(r[0].y+r[0].height+13)
 expect(r[5].x).toBe(r[1].x);expect(r[5].y).toBe(r[1].y+r[1].height+13)
 expect(r[1].x).toBe(r[0].x+Math.max(nodes[0].width,nodes[4].width)+13)
})
test('Tidy aligns rough rows without mistaking a tall image for a grid and is idempotent',()=>{
 const input=[unit('a',0,10,100,280),unit('b',112,3),unit('c',240,8),unit('d',375,12),unit('e',500,4)]
 const result=tidyUnits(input)
 expect(new Set(result.map(n=>n.y)).size).toBe(1)
 expect(result.map(n=>n.id)).toEqual(input.map(n=>n.id))
 expect(result[1].x-result[0].x-result[0].width).toBe(13)
 expect(tidyUnits(result)).toEqual(result)
})
test('Tidy scattered units makes a compact nonoverlapping grid, without drift',()=>{
 const items=[unit('a',20,10,170,280),unit('b',900,500),unit('c',-400,200),unit('d',-100,750),unit('e',500,-500),unit('f',900,-700),unit('g',200,900)]
 const r=tidyUnits(items)
 expect(r).toHaveLength(7)
 for(const a of r)for(const b of r)if(a.id!==b.id)expect(a.x+a.width<=b.x||b.x+b.width<=a.x||a.y+a.height<=b.y||b.y+b.height<=a.y).toBe(true)
 expect(tidyUnits(r)).toEqual(r)
})
test('Fibonacci reflow preserves 13-unit gaps during growth and shrink and blocks locks atomically',()=>{
 const a=unit('a',0,0,100,100),b=unit('b',0,113),c=unit('c',0,206)
 expect(reflowColumn([a,b,c],'a',140).map(p=>p.y)).toEqual([0,153,246])
 expect(reflowColumn([a,b,c],'a',60).map(p=>p.y)).toEqual([0,73,166])
 expect(()=>reflowColumn([a,{...b,locked:true},c],'a',140)).toThrow(/lock/i)
 expect(nearestFibonacci(12)).toBe(13)
 expect(edgeGap(a,b)).toEqual({x:0,y:13})
})
test('swap C onto A and insert C before A preserve the correct order; locked B blocks only when moved',()=>{
 const a=unit('a',0,0),b=unit('b',113,0),c=unit('c',226,0)
 const swap=planReorder([a,{...b,locked:true},c],'c','a','swap','x')
 expect(swap.map(p=>p.id)).toEqual(['c','b','a'])
 expect(swap[1].x).toBe(113)
 expect(planReorder([a,b,c],'c','a','before','x').map(p=>p.id)).toEqual(['c','a','b'])
 expect(()=>planReorder([a,{...b,locked:true},c],'c','a','before','x')).toThrow(/lock/i)
})

import {openLibrary} from '../src/core/library'
import {textDocument} from '../src/core/types'
import {readUISettings,updateUISettings,defaultUISettings} from '../src/core/preferences'
test('library Tidy moves three groups and four loose items as seven units and preserves group offsets',()=>{
 const l=openLibrary(':memory:')
 try{
  const w=l.createWorkspace('Canvas','Tidy fixture')
  const add=(x:number,y:number,width=100)=>l.add(w.id,{x,y,width},textDocument('note'))
  const groups=seedLegacyGeometry(l,()=>[[add(300,100),add(430,120)],[add(-400,800),add(-270,820)],[add(900,-700),add(1030,-680)]])
  for(const g of groups)l.group(g.map(p=>p.id))
  const loose=seedLegacyGeometry(l,()=>[add(-100,-200),add(600,600),add(150,900),add(900,200)])
  const ids=[...groups.map(g=>g[0].id),...loose.map(p=>p.id)]
  const all=[...groups.flat(),...loose],heights=Object.fromEntries(all.map(p=>[p.id,80]))
  const initial=l.readWorkspace(w.id).placements
  l.tidy(ids,heights)
  const first=l.readWorkspace(w.id).placements
  for(const [a,b] of groups){
   const aa=l.placement(a.id),bb=l.placement(b.id)
   expect([bb.x-aa.x,bb.y-aa.y]).toEqual([b.x-a.x,b.y-a.y])
  }
  expect(first.some(p=>p.x!==initial.find(q=>q.id===p.id)!.x||p.y!==initial.find(q=>q.id===p.id)!.y)).toBe(true)
  l.tidy(ids,heights)
  expect(l.readWorkspace(w.id).placements).toEqual(first)
  l.undo(w.id);expect(l.readWorkspace(w.id).placements).toEqual(initial)
 }finally{l.close()}
})
test('Fibonacci spacing defaults enabled with no Option bypass and a validated range',()=>{
 const ui=readUISettings(null)
 expect(ui).toMatchObject({fibonacciSpacing:true,fibonacciMin:1,fibonacciMax:121393,preferredGap:13,reflowStrategy:'adaptive'})
 expect(updateUISettings(defaultUISettings,{fibonacciSpacing:false,preferredGap:999999})).toMatchObject({fibonacciSpacing:false,preferredGap:121393})
 expect(updateUISettings(defaultUISettings,{fibonacciMin:21,fibonacciMax:8})).toMatchObject({fibonacciMin:21,fibonacciMax:121393})
 expect('optionSpacingBypass' in ui).toBe(false)
 expect('initialTextWidth' in ui).toBe(false)
})

import {measureGaps,sharedColumn,resizeColumn,dropMode,planDrop,dropTarget,nearestFreeOrigin} from '../src/core/arrangement'
test('Option measurements use visible world edges for each direction and selection union',()=>{
 const center=unit('a',100,100),top=unit('top',100,7),bottom=unit('bottom',100,193),right=unit('right',213,100),left=unit('left',-13,100)
 expect(measureGaps(center,[top,bottom,right,left]).map(m=>m.distance)).toEqual([13,13,13,13])
 const selected=unit('selection',0,100,200,80)
 expect(measureGaps(selected,[right]).map(m=>m.distance)).toEqual([13])
})
test('shared width touches only contiguous unlocked prose above and below and preserves vertical gaps',()=>{
 const items=[unit('a',0,0),unit('b',0,93),unit('c',0,186),unit('d',0,400),unit('e',200,93)]
 const selected=sharedColumn(items,'b')
 expect(selected.map(p=>p.id)).toEqual(['a','b','c'])
 const plan=resizeColumn(selected,150,{a:60,b:50,c:70})
 expect(plan.map(p=>[p.id,p.width,p.y])).toEqual([['a',150,0],['b',150,73],['c',150,136]])
 expect(sharedColumn(items.map(p=>p.id==='a'?{...p,locked:true}:p),'b').map(p=>p.id)).toEqual(['b','c'])
})
test('drop center swaps and edge inserts; open space does not reorder',()=>{
 const items=[unit('a',0,0),unit('b',113,0),unit('c',226,0)]
 expect(dropMode(items[0],{x:50,y:40},'x')).toBe('swap')
 expect(dropMode(items[0],{x:3,y:40},'x')).toBe('before')
 expect(dropMode(items[0],{x:300,y:300},'x')).toBeNull()
 expect(planDrop(items,'c','a','swap').map(p=>p.id)).toEqual(['c','b','a'])
 expect(planDrop(items,'c','a','before').map(p=>p.id)).toEqual(['c','a','b'])
})
test('one checked atomic layout mutation updates geometry and supports undo without moving locks',()=>{
 const l=openLibrary(':memory:')
 try{
  const w=l.createWorkspace('Canvas','Layout')
  const a=l.add(w.id,{x:0,y:0,width:100}),b=l.add(w.id,{x:113,y:0,width:100}),c=l.add(w.id,{x:226,y:0,width:100})
  l.flags([b.id],{locked:true})
  const change=(p:typeof a,x:number)=>({id:p.id,expected:{x:p.x,y:p.y,width:p.width,revisionId:p.revisionId},geometry:{x,y:p.y,width:p.width}})
  expect(()=>l.applyLayout([change(a,226),change(b,0)])).toThrow(/lock/i)
  l.applyLayout([change(a,226),change(c,0)])
  expect(l.placement(b.id).x).toBe(113)
  expect(l.placement(a.id).x).toBe(226)
  expect(()=>l.applyLayout([change(a,0)])).toThrow(/changed/i)
  l.undo(w.id);expect(l.placement(a.id).x).toBe(0)
 }finally{l.close()}
})

test('content edit keeps measured 13-unit gaps in one undoable transaction and never moves locked neighbours',()=>{
 const l=openLibrary(':memory:')
 try{
  const w=l.createWorkspace('Canvas','Reflow'),[a,b,c]=seedLegacyGeometry(l,()=>[l.add(w.id,{x:0,y:0,width:200},textDocument('short')),l.add(w.id,{x:0,y:93,width:200},textDocument('b')),l.add(w.id,{x:0,y:186,width:200},textDocument('c'))])
  const measured={before:{[a.id]:80,[b.id]:80,[c.id]:80},after:120}
  l.edit(a.id,textDocument('grown'),false,a.revisionId,undefined,measured)
  expect(l.placement(b.id).y).toBe(133);expect(l.placement(c.id).y).toBe(226)
  l.undo(w.id);expect(l.placement(a.id).content).toEqual(a.content);expect(l.placement(c.id).y).toBe(186)
  l.redo(w.id);expect(l.placement(c.id).y).toBe(226)
  l.edit(a.id,textDocument('short again'),false,l.placement(a.id).revisionId,undefined,{before:{[a.id]:120,[b.id]:80,[c.id]:80},after:80})
  expect(l.placement(b.id).y).toBe(93);expect(l.placement(c.id).y).toBe(186)
  l.flags([b.id],{locked:true})
  l.edit(a.id,textDocument('grown near lock'),false,l.placement(a.id).revisionId,undefined,measured)
  expect(l.placement(b.id).y).toBe(93);expect(l.placement(c.id).y).toBe(186)
 }finally{l.close()}
})


test('insertion targets the bounded gap between neighbouring units, not empty canvas',()=>{
 const items=[unit('a',0,0),unit('b',113,0),unit('c',226,0)]
 expect(dropTarget(items,'c',{x:106,y:40})).toMatchObject({target:{id:'b'},mode:'before',axis:'x'})
 expect(dropTarget(items,'c',{x:106,y:100})).toBeNull()
 expect(dropTarget([items[0],unit('b',300,0),unit('c',500,0)],'c',{x:200,y:40})).toBeNull()
 const column=[unit('a',0,0),unit('b',0,93),unit('c',0,186)]
 expect(dropTarget(column,'c',{x:40,y:86})).toMatchObject({target:{id:'b'},mode:'before',axis:'y'})
})

test('collective corner scaling reflows neighbouring rigid groups with one Undo and Redo',()=>{
 const l=openLibrary(':memory:')
 try{
  const w=l.createWorkspace('Canvas','Collective reflow')
  const a=l.add(w.id,{x:0,y:0,width:100}),b=l.add(w.id,{x:113,y:0,width:100})
  const [c,d]=seedLegacyGeometry(l,()=>[l.add(w.id,{x:226,y:0,width:100}),l.add(w.id,{x:226,y:93,width:100})])
  l.group([a.id,b.id]);l.group([c.id,d.id])
  const heights=Object.fromEntries([a,b,c,d].map(p=>[p.id,80]))
  const before=l.readWorkspace(w.id).placements
  l.transformSelection([a.id,b.id],{x:0,y:0},{x:0,y:0},2,undefined,true,heights)
  expect(l.placement(b.id)).toMatchObject({x:226,width:200,contentScale:2})
  expect(l.placement(c.id)).toMatchObject({x:439,y:0,width:100,contentScale:1})
  expect(l.placement(d.id)).toMatchObject({x:439,y:93,width:100,contentScale:1})
  const grown=l.readWorkspace(w.id).placements
  l.undo(w.id);expect(l.readWorkspace(w.id).placements).toEqual(before)
  l.redo(w.id);expect(l.readWorkspace(w.id).placements).toEqual(grown)
  l.transformSelection([a.id,b.id],{x:0,y:0},{x:0,y:0},.5,undefined,true,{...heights,[a.id]:160,[b.id]:160})
  expect(l.placement(c.id).x).toBe(226);expect(l.placement(d.id).x).toBe(226)
  l.flags([c.id],{locked:true})
  const locked=l.readWorkspace(w.id).placements
  expect(()=>l.transformSelection([a.id,b.id],{x:0,y:0},{x:0,y:0},2,undefined,true,heights)).toThrow(/lock/i)
  expect(l.readWorkspace(w.id).placements).toEqual(locked)
  l.setSetting('uiSettings',{fibonacciSpacing:false})
  l.transformSelection([a.id,b.id],{x:0,y:0},{x:0,y:0},2,undefined,true,heights)
  expect(l.placement(c.id).x).toBe(226)
 }finally{l.close()}
})
test('nested group scale moves only sibling units, and an external obstacle blocks collisions atomically',()=>{
 const l=openLibrary(':memory:')
 try{
  const w=l.createWorkspace('Canvas','Nested collective')
  const a=l.add(w.id,{x:0,y:0,width:100}),b=l.add(w.id,{x:113,y:0,width:100}),c=l.add(w.id,{x:226,y:0,width:100}),d=l.add(w.id,{x:339,y:0,width:100})
  l.group([a.id,b.id]);l.group([a.id,b.id,c.id])
  const heights=Object.fromEntries([a,b,c,d].map(p=>[p.id,80]))
  const before=l.readWorkspace(w.id).placements
  expect(()=>l.transformSelection([a.id,b.id],{x:0,y:0},{x:0,y:0},1.5,undefined,true,heights)).toThrow(/block|overlap/i)
  expect(l.readWorkspace(w.id).placements).toEqual(before)
  l.transformSelection([d.id],{x:d.x,y:0},{x:300,y:0},1)
  l.transformSelection([a.id,b.id],{x:0,y:0},{x:0,y:0},1.5,undefined,true,heights)
  expect(l.placement(c.id).x).toBe(332.5);// Requested gap was 313; the nearest Fibonacci gap is 377.
  expect(l.placement(d.id).x).toBe(703)
 }finally{l.close()}
})

test('direct multi-capture honours the drop origin and compacts 20 mixed-height items in five columns',()=>{
 const l=openLibrary(':memory:')
 try{
  const w=l.createWorkspace('Canvas','Direct drop fixture'),origin={x:150,y:240,width:200}
  const entries=Array.from({length:20},(_,i)=>({kind:'text' as const,content:textDocument(i===0?'long '.repeat(80):String(i))}))
  const ps=l.captureBatch(w.id,origin,entries,'twenty',l.sessionId)
  expect(ps[0]).toMatchObject(origin)
  expect(new Set(ps.map(p=>p.x)).size).toBe(5)
  for(let i=0;i<15;i++)expect(ps[i+5].x).toBe(ps[i].x)
  expect(ps[5].y).toBeGreaterThan(ps[6].y)
  expect(ps[1].x).toBeGreaterThan(ps[0].x+ps[0].width)
  expect(ps.every(p=>p.groupId===null&&p.sectionId===null)).toBe(true)
  l.undo(w.id);expect(l.readWorkspace(w.id).placements).toHaveLength(0)
 }finally{l.close()}
})
test('nearest clear batch origin may use both coordinates, not only an axis projection',()=>{
 const obstacles=[unit('horizontal',-292,-12,684,104),unit('vertical',8,-312,84,704)]
 expect(nearestFreeOrigin({x:0,y:0},{width:100,height:80},obstacles,8)).toEqual({x:-100,y:-100})
 expect(nearestFreeOrigin({x:500,y:500},{width:100,height:80},obstacles,8)).toEqual({x:500,y:500})
})
test('a centre swap preserves a locked middle slot when unequal widths fit the original positions',()=>{
 const items=[unit('a',0,0,100),unit('b',180,0,100,80,true),unit('c',350,0,150)]
 const plan=planReorder(items,'c','a','swap','x')
 expect(plan.map(p=>[p.id,p.x])).toEqual([['c',0],['b',180],['a',350]])
})
