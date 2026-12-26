import {expect,it} from 'vitest'
import {defaultSpacingPolicy,evaluateSpatial} from '../src/core/spatialGrammar'
import {planMove,planNormalize,type PlanRect} from '../src/core/planner'
const p=(id:string,x:number,y=0,locked=false):PlanRect=>({id,x,y,width:100,height:50,locked})
const report=(units:PlanRect[])=>evaluateSpatial({placements:units.map(u=>({...u,groupId:null,groupPath:null,sectionId:null})),heights:Object.fromEntries(units.map(u=>[u.id,u.height]))},defaultSpacingPolicy)
it('never returns a successful overlapping move; repositions an unlocked unit when feasible',()=>{
 const units=[p('a',0),p('b',113)]
 const r=planMove({units,ids:['b'],delta:{x:-20,y:0},policy:defaultSpacingPolicy})
 expect(r.ok).toBe(true)
 if(r.ok){expect(report(r.units).ok).toBe(true);expect(r.units[0].x).toBe(0)}
})
it('repairs both projections of an isolated diagonal move',()=>{
 const units=[p('a',0),p('b',113,63)]
 const r=planMove({units,ids:['b'],delta:{x:4,y:4},policy:defaultSpacingPolicy})
 expect(r.ok).toBe(true)
 if(r.ok){expect(report(r.units).ok).toBe(true);expect(r.units[0]).toEqual(units[0]);expect(r.units[1]).toMatchObject({x:121,y:71})}
})
it('normalization refuses an irreparable overlapping locked pair',()=>{
 const units=[p('a',0,0,true),p('b',90,0,true)]
 const r=planNormalize(units,defaultSpacingPolicy)
 expect(r).toMatchObject({ok:false,units,steps:[]})
})
it('does not repair an unrelated legacy gap',()=>{
 const units=[p('a',0),p('b',117),p('c',230)]
 const r=planMove({units,ids:['c'],delta:{x:0,y:0},policy:defaultSpacingPolicy})
 expect(r.ok).toBe(true)
 if(r.ok)expect(r.units).toEqual(units)
})
