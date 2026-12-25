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
  const groups=[[add(300,100),add(430,120)],[add(-400,800),add(-270,820)],[add(900,-700),add(1030,-680)]]
  for(const g of groups)l.group(g.map(p=>p.id))
  const loose=[add(-100,-200),add(600,600),add(150,900),add(900,200)]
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
test('Fibonacci spacing defaults enabled and Option bypass is explicitly opt-in',()=>{
 const ui=readUISettings(null)
 expect(ui.fibonacciSpacing).toBe(true)
 expect(ui.optionSpacingBypass).toBe(false)
 expect(updateUISettings(defaultUISettings,{fibonacciSpacing:false,optionSpacingBypass:true})).toMatchObject({fibonacciSpacing:false,optionSpacingBypass:true})
})
