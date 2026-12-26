import {describe,expect,it} from 'vitest'
import {
  buildSpatialScopes, defaultSpacingPolicy, evaluateSpatial, FIBONACCI_SEQUENCE, immediatePairs,
  measureSpacing, nearestSequence, normalizeSpacingPolicy, scopeForSelection, sectionVisibleHeight, sequenceWithin, unitsCompliant,
  type SpacingPolicy
} from '../src/core/spatialGrammar'

type P={id:string;x:number;y:number;width:number;locked:boolean;groupId:string|null;groupPath:string|null;sectionId?:string|null}
const at=(id:string,x:number,y=0,extra:Partial<P>={}):P=>({id,x,y,width:100,locked:false,groupId:null,groupPath:null,sectionId:null,...extra})
const inGroup=(id:string,x:number,y:number,groupId:string,extra:Partial<P>={}):P=>at(id,x,y,{groupId,groupPath:JSON.stringify([{id:groupId,locked:false}]),...extra})
const heights=(ids:string[],height=50)=>Object.fromEntries(ids.map(id=>[id,height]))
const policy=(patch:Partial<SpacingPolicy>={})=>normalizeSpacingPolicy({...defaultSpacingPolicy,...patch})
const codes=(input:Parameters<typeof evaluateSpatial>[0],p:Partial<SpacingPolicy>={})=>evaluateSpatial(input,policy(p)).violations.map(v=>v.code)

describe('strict Fibonacci sequence policy (#17/#18)',()=>{
  it('exposes exactly the 25 owner-approved values, starting at 1',()=>{
    expect(FIBONACCI_SEQUENCE).toEqual([1,2,3,5,8,13,21,34,55,89,144,233,377,610,987,1597,2584,4181,6765,10946,17711,28657,46368,75025,121393])
    expect(FIBONACCI_SEQUENCE).toHaveLength(25)
    expect(FIBONACCI_SEQUENCE).not.toContain(0)
    expect(defaultSpacingPolicy).toMatchObject({enabled:true,minGap:1,maxGap:121393,preferredGap:13,reflowStrategy:'adaptive'})
  })
  it('never uses zero or fractional gaps and breaks equal-distance ties upwards',()=>{
    expect(nearestSequence(11,policy())).toBe(13)
    expect(nearestSequence(17,policy())).toBe(21)
    expect(nearestSequence(0,policy())).toBe(1)
    expect(nearestSequence(-40,policy())).toBe(1)
    expect(nearestSequence(200000,policy())).toBe(121393)
    expect(nearestSequence(2.4,policy())).toBe(2)
    expect(()=>nearestSequence(Number.NaN,policy())).toThrow()
  })
  it('repairs invalid stored settings deterministically without inventing a range',()=>{
    expect(normalizeSpacingPolicy({minGap:0,maxGap:7,preferredGap:4})).toMatchObject({minGap:1,maxGap:121393,preferredGap:5})
    expect(normalizeSpacingPolicy({minGap:8,maxGap:34,preferredGap:100,hierarchyGap:2})).toMatchObject({minGap:8,maxGap:34,preferredGap:34,hierarchyGap:8})
    expect(normalizeSpacingPolicy({reflowStrategy:'chaos' as never}).reflowStrategy).toBe('adaptive')
    expect(sequenceWithin({minGap:8,maxGap:34})).toEqual([8,13,21,34])
  })
})

describe('exact world geometry oracle',()=>{
  it('accepts a valid row and column with alignment allowed',()=>{
    const a=at('a',0),b=at('b',113),c=at('c',226)
    expect(evaluateSpatial({placements:[a,b,c],heights:heights(['a','b','c'])},policy()).ok).toBe(true)
    const column=[at('d',0,0),at('e',0,63),at('f',0,126)]
    expect(evaluateSpatial({placements:column,heights:heights(['d','e','f'])},policy()).ok).toBe(true)
  })
  it('rejects non-sequence, contact, overlap and out-of-range gaps without rounding labels',()=>{
    expect(codes({placements:[at('a',0),at('b',112)],heights:heights(['a','b'])})).toEqual(['gap-not-fibonacci'])
    expect(codes({placements:[at('a',0),at('b',100)],heights:heights(['a','b'])})).toEqual(['contact'])
    expect(codes({placements:[at('a',0),at('b',50)],heights:heights(['a','b'])})).toEqual(['overlap'])
    expect(codes({placements:[at('a',0),at('b',105)],heights:heights(['a','b'])},{minGap:8,maxGap:34})).toEqual(['gap-below-min'])
    expect(codes({placements:[at('a',0),at('b',155)],heights:heights(['a','b'])},{minGap:8,maxGap:34})).toEqual(['gap-above-max'])
  })
  it('measures an exact fractional gap and tolerates only sub-epsilon drift',()=>{
    expect(codes({placements:[at('a',0.5),at('b',113.5)],heights:heights(['a','b'])})).toEqual([])
    expect(codes({placements:[at('a',0),at('b',113.0004)],heights:heights(['a','b'])})).toEqual([])
    expect(codes({placements:[at('a',0),at('b',113.002)],heights:heights(['a','b'])})).toEqual(['gap-not-fibonacci'])
  })
  it('constrains only meaningful immediate neighbours, never all pairs',()=>{
    const units=[at('a',0),at('c',113),at('b',600)]
    const report=evaluateSpatial({placements:units,heights:heights(['a','b','c'])},policy())
    expect(report.violations).toHaveLength(1)
    expect(report.violations[0]).toMatchObject({unitId:'placement:c',neighborId:'placement:b',axis:'x',gap:387})
    expect(immediatePairs(buildSpatialScopes({placements:units,heights:heights(['a','b','c'])})[0].units,'x').map(p=>[p.left.id,p.right.id])).toEqual([['placement:a','placement:c'],['placement:c','placement:b']])
  })
  it('constrains both projections of an isolated diagonal neighbour, not Euclidean distance',()=>{
    const near=[at('a',0,0),at('b',113,63)]
    expect(evaluateSpatial({placements:near,heights:heights(['a','b'])},policy()).ok).toBe(true)
    const invalid=[at('a',0,0),at('b',113,60)]
    expect(codes({placements:invalid,heights:heights(['a','b'])})).toEqual(['diagonal-projection'])
    const far=[at('a',0,0),at('b',200,200)]
    expect(codes({placements:far,heights:heights(['a','b'])}).sort()).toEqual(['diagonal-projection','diagonal-projection'])
  })
  it('treats sections and groups as atomic external units and recurses inside them',()=>{
    const members=[inGroup('m1',10,40,'g1'),inGroup('m2',123,40,'g1')]
    const outside=at('out',236,0)
    const report=evaluateSpatial({placements:[...members,outside],heights:heights(['m1','m2','out'])},policy())
    expect(report.ok).toBe(true)
    expect(report.scopes).toBe(2)
    const groupScopeReport=evaluateSpatial({placements:[inGroup('m1',10,40,'g1'),inGroup('m2',122,40,'g1')],heights:heights(['m1','m2'])},policy())
    expect(groupScopeReport.violations.map(v=>v.scopeId)).toContain('group:g1')
    expect(groupScopeReport.violations[0].message).toContain('horizontal gap')
  })
  it('uses the section visible envelope externally and skips collapsed interiors',()=>{
    const section={id:'s1',parentId:null,x:0,y:0,width:400,height:300,collapsed:false,locked:false}
    const inside=[at('a',10,40,{sectionId:'s1'}),at('b',123,40,{sectionId:'s1'})]
    const outside=[at('out',413,0)]
    expect(evaluateSpatial({placements:[...inside,...outside],sections:[section],heights:heights(['a','b','out'])},policy()).ok).toBe(true)
    expect(codes({placements:[...inside,at('out',410,0)],sections:[section],heights:heights(['a','b','out'])})).toEqual(['gap-not-fibonacci'])
    const collapsed=[{...section,collapsed:true},at('a',10,200,{sectionId:'s1'}),at('b',500,200,{sectionId:'s1'})]
    const report=evaluateSpatial({placements:collapsed.slice(1) as P[],sections:[collapsed[0] as never],heights:heights(['a','b'])},policy())
    expect(report.violations).toEqual([])
    expect(sectionVisibleHeight({height:300,collapsed:true})).toBe(44)
  })
  it('evaluates nested sections in their own sibling scope',()=>{
    const sections=[
      {id:'outer',parentId:null,x:0,y:0,width:400,height:300,collapsed:false,locked:false},
      {id:'inner',parentId:'outer',x:10,y:40,width:300,height:200,collapsed:false,locked:false}
    ]
    const placements=[at('a',30,80,{sectionId:'inner'}),at('b',143,80,{sectionId:'inner'})]
    expect(evaluateSpatial({placements,sections,heights:heights(['a','b'])},policy()).ok).toBe(true)
  })
  it('is read-only over legacy geometry and reports deterministic ordering',()=>{
    const placements=[at('b',112),at('a',0)]
    const snapshot=JSON.stringify(placements)
    const first=evaluateSpatial({placements,heights:heights(['a','b'])},policy())
    const second=evaluateSpatial({placements,heights:heights(['a','b'])},policy())
    expect(JSON.stringify(placements)).toBe(snapshot)
    expect(second).toEqual(first)
    expect(first.violations[0].code).toBe('gap-not-fibonacci')
  })
  it('finds the deepest common scope for a selection and keeps container identity atomic',()=>{
    const placements=[inGroup('m1',0,0,'g1'),inGroup('m2',113,0,'g1'),at('solo',400,0)]
    const input={placements,heights:heights(['m1','m2','solo'])}
    const inside=scopeForSelection(input,['m1','m2'],policy())
    expect(inside?.scope.kind).toBe('root')
    expect(inside?.moving).toEqual(['group:g1'])
    const root=scopeForSelection(input,['m1','solo'],policy())
    expect(root?.scope.kind).toBe('root')
    expect(root?.moving?.sort()).toEqual(['group:g1','placement:solo'])
  })
  it('reports measurements and compliance for Settings and the canvas overlay',()=>{
    const scope=buildSpatialScopes({placements:[at('a',0),at('b',113)],heights:heights(['a','b'])})[0]
    expect(measureSpacing(scope,'x',policy())).toEqual([{axis:'x',from:'placement:a',to:'placement:b',distance:13,compliant:true}])
    expect(unitsCompliant(scope.units[0],scope.units[1],policy())).toBe(true)
  })
})
