import {nearestFreeOrigin} from './arrangement'
import {createConnectionGraph,remapConnection} from './connectionGraph'
import {membership,pathOf} from './groups'
import {estimatePortableHeight} from './portable'
import type {Connection,Placement,Section,WorkspaceView} from './types'

export type DuplicateTarget={kind:'placement'|'section';id:string}
export type DuplicateResult={placements:Placement[];sectionIds:string[]}
export type DuplicatePlan={placements:Placement[];sections:Section[];connections:Connection[];rootPlacementIds:string[];rootSectionIds:string[];copyHeights:Record<string,number>}

// Frozen graph in, fresh geometry and typed identities out. Item/revision
// identities are assigned by the committing library transaction, not here.
export function planDuplicate(view:WorkspaceView,targets:readonly DuplicateTarget[],exact:boolean,heights:Record<string,number>,newId:()=>string):DuplicatePlan{
 if(!targets.length||targets.some(t=>!t||!['placement','section'].includes(t.kind)||typeof t.id!=='string'||t.kind!==targets[0].kind))throw new Error('Select one kind of duplicate target')
 if(Object.values(heights).some(h=>!Number.isFinite(h)||h<=0||h>100000))throw new Error('Invalid duplicate measurement')
 const live=view.placements.filter(p=>!p.deleted),sections=view.sections??[],graph=createConnectionGraph({placements:live,sections})
 const wanted=targets.map(t=>{const owner=graph.get(t);if(!owner)throw new Error('Duplicate target is not live');return owner})
 const selected=new Set<string>(),sectionIds=new Set<string>(),roots=new Set<string>()
 if(targets[0].kind==='section'){
  for(const owner of wanted)if(!wanted.some(other=>graph.contains(other.endpoint,owner.endpoint)))roots.add(owner.endpoint.id)
  for(const s of sections)if(roots.has(s.id)||graph.get({kind:'section',id:s.id})!.parents.some(p=>p.kind==='section'&&roots.has(p.id)))sectionIds.add(s.id)
  for(const p of live)if(p.sectionId&&sectionIds.has(p.sectionId))selected.add(p.id)
 }else{
  for(const owner of wanted){
   const root=!exact&&owner.parents.find(p=>p.kind==='group')
   for(const p of root?graph.get(root)!.members:owner.members)selected.add(p.id)
  }
 }
 const sources=live.filter(p=>selected.has(p.id)),sourceSections=sections.filter(s=>sectionIds.has(s.id))
 const groups=new Map<string,string>(),section=new Map<string,string>(),placement=new Map<string,string>()
 const used=new Set([...view.placements.map(p=>p.id),...sections.map(s=>s.id),...view.connections.map(c=>c.id),...graph.owners.map(o=>o.endpoint.id)])
 const fresh=()=>{const id=newId();if(!id||used.has(id))throw new Error('Duplicate identity collision');used.add(id);return id}
 for(const s of sourceSections)section.set(s.id,fresh())
 for(const p of sources)placement.set(p.id,fresh())
 for(const owner of graph.owners)if(owner.endpoint.kind==='group'&&owner.members.length&&owner.members.every(p=>selected.has(p.id)))groups.set(owner.endpoint.id,fresh())
 const survivingSections=new Set<string>()
 for(const t of [...sources.map(p=>({kind:'placement' as const,id:p.id})),...sourceSections.map(s=>({kind:'section' as const,id:s.id}))]){
  for(const a of graph.get(t)!.parents)if(a.kind==='section'&&!sectionIds.has(a.id)){
   const parent=sections.find(s=>s.id===a.id)!
   if(parent.locked)throw new Error('Unlock the enclosing section before duplicating')
   survivingSections.add(a.id)
  }
 }
 for(const p of sources)if(pathOf(p).some(g=>!groups.has(g.id)&&g.locked))throw new Error('Unlock the enclosing group before duplicating')
 const rect=(p:Placement)=>({...p,height:heights[p.id]??estimatePortableHeight(p)})
 const geometry=[...sources.map(rect),...sourceSections],occupied=[...live.map(rect),...sections.filter(s=>!survivingSections.has(s.id))]
 if(!geometry.length||[...geometry,...occupied].some(r=>![r.x,r.y,r.width,r.height].every(Number.isFinite)||r.width<=0||r.height<=0))throw new Error('Invalid duplicate geometry')
 const x=Math.min(...geometry.map(r=>r.x)),y=Math.min(...geometry.map(r=>r.y)),right=Math.max(...geometry.map(r=>r.x+r.width)),bottom=Math.max(...geometry.map(r=>r.y+r.height))
 const preferred={x:right+13,y},size={width:right-x,height:bottom-y}
 const origin=nearestFreeOrigin(preferred,size,occupied,13)
 // Never translate a duplicate to the left of the source envelope.
 const destination=origin.x>=preferred.x?origin:{x:Math.max(preferred.x,...occupied.map(r=>r.x+r.width+13)),y}
 const dx=destination.x-x,dy=destination.y-y
 const copies=sources.map(p=>({...p,id:placement.get(p.id)!,x:p.x+dx,y:p.y+dy,sectionId:p.sectionId?section.get(p.sectionId)??p.sectionId:null,...membership(pathOf(p).map(g=>groups.has(g.id)?{id:groups.get(g.id)!,locked:false}:g)),locked:false,originId:null,originWorkspaceId:null}))
 const copyHeights=Object.fromEntries(sources.map(p=>[placement.get(p.id)!,rect(p).height]))
 return {placements:copies,sections:sourceSections.slice().sort((a,b)=>graph.get({kind:'section',id:a.id})!.parents.length-graph.get({kind:'section',id:b.id})!.parents.length).map(s=>({...s,id:section.get(s.id)!,parentId:s.parentId?section.get(s.parentId)??s.parentId:null,x:s.x+dx,y:s.y+dy,locked:false})),connections:view.connections.flatMap(c=>{const mapped=remapConnection(c,{placement,group:groups,section});return mapped?[{...mapped,id:fresh(),originId:null}]:[]}),rootPlacementIds:targets[0].kind==='placement'?copies.map(p=>p.id):[],rootSectionIds:[...roots].map(id=>section.get(id)!),copyHeights}
}
