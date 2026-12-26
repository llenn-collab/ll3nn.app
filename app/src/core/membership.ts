// Shared typed destination planning. Geometry is independent of ownership;
// storage keeps the existing sectionId/groupPath columns for compatibility.
import {createConnectionGraph,type GraphInput} from './connectionGraph'
import {membership,pathOf} from './groups'
export type MembershipTarget={kind:'section'|'group';id:string}|null
type Member=GraphInput['placements'][number]
export function planMembershipMove(input:GraphInput,ids:readonly string[],target:MembershipTarget){
 const graph=createConnectionGraph(input),selected=new Set(ids)
 const moving=input.placements.filter(p=>!p.deleted&&selected.has(p.id))
 if(!moving.length||moving.length!==selected.size)throw new Error('Invalid membership selection')
 const owner=target?graph.get(target):undefined
 if(target&&(!owner||target.kind!=='group'&&target.kind!=='section'))throw new Error('Membership target not found')
 const path=owner&&target?.kind==='group'?pathOf(owner.members[0]).slice(0,pathOf(owner.members[0]).findIndex(g=>g.id===target.id)+1):[]
 const sectionId=target?.kind==='section'?target.id:owner?.members[0]?.sectionId??null
 if(path.some(g=>g.locked))throw new Error('Unlock protected group first')
 const carried=new Set(graph.owners.filter(o=>o.endpoint.kind==='group'&&o.members.length&&o.members.every(p=>selected.has(p.id))).map(o=>o.endpoint.id))
 if(path.some(g=>carried.has(g.id)))throw new Error('Cannot move a group into itself')
 const patch=(p:Member)=>{
  const suffix=pathOf(p).filter(g=>carried.has(g.id))
  return {id:p.id,sectionId,...membership([...path,...suffix])}
 }
 // Deleted members of a fully carried group must not restore into a
 // different owner scope. Unrelated trash rows are left alone.
 return [...moving,...input.placements.filter(p=>p.deleted&&pathOf(p).some(g=>carried.has(g.id)))].map(patch)
}
