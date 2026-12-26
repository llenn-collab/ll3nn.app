// Connection lifecycle: typed owner identity, hierarchy and remapping.
// Callers supply a frozen workspace graph. No storage or semantic inference.
import {pathOf} from './groups'
import {defaultConnectionStyle,type Connection,type ConnectionKind,type ConnectEndpoint,type Placement,type Section} from './types'

type GraphPlacement=Pick<Placement,'id'|'workspaceId'|'itemId'|'originId'|'groupId'|'groupPath'|'sectionId'>&{deleted?:boolean|number}
type GraphSection=Pick<Section,'id'|'workspaceId'|'parentId'>
export type GraphInput={placements:GraphPlacement[];sections?:GraphSection[]}
export type OwnerSnapshot={endpoint:ConnectEndpoint;members:GraphPlacement[];parents:ConnectEndpoint[]}
export type EndpointMaps={placement:ReadonlyMap<string,string>;group:ReadonlyMap<string,string>;section?:ReadonlyMap<string,string>}
export const endpointKey=(e:ConnectEndpoint)=>e.kind+':'+e.id
export const edgeEndpoints=(c:Connection):[ConnectEndpoint,ConnectEndpoint]=>[{kind:c.fromKind??'placement',id:c.fromId},{kind:c.toKind??'placement',id:c.toId}]
export const sameEndpoint=(a:ConnectEndpoint,b:ConnectEndpoint)=>a.kind===b.kind&&a.id===b.id
export const incident=(c:Connection,e:ConnectEndpoint)=>edgeEndpoints(c).some(x=>sameEndpoint(x,e))
export function withEndpoints(c:Connection,from:ConnectEndpoint,to:ConnectEndpoint):Connection{
 if(sameEndpoint(from,to))throw new Error('Connection endpoints must remain distinct')
 return {...c,fromId:from.id,fromKind:from.kind,toId:to.id,toKind:to.kind}
}
export function remapConnection(c:Connection,maps:EndpointMaps,required=false):Connection|null{
 const [from,to]=edgeEndpoints(c),map=(e:ConnectEndpoint)=>maps[e.kind]?.get(e.id)
 const a=map(from),b=map(to)
 if(!a||!b){if(required)throw new Error('Cannot remap typed connection: '+c.id);return null}
 return withEndpoints(c,{...from,id:a},{...to,id:b})
}
export function createConnectionGraph(input:GraphInput,allowDeleted=false){
 const placements=input.placements.filter(p=>allowDeleted||!p.deleted),sections=input.sections??[]
 const sectionById=new Map(sections.map(s=>[s.id,s]))
 const sectionParents=(id:string|null|undefined):ConnectEndpoint[]=>{
  const out:ConnectEndpoint[]=[],seen=new Set<string>()
  while(id){if(seen.has(id))throw new Error('Section cycle');seen.add(id);const s=sectionById.get(id);if(!s)throw new Error('Connection owner has missing section');out.unshift({kind:'section',id});id=s.parentId}
  return out
 }
 const paths=new Map(placements.map(p=>[p.id,[...sectionParents(p.sectionId),...pathOf(p).map(g=>({kind:'group' as const,id:g.id}))]]))
 const owners=new Map<string,OwnerSnapshot>()
 const owner=(endpoint:ConnectEndpoint,members:GraphPlacement[],parents:ConnectEndpoint[])=>{
  owners.set(endpointKey(endpoint),{endpoint,members:[...members].sort((a,b)=>a.id.localeCompare(b.id)),parents})
 }
 for(const p of placements)owner({kind:'placement',id:p.id},[p],paths.get(p.id)!)
 const groups=new Map<string,GraphPlacement[]>()
 for(const p of placements)for(const g of pathOf(p))groups.set(g.id,[...(groups.get(g.id)??[]),p])
 for(const [id,ps] of groups){
  const endpoint:ConnectEndpoint={kind:'group',id}
  const parents=paths.get(ps[0].id)!.slice(0,paths.get(ps[0].id)!.findIndex(e=>sameEndpoint(e,endpoint)))
  owner(endpoint,ps,parents)
 }
 for(const s of sections)owner({kind:'section',id:s.id},placements.filter(p=>sectionParents(p.sectionId).some(e=>e.id===s.id)),sectionParents(s.parentId))
 const get=(e:ConnectEndpoint)=>owners.get(endpointKey(e))
 const contains=(a:ConnectEndpoint,b:ConnectEndpoint)=>!!get(b)?.parents.some(p=>sameEndpoint(p,a))
 const directChildren=(e:ConnectEndpoint)=>[...owners.values()].filter(o=>o.parents.length&&sameEndpoint(o.parents[o.parents.length-1],e)).map(o=>o.endpoint)
 return {get,contains,directChildren,owners:[...owners.values()],has:(e:ConnectEndpoint)=>!!get(e)}
}
type Graph=ReturnType<typeof createConnectionGraph>
export function ownerFingerprint(o:OwnerSnapshot|undefined){
 return o?JSON.stringify([endpointKey(o.endpoint),o.parents.map(endpointKey),o.members.map(p=>[p.id,p.itemId,p.originId,p.groupId,p.groupPath??null,p.sectionId??null])]):null
}
// Immediate child in the deepest common scope. Existing internal edges are not
// rewritten unless a membership transition creates a new crossing.
export function projected(graph:Graph,from:ConnectEndpoint,to:ConnectEndpoint):[ConnectEndpoint,ConnectEndpoint]{
 const a=graph.get(from),b=graph.get(to)
 if(!a||!b)return [from,to]
 const p=[...a.parents,from],q=[...b.parents,to]
 let i=0;while(i<Math.min(p.length,q.length)&&sameEndpoint(p[i],q[i]))i++
 if(i>=p.length||i>=q.length)return [from,to]
 return [p[i],q[i]]
}
// One graph transition handles group and section ownership, including the
// disappearance of an empty container. Stable direct successors are chosen
// without inferring relationship meaning; incompatible edges are archived.
export function membershipTransition(before:GraphInput,after:GraphInput,edges:Connection[]){
 const prior=createConnectionGraph(before),next=createConnectionGraph(after),storedBefore=createConnectionGraph(before,true),storedAfter=createConnectionGraph(after,true)
 const redirects:Connection[]=[],archives:Connection[]=[]
 const successor=(e:ConnectEndpoint):ConnectEndpoint|undefined=>{
  if(next.has(e)||storedAfter.has(e)&&!prior.has(e)||e.kind==='placement'&&storedAfter.has(e))return e
  if(e.kind==='placement')return undefined
  const children=storedBefore.directChildren(e).sort((a,b)=>endpointKey(a).localeCompare(endpointKey(b)))
  for(const child of children){const candidate=successor(child);if(candidate&&next.has(candidate))return candidate}
  if(e.kind==='group'&&storedAfter.has(e))return e
 }
 for(const edge of edges){
  const [from,to]=edgeEndpoints(edge)
  if(!storedBefore.has(from)||!storedBefore.has(to))continue
  const a=successor(from),b=successor(to)
  // Deleted placements remain recoverable in Trash; removed containers do not.
  if(!a||!b){if((!a&&from.kind!=='placement')||(!b&&to.kind!=='placement'))archives.push(edge);continue}
  const [oldA,oldB]=projected(storedBefore,from,to),[newA,newB]=projected(storedAfter,a,b)
  const f=(!sameEndpoint(oldA,newA)||!sameEndpoint(a,from))&&newA.kind!=='placement'?newA:a
  const t=(!sameEndpoint(oldB,newB)||!sameEndpoint(b,to))&&newB.kind!=='placement'?newB:b
  if(sameEndpoint(f,t)||storedAfter.contains(f,t)||storedAfter.contains(t,f)){archives.push(edge);continue}
  if(!sameEndpoint(f,from)||!sameEndpoint(t,to))redirects.push(withEndpoints(edge,f,t))
 }
 return {redirects,archives}
}
export const connectionPayload=(c:Connection)=>{const v={...defaultConnectionStyle,...c};return JSON.stringify([v.originId,v.explanation,v.label,v.direction,v.route,v.fromAnchor,v.toAnchor])}
export const orderedPairKey=(c:Connection)=>JSON.stringify(edgeEndpoints(c).map(endpointKey))

export const mergeFields=['explanation','label','direction','route','fromAnchor','toAnchor'] as const
export type ConnectionMergeDecision={survivorId:string;expected:Record<string,string>;sources?:Partial<Record<typeof mergeFields[number],string>>}
export const connectionFingerprint=(c:Connection)=>JSON.stringify([c.id,c.workspaceId,orderedPairKey(c),connectionPayload(c)])
export class ConnectionConflictError extends Error{
 constructor(readonly conflicts:Connection[][]){super('Review conflicting connection payloads and choose which original survives before changing membership')}
}
// Membership changes may merge formerly distinct ordered pairs. Never infer or
// synthesize intellectual metadata: explicit choices may copy reviewed fields
// from frozen originals only. By default a stationary edge wins, then the
// stable connection ID; other original records are archived unchanged.
export function planConnectionConsolidation(before:Connection[],after:Connection[],redirects:Connection[],decisions:ConnectionMergeDecision[]=[]){
 if(!Array.isArray(decisions)||decisions.some(d=>!d||typeof d.survivorId!=='string'||!d.expected||typeof d.expected!=='object'||Array.isArray(d.expected)))throw new Error('Invalid connection review choices')
 const old=new Map(before.map(c=>[c.id,c])),changed=new Map(redirects.map(c=>[c.id,c])),buckets=new Map<string,Connection[]>()
 for(const c of after){const next=changed.get(c.id)??c,k=orderedPairKey(next);buckets.set(k,[...(buckets.get(k)??[]),next])}
 const archives:Connection[]=[],conflicts:Connection[][]=[],used=new Set<ConnectionMergeDecision>(),archived=new Set<string>()
 for(const bucket of buckets.values()){
  if(bucket.length<2||!bucket.some(c=>changed.has(c.id)))continue
  const originals=bucket.map(c=>old.get(c.id)??c)
  const sorted=[...bucket].sort((a,b)=>Number(changed.has(a.id))-Number(changed.has(b.id))||a.id.localeCompare(b.id))
  let survivor=sorted[0]
  if(new Set(bucket.map(connectionPayload)).size>1){
   const choice=decisions.find(d=>bucket.some(c=>c.id===d.survivorId))
   if(!choice){if(decisions.length){conflicts.push(originals);continue}}else{
   if(Object.keys(choice.expected).length!==originals.length||originals.some(c=>choice.expected[c.id]!==connectionFingerprint(c)))throw new Error('Connection review changed; review the complete originals again')
   survivor=bucket.find(c=>c.id===choice.survivorId)!;used.add(choice)
   if(choice.sources!==undefined){
    if(!choice.sources||typeof choice.sources!=='object'||Array.isArray(choice.sources)||![Object.prototype,null].includes(Object.getPrototypeOf(choice.sources)))throw new Error('Invalid connection field choices')
    for(const [field,id] of Object.entries(choice.sources)){
     const source=originals.find(c=>c.id===id)
     const key=mergeFields.find(k=>k===field)
     if(!source||!key)throw new Error('Invalid connection field source')
     survivor={...survivor,[key]:({...defaultConnectionStyle,...source})[key]}
    }
    changed.set(survivor.id,survivor)
   }
   }
  }
  for(const c of originals)if(c.id!==survivor.id){archives.push(c);archived.add(c.id)}
 }
 if(conflicts.length)throw new ConnectionConflictError(conflicts)
 if(used.size!==decisions.length)throw new Error('Connection review changed; review again')
 return {redirects:[...changed.values()].filter(c=>!archived.has(c.id)),archives}
}
export function graphTopologyChanged(before:GraphInput,after:GraphInput){
 const key=(v:GraphInput)=>JSON.stringify([v.placements.filter(p=>!p.deleted).map(p=>[p.id,p.groupId,p.groupPath??null,p.sectionId??null]),(v.sections??[]).map(s=>[s.id,s.parentId])])
 return key(before)!==key(after)
}
