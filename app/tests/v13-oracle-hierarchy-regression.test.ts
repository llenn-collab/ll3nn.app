import {expect,it} from 'vitest'
import {buildSpatialScopes,defaultSpacingPolicy,evaluateSpatial,scopeForSelection,type SpatialInput} from '../src/core/spatialGrammar'
type P=SpatialInput['placements'][number]
const p=(id:string,x:number,y:number,extra:Partial<P>={}):P=>({id,x,y,width:100,locked:false,groupId:null,groupPath:null,sectionId:null,...extra})
const section=(id:string,parentId:string|null,locked=false,collapsed=false)=>({id,parentId,x:0,y:0,width:500,height:400,locked,collapsed})
const policy=defaultSpacingPolicy
it('reports invalid gaps in expanded nested section interiors, not just root',()=>{
 const placements=[p('a',20,60,{sectionId:'inner'}),p('b',137,60,{sectionId:'inner'})]
 const input={placements,sections:[section('outer',null),section('inner','outer')],heights:{a:50,b:50}}
 expect(evaluateSpatial(input,policy).violations).toContainEqual(expect.objectContaining({scopeId:'section:inner',gap:17,code:'gap-not-fibonacci'}))
 expect(scopeForSelection(input,['a','b'],policy)?.scope.id).toBe('section:inner')
 expect(evaluateSpatial({...input,sections:[section('outer',null,false,true),section('inner','outer')]},policy).ok).toBe(true)
})
it('inherits ancestor locks inside expanded sections and protects an envelope with locked descendants',()=>{
 const placements=[p('a',20,60,{sectionId:'inner'}),p('b',133,60,{sectionId:'inner'})]
 const input={placements,sections:[section('outer',null,true),section('inner','outer')],heights:{a:50,b:50}}
 const root=buildSpatialScopes(input)[0],inner=root.children[0].children[0]
 expect(inner.units.map(u=>u.locked)).toEqual([true,true])
 const unlocked={...input,sections:[section('outer',null),section('inner','outer')],placements:[{...placements[0],locked:true},placements[1]]}
 expect(buildSpatialScopes(unlocked)[0].units[0].locked).toBe(true)
 expect(buildSpatialScopes(unlocked)[0].children[0].children[0].units.map(u=>u.locked)).toEqual([true,false])
})
it('does not invent a distant diagonal constraint through an intervening neighbour',()=>{
 const placements=[p('a',0,0),p('b',113,63),p('c',226,126)]
 expect(evaluateSpatial({placements,heights:{a:50,b:50,c:50}},policy).violations).toEqual([])
})
it('rejects corner contact even without overlapping projections',()=>{
 const placements=[p('a',0,0),p('b',100,50)]
 expect(evaluateSpatial({placements,heights:{a:50,b:50}},policy).violations).toContainEqual(expect.objectContaining({code:'contact',gap:0}))
})
it('inherits a locked group path when evaluating its inner members',()=>{
 const groupPath=JSON.stringify([{id:'g',locked:true}])
 const placements=[p('a',0,0,{groupId:'g',groupPath}),p('b',113,0,{groupId:'g',groupPath})]
 expect(buildSpatialScopes({placements,heights:{a:50,b:50}})[0].children[0].units.map(u=>u.locked)).toEqual([true,true])
})
