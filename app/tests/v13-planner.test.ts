import {describe,expect,it} from 'vitest'
import {defaultSpacingPolicy, evaluateSpatial, normalizeSpacingPolicy, scopeForSelection, type SpacingPolicy} from '../src/core/spatialGrammar'
import {describePlanFailure, gapIsValid, planBudget, planMove, planNormalize, planResize, planSpacing, type PlanRect} from '../src/core/planner'

const rect=(id:string,x:number,width=100,extra:Partial<PlanRect>={}):PlanRect=>({id,x,y:0,width,height:50,locked:false,...extra})
const policy=(patch:Partial<SpacingPolicy>={})=>normalizeSpacingPolicy({...defaultSpacingPolicy,...patch})
const gap=(units:PlanRect[],axis:'x'|'y'='x')=>{
  const sorted=[...units].sort((a,b)=>a[axis]-b[axis])
  return sorted.slice(1).map((unit,index)=>unit[axis]-(sorted[index][axis]+sorted[index][axis==='x'?'width':'height']))
}
const report=(units:PlanRect[])=>evaluateSpatial({placements:units.map(unit=>({id:unit.id,x:unit.x,y:unit.y,width:unit.width,locked:unit.locked,groupId:null,groupPath:null})),heights:Object.fromEntries(units.map(unit=>[unit.id,unit.height]))},policy())

describe('deterministic constraint planner (#28)',()=>{
  it('only applies requested geometry when the policy is disabled by Settings',()=>{
    const units=[rect('a',0),rect('b',112)]
    const result=planMove({units,ids:['b'],delta:{x:0,y:0},policy:policy({enabled:false})})
    expect(result.ok).toBe(true)
    if(result.ok)expect(result.units[1].x).toBe(112)
  })
  it('leaves a compliant arrangement untouched and reports no steps',()=>{
    const units=[rect('a',0),rect('b',113)]
    const result=planMove({units,ids:['b'],delta:{x:0,y:0},policy:policy()})
    expect(result.ok).toBe(true)
    if(result.ok){expect(result.steps).toEqual([]);expect(gap(result.units)).toEqual([13])}
  })
  it('repairs 11 to 13 and 17 to 21 by moving the unit while both neighbours stay fixed',()=>{
    const eleven=planMove({units:[rect('a',0),rect('b',113)],ids:['b'],delta:{x:-2,y:0},policy:policy()})
    expect(eleven.ok).toBe(true)
    if(eleven.ok){expect(gap(eleven.units)).toEqual([13]);expect(eleven.units[0]).toMatchObject({id:'a',x:0});expect(eleven.steps[0].reason).toContain('neighbours fixed')}
    const seventeen=planMove({units:[rect('a',0),rect('b',113)],ids:['b'],delta:{x:4,y:0},policy:policy()})
    expect(seventeen.ok).toBe(true)
    if(seventeen.ok)expect(gap(seventeen.units)).toEqual([21])
  })
  it('keeps a stationary neighbour when a resize already produced a valid gap (21→13 and 21→5)',()=>{
    for(const width of [108,116]){
      const units=[rect('a',0),rect('b',121)]
      const result=planResize({units,id:'a',width,policy:policy()})
      expect(result.ok).toBe(true)
      if(result.ok){expect(result.steps).toEqual([]);expect(gap(result.units)).toEqual([21-width+100]);expect(result.units.find(unit=>unit.id==='b')!.x).toBe(121)}
    }
  })
  it('repairs a resize that would create 11 by repositioning the resized unit',()=>{
    const units=[rect('a',0),rect('b',121)]
    const result=planResize({units,id:'a',width:110,policy:policy()})
    expect(result.ok).toBe(true)
    if(result.ok){expect(gap(result.units)).toEqual([13]);expect(result.units.find(unit=>unit.id==='b')!.x).toBe(121);expect(report(result.units).ok).toBe(true)}
  })
  it('pulls an oversized >=121393 gap back into the configured maximum',()=>{
    const result=planMove({units:[rect('a',0),rect('b',200100)],ids:['b'],delta:{x:0,y:0},policy:policy()})
    expect(result.ok).toBe(true)
    if(result.ok)expect(gap(result.units)).toEqual([121393])
    const clamped=planMove({units:[rect('a',0),rect('b',200100)],ids:['b'],delta:{x:0,y:0},policy:policy({maxGap:34})})
    expect(clamped.ok).toBe(true)
    if(clamped.ok)expect(gap(clamped.units)).toEqual([34])
  })
  it('fails atomically and retains every original coordinate when neighbours cannot move',()=>{
    const units=[rect('a',0),rect('m',106,8),rect('b',120,100,{locked:true})]
    units[0].locked=true
    const result=planMove({units,ids:['m'],delta:{x:0,y:0},policy:policy()})
    expect(result).toMatchObject({ok:false,code:'infeasible',units})
    if(!result.ok)expect(describePlanFailure(result)).toContain('existing geometry retained')
  })
  it('rejects changes to locked material with a locked failure',()=>{
    const units=[rect('a',0,100,{locked:true}),rect('b',113)]
    expect(planMove({units,ids:['a'],delta:{x:5,y:0},policy:policy()})).toMatchObject({ok:false,code:'locked'})
    expect(planMove({units,ids:['b'],delta:{x:5,y:0},policy:policy({enabled:false})}).ok).toBe(true)
  })
  it('shifts an unlocked neighbour chain when the moving unit cannot satisfy both sides',()=>{
    const units=[rect('a',0),rect('b',113,110),rect('c',226)]
    const result=planResize({units,id:'b',width:113,policy:policy()})
    expect(result.ok).toBe(true)
    if(result.ok){expect(gap(result.units)[0]).toBe(13);expect(report(result.units).ok).toBe(true);expect(result.steps.some(step=>step.reason.includes('chain'))).toBe(true)}
  })
  it('honours preserve-positions by refusing to move neighbours',()=>{
    const units=[rect('a',0),rect('b',113,110),rect('c',226)]
    const result=planResize({units,id:'b',width:113,policy:policy(),strategy:'preserve-positions'})
    expect(result.ok).toBe(false)
    if(!result.ok){expect(result.units).toEqual(units);expect(result.code).toBe('infeasible')}
  })
  it('implements compact and spacious presets strictly inside the configured range',()=>{
    const units=[rect('a',0),rect('b',113)]
    const compact=planMove({units,ids:['b'],delta:{x:-2,y:0},policy:policy(),strategy:'compact'})
    expect(compact.ok).toBe(true)
    if(compact.ok)expect(gap(compact.units)).toEqual([1])
    const spacious=planMove({units,ids:['b'],delta:{x:-2,y:0},policy:policy(),strategy:'spacious'})
    expect(spacious.ok).toBe(true)
    if(spacious.ok)expect(gap(spacious.units)).toEqual([121393])
  })
  it('normalizes only invalid gaps and leaves a compliant layout byte-identical',()=>{
    const invalid=[rect('a',0),rect('b',112),rect('c',225)]
    const normalized=planNormalize(invalid,policy())
    expect(normalized.ok).toBe(true)
    if(normalized.ok){expect(report(normalized.units).ok).toBe(true);expect(normalized.units.map(unit=>unit.x)).toEqual([0,113,226])}
    const compliant=[rect('a',0),rect('b',113)]
    const untouched=planNormalize(compliant,policy())
    expect(untouched.ok).toBe(true)
    if(untouched.ok)expect(untouched.units).toEqual(compliant)
  })
  it('is idempotent and deterministic',()=>{
    const units=[rect('a',0),rect('b',113),rect('c',234)]
    const first=planMove({units,ids:['c'],delta:{x:5,y:0},policy:policy()})
    const second=planMove({units,ids:['c'],delta:{x:5,y:0},policy:policy()})
    expect(second).toEqual(first)
    expect(first.ok).toBe(true)
    if(first.ok){
      const again=planSpacing({units:first.units,moving:['c'],policy:policy()})
      expect(again.ok).toBe(true)
      if(again.ok)expect(again.units).toEqual(first.units)
    }
  })
  it('reports cancellation and the bounded search budget without committing',()=>{
    const units=[rect('a',0),rect('b',113),rect('c',226)]
    expect(planMove({units,ids:['c'],delta:{x:0,y:0},policy:policy(),cancel:()=>true})).toMatchObject({ok:false,code:'cancelled',units})
    const twoViolations=[rect('a',0),rect('b',113),rect('c',226)]
    const result=planSpacing({units:twoViolations,moving:['b'],desired:{b:{x:124}},policy:policy(),maxSteps:1})
    expect(result.ok).toBe(false)
    if(!result.ok){expect(result.code).toBe('budget');expect(result.units).toEqual(twoViolations)}
    expect(planBudget(5).passes).toBeGreaterThanOrEqual(64)
  })
  it('validates malformed geometry instead of guessing',()=>{
    expect(planMove({units:[],ids:['a'],delta:{x:0,y:0},policy:policy()})).toMatchObject({ok:false,code:'invalid'})
    expect(planMove({units:[rect('a',0)],ids:['missing'],delta:{x:0,y:0},policy:policy()})).toMatchObject({ok:false,code:'invalid'})
    expect(planMove({units:[rect('a',0)],ids:['a'],delta:{x:Number.NaN,y:0},policy:policy()})).toMatchObject({ok:false,code:'invalid'})
  })
  it('plans inside the deepest scope only, leaving unrelated units untouched',()=>{
    const groupPath=JSON.stringify([{id:'g1',locked:false}])
    const placements=[{id:'m1',x:0,y:0,width:100,locked:false,groupId:'g1',groupPath},{id:'m2',x:113,y:0,width:100,locked:false,groupId:'g1',groupPath},{id:'solo',x:400,y:0,width:100,locked:false,groupId:null,groupPath:null}]
    const input={placements,heights:{m1:50,m2:50,solo:50}}
    const selected=scopeForSelection(input,['m1','m2'],policy())!
    const units=selected.scope.units.map(unit=>({id:unit.id,x:unit.x,y:unit.y,width:unit.width,height:unit.height,locked:unit.locked}))
    expect(selected.moving).toEqual(['group:g1'])
    expect(units.map(unit=>unit.id)).toEqual(['placement:solo','group:g1'])
    const result=planMove({units,ids:selected.moving,delta:{x:0,y:0},policy:policy()})
    expect(result.ok).toBe(true)
    if(result.ok)expect(result.units.find(unit=>unit.id==='placement:solo')).toMatchObject({x:400})
    const partial=scopeForSelection(input,['m1'],policy())!
    expect(partial.scope.kind).toBe('group')
    expect(partial.moving).toEqual(['placement:m1'])
    expect(gapIsValid(13,policy())).toBe(true)
  })
})
