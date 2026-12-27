import {test,expect} from 'vitest'
import {planDuplicate} from '../src/core/duplicate'
import {membership,pathOf} from '../src/core/groups'
import {textDocument,type Placement,type Section,type WorkspaceView,type Connection} from '../src/core/types'
const section=(id:string,parentId:string|null,x:number,y:number,width:number,height:number,locked=false):Section=>({id,workspaceId:'w',parentId,title:id,x,y,width,height,locked,collapsed:false,color:'blue'})
const placement=(id:string,sectionId:string|null,x:number,y:number,groups:string[]=[],locked=false):Placement=>({id,workspaceId:'w',itemId:'item-'+id,revisionId:'rev-'+id,sharedRevisionId:'rev-'+id,originId:null,originWorkspaceId:null,content:textDocument(id),kind:'text',mediaHash:null,url:null,crop:null,locked,converted:false,deleted:false,sectionId,x,y,width:100,...membership(groups.map(id=>({id,locked:false})))})
const edge=(id:string,fromId:string,toId:string,fromKind:Connection['fromKind']='placement',toKind:Connection['toKind']='placement'):Connection=>({id,workspaceId:'w',fromId,toId,fromKind,toKind,explanation:id,originId:'old',label:'label',direction:'both',route:'straight',fromAnchor:'top',toAnchor:'bottom'})
function fixture():WorkspaceView{return {id:'w',name:'Fixture',kind:'Canvas',createdAt:0,forkOf:null,sections:[section('P',null,0,0,1000,600),section('A','P',40,60,300,340,true),section('B','A',60,120,250,200,true),section('C','P',353,60,300,340)],placements:[placement('a','B',80,160,['g'],true),placement('b','B',190,160,['g']),placement('c','A',80,320),placement('z','C',380,100)],connections:[edge('ab','A','B','section','section'),edge('gc','g','c','group'),edge('outside','c','z')]}}
const ids=()=>{let n=0;return ()=> 'new-'+(++n)}
test('recursive duplicate copies each source once, remaps typed internal edges and preserves relative geometry',()=>{
 const view=fixture(),before=JSON.stringify(view),plan=planDuplicate(view,[{kind:'section',id:'A'},{kind:'section',id:'B'}],false,{a:40,b:40,c:40,z:40},ids())
 expect(plan.rootSectionIds).toHaveLength(1);expect(plan.rootPlacementIds).toEqual([])
 expect(plan.sections).toHaveLength(2);expect(plan.placements).toHaveLength(3)
 const A=plan.sections.find(s=>s.title==='A')!,B=plan.sections.find(s=>s.title==='B')!
 expect(A.parentId).toBe('P');expect(B.parentId).toBe(A.id)
 expect(A.x).toBeGreaterThanOrEqual(353)
 expect(A.x>=653+13||A.y>=400+13||A.y+A.height<=60-13).toBe(true)
 expect(B.x-A.x).toBe(20);expect(B.y-A.y).toBe(60)
 expect(plan.placements.map(p=>[p.x-A.x,p.y-A.y])).toEqual([[40,100],[150,100],[40,260]])
 expect(plan.placements.map(p=>p.sectionId)).toEqual([B.id,B.id,A.id])
 expect(plan.sections.every(s=>!s.locked)).toBe(true)
 expect(plan.placements.every(p=>!p.locked)).toBe(true)
 const group=plan.placements[0].groupId
 expect(group).not.toBe('g');expect(plan.placements[1].groupId).toBe(group)
 expect(plan.connections.map(c=>[c.fromId,c.toId,c.fromKind,c.toKind,c.explanation])).toEqual([[A.id,B.id,'section','section','ab'],[group,plan.placements[2].id,'group','placement','gc']])
 expect(plan.connections.every(c=>c.label==='label'&&c.route==='straight'&&c.originId===null)).toBe(true)
 expect(JSON.stringify(view)).toBe(before)
})
test('collective selection expands a group; exact selection preserves a surviving enclosing group',()=>{
 const view=fixture();view.sections!.forEach(s=>s.locked=false)
 const group=planDuplicate(view,[{kind:'placement',id:'a'}],false,{},ids())
 expect(group.placements).toHaveLength(2);expect(group.placements[0].sectionId).toBe('B')
 expect(group.placements[0].groupId).not.toBe('g')
 const exact=planDuplicate(view,[{kind:'placement',id:'a'}],true,{},ids())
 expect(exact.placements).toHaveLength(1);expect(exact.placements[0].sectionId).toBe('B')
 expect(pathOf(exact.placements[0])).toEqual([{id:'g',locked:false}])
 expect(exact.rootPlacementIds).toEqual([exact.placements[0].id]);expect(exact.sections).toEqual([])
})
test('surviving locked ancestors, invalid targets, and nonfinite measurements reject',()=>{
 const view=fixture()
 expect(()=>planDuplicate(view,[{kind:'section',id:'B'}],false,{},ids())).toThrow(/lock/i)
 expect(()=>planDuplicate(view,[{kind:'placement',id:'a'}],true,{},ids())).toThrow(/lock/i)
 expect(()=>planDuplicate(view,[{kind:'section',id:'missing'}],false,{},ids())).toThrow()
 expect(()=>planDuplicate(view,[{kind:'section',id:'A'},{kind:'placement',id:'a'}],false,{},ids())).toThrow()
 expect(()=>planDuplicate(view,[{kind:'section',id:'A'}],false,{a:NaN},ids())).toThrow()
})
