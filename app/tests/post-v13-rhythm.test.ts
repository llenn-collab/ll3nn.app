import {test,expect} from 'vitest'
import {gap,findRhythmEdges,planRhythmReflow,type RhythmBox} from '../src/core/rhythm'
import {defaultTypography,type RhythmRank} from '../src/core/typography'
const profile=defaultTypography.global.spacing
const box=(id:string,role:RhythmRank,y:number,height:number,more:Partial<RhythmBox>={}):RhythmBox=>({id,role,x:0,y,width:160,height,context:'root',locked:false,revisionId:id+'-revision',...more})
test('directional role gaps and subtype precedence are independent by axis',()=>{
 const h=box('h','heading',0,40),b=box('b','body',53,20),s=box('s','subheading',0,25)
 expect(gap(profile,'y',h,b)).toBe(13);expect(gap(profile,'y',b,h)).toBe(55);expect(gap(profile,'y',s,b)).toBe(8);expect(gap(profile,'y',b,b)).toBe(13)
 expect(gap(profile,'x',h,b)).toBe(21)
 const a=box('a','special',0,20,{subtype:'question'}),z=box('z','special',0,20,{subtype:'quotation'})
 const custom={...profile,special:{question:{y:{after:34}},quotation:{y:{before:8}}}}
 expect(gap(custom,'y',a,z)).toBe(8);expect(gap(custom,'y',a,b)).toBe(34);expect(gap(custom,'x',a,z)).toBe(21)
})
test('pre-edit adjacency recognizes nearest matching run, excludes other contexts and arbitrary gaps',()=>{
 const before=[box('h','heading',0,40),box('b','body',53,20),box('next','heading',128,40),box('far','heading',900,40),box('other','heading',128,40,{context:'nested'}),box('side','body',53,20,{x:500})]
 expect(findRhythmEdges(before,profile)).toEqual([{axis:'y',before:'h',after:'b'},{axis:'y',before:'b',after:'next'}])
 const after=before.map(b=>b.id==='b'?{...b,height:30}:b),snapshot=JSON.stringify(before)
 const result=planRhythmReflow(before,after,['b'],profile,profile)
 expect(result).toEqual({changes:[{id:'next',expected:{x:0,y:128,width:160,revisionId:'next-revision'},geometry:{x:0,y:138,width:160}}],blocked:[]})
 expect(planRhythmReflow(before,after,['b'],profile,profile)).toEqual(result)
 expect(JSON.stringify(before)).toBe(snapshot)
})
test('role change recomputes both incident gaps while preserving leading anchor',()=>{
 const before=[box('h','heading',0,40),box('b','body',53,20),box('next','heading',128,40)]
 const after=before.map(b=>b.id==='b'?{...b,role:'subheading' as const,height:25}:b)
 expect(planRhythmReflow(before,after,['b'],profile,profile).changes.map(c=>[c.id,c.geometry.y])).toEqual([['b',61],['next',141]])
})
test('locked downstream and newly intersecting obstacle block the whole run',()=>{
 const before=[box('h','heading',0,40),box('b','body',53,20),box('next','heading',128,40,{locked:true})]
 const after=before.map(b=>b.id==='b'?{...b,height:30}:b)
 expect(planRhythmReflow(before,after,['b'],profile,profile)).toEqual({changes:[],blocked:['next']})
 const free=before.map(b=>({...b,locked:false})),obstacle=box('obstacle','body',172,20)
 const result=planRhythmReflow([...free,obstacle],[...free.map(b=>b.id==='b'?{...b,height:30}:b),obstacle],['b'],profile,profile)
 expect(result.changes).toEqual([]);expect(result.blocked.length).toBeGreaterThan(0)
})
test('horizontal growth changes x only and stable mutual nearest resolves ties',()=>{
 const a=box('a','heading',0,40,{width:100}),b=box('b','body',0,40,{x:121}),z=box('z','body',0,40,{x:121})
 expect(findRhythmEdges([z,b,a],profile)).toEqual([{axis:'x',before:'a',after:'b'}])
 const result=planRhythmReflow([a,b],[{...a,width:110},b],['a'],profile,profile)
 expect(result.changes[0].geometry).toEqual({x:131,y:0,width:160})
 expect(()=>findRhythmEdges([{...a,height:NaN},b],profile)).toThrow()
})
