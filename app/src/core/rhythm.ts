import {effectiveRole,proseRoles,resolvePlacementStyle,type EffectiveTypography} from './typography'
import {pathOf} from './groups'
import {documentText,type Placement} from './types'
import {readStructured} from './structured'
import {estimatePortableHeight} from './portable'
import type {LayoutRect,LayoutChange,Axis} from './arrangement'
import type {RhythmRank,SpecialKind,SpacingProfile} from './typography'
export type RhythmBox=LayoutRect&{role:RhythmRank;subtype?:SpecialKind;context:string;locked:boolean;revisionId?:string}
export type RhythmEdge={axis:Axis;before:string;after:string}
const cross=(a:Axis):Axis=>a==='x'?'y':'x'
const dimension=(a:Axis)=>a==='x'?'width':'height'
const end=(b:LayoutRect,a:Axis)=>b[a]+b[dimension(a)]
const epsilon=.001
export const aligned=(a:LayoutRect,b:LayoutRect,axis:Axis)=>Math.min(end(a,cross(axis)),end(b,cross(axis)))-Math.max(a[cross(axis)],b[cross(axis)])>epsilon
const intersects=(a:LayoutRect,b:LayoutRect)=>aligned(a,b,'x')&&aligned(a,b,'y')
export function gap(profile:SpacingProfile,axis:Axis,before:RhythmBox,after:RhythmBox):number{
 return (after.subtype?profile.special[after.subtype]?.[axis]?.before:undefined)??(before.subtype?profile.special[before.subtype]?.[axis]?.after:undefined)??profile[axis==='y'?'vertical':'horizontal'][before.role][after.role]
}
function validate(boxes:readonly LayoutRect[]){
 const ids=new Set<string>()
 for(const b of boxes){if(ids.has(b.id)||![b.x,b.y,b.width,b.height].every(Number.isFinite)||b.width<=0||b.height<=0)throw Error('Invalid rhythm envelope');ids.add(b.id)}
}
export function findRhythmEdges(boxes:readonly RhythmBox[],profile:SpacingProfile,tolerance=1):RhythmEdge[]{
 validate(boxes);if(!Number.isFinite(tolerance)||tolerance<0)throw Error('Invalid rhythm tolerance')
 const edges:RhythmEdge[]=[]
 for(const axis of ['x','y'] as const){
  const next=new Map<string,RhythmBox>(),previous=new Map<string,RhythmBox>()
  for(const a of boxes){
   const peers=boxes.filter(b=>b.id!==a.id&&a.context===b.context&&aligned(a,b,axis))
   const following=peers.filter(b=>b[axis]>=end(a,axis)-epsilon).sort((b,c)=>b[axis]-c[axis]||b.id.localeCompare(c.id))[0]
   const preceding=peers.filter(b=>end(b,axis)<=a[axis]+epsilon).sort((b,c)=>end(c,axis)-end(b,axis)||b.id.localeCompare(c.id))[0]
   if(following)next.set(a.id,following)
   if(preceding)previous.set(a.id,preceding)
  }
  for(const a of [...boxes].sort((b,c)=>b[axis]-c[axis]||b.id.localeCompare(c.id))){
   const b=next.get(a.id)
   if(b&&previous.get(b.id)?.id===a.id&&Math.abs(b[axis]-end(a,axis)-gap(profile,axis,a,b))<=tolerance)edges.push({axis,before:a.id,after:b.id})
  }
 }
 return edges
}
// No persistent adjacency object: infer only existing mutually-nearest exact-gap runs.
// All proposals in a connected component are accepted or discarded together.
export function planRhythmReflow(before:readonly RhythmBox[],after:readonly RhythmBox[],changedIds:readonly string[],oldProfile:SpacingProfile,newProfile:SpacingProfile,obstacles:readonly (LayoutRect&{context:string})[]=[]):{changes:LayoutChange[];blocked:string[]}{
 validate(before);validate(after);validate(obstacles)
 const old=new Map(before.map(b=>[b.id,b])),current=new Map(after.map(b=>[b.id,b]))
 const changed=new Set(changedIds),edges=findRhythmEdges(before,oldProfile).filter(e=>current.has(e.before)&&current.has(e.after)&&current.get(e.before)!.context===current.get(e.after)!.context)
 const graph=new Map<string,Set<string>>()
 for(const e of edges){if(!graph.has(e.before))graph.set(e.before,new Set());if(!graph.has(e.after))graph.set(e.after,new Set());graph.get(e.before)!.add(e.after);graph.get(e.after)!.add(e.before)}
 const visited=new Set<string>(),components:string[][]=[]
 for(const id of [...graph.keys()].sort()){if(visited.has(id))continue;const part=[id];visited.add(id);for(let i=0;i<part.length;i++)for(const peer of graph.get(part[i])??[]){if(!visited.has(peer)){part.push(peer);visited.add(peer)}}if(part.some(p=>changed.has(p)))components.push(part)}
 const planned=new Map(after.map(b=>[b.id,{...b}]))
 const blocked=new Set<string>(),disabled=new Set<number>()
 const owner=new Map(components.flatMap((part,i)=>part.map(id=>[id,i] as const)))
 const reject=(i:number,id:string)=>{disabled.add(i);blocked.add(id);for(const p of components[i])planned.set(p,{...current.get(p)!})}
 for(const [i,part] of components.entries()){
  const members=new Set(part)
  for(const axis of ['x','y'] as const){
   const links=edges.filter(e=>e.axis===axis&&members.has(e.before)),incoming=new Set(links.map(e=>e.after)),next=new Map(links.map(e=>[e.before,e.after]))
   for(const head of links.map(e=>e.before).filter(id=>!incoming.has(id))){
    const run=[head];while(next.has(run.at(-1)!))run.push(next.get(run.at(-1)!)!)
    const first=run.findIndex(id=>changed.has(id))
    if(first<0)continue
    for(let j=Math.max(1,first);j<run.length;j++){const a=planned.get(run[j-1])!,b=planned.get(run[j])!;b[axis]=end(a,axis)+gap(newProfile,axis,a,b)}
   }
  }
  for(const id of part){const a=current.get(id)!,b=planned.get(id)!;if(a.locked&&(Math.abs(a.x-b.x)>epsilon||Math.abs(a.y-b.y)>epsilon)){reject(i,id);break}}
 }
 // A reverted component may be an obstacle for another. Iterate to a fixed point.
 let changedConflict=true
 while(changedConflict){changedConflict=false
  for(const [i,part] of components.entries()){if(disabled.has(i))continue
   let conflict:string|undefined
   for(const id of part){
    const b=planned.get(id)!,a=old.get(id)??current.get(id)!
    for(const peer of [...planned.values(),...obstacles]){
     if(peer.id===id||peer.context!==b.context)continue
     const prior=old.get(peer.id)??peer
     if(intersects(b,peer)&&!intersects(a,prior)){conflict=peer.id;break}
    }
    if(conflict)break
   }
   if(conflict){reject(i,conflict);changedConflict=true}
  }
 }
 const changes:LayoutChange[]=[]
 for(const b of after){const p=planned.get(b.id)!,i=owner.get(b.id)
  if(i===undefined||disabled.has(i)||Math.abs(p.x-b.x)<=epsilon&&Math.abs(p.y-b.y)<=epsilon)continue
  changes.push({id:b.id,expected:{x:b.x,y:b.y,width:b.width,revisionId:b.revisionId??''},geometry:{x:p.x,y:p.y,width:b.width}})
 }
 return {changes,blocked:[...blocked].sort()}
}

export function rhythmContext(p:Pick<Placement,'sectionId'|'groupId'|'groupPath'>):string{
 return JSON.stringify([p.sectionId??null,pathOf(p).at(-1)?.id??null])
}
export function rhythmBox(p:Placement,height:number,locked:boolean):RhythmBox|null{
 const role=effectiveRole(p)
 if(!role)return null
 const rank=proseRoles.includes(role as typeof proseRoles[number])?role as RhythmRank:'special'
 return {...p,height,locked,context:rhythmContext(p),role:rank,...(rank==='special'?{subtype:role as SpecialKind}:{})}
}

export function estimateRoleHeight(p:Placement,profile:EffectiveTypography):number{
 const style=resolvePlacementStyle(profile,p,'light')
 if(!style)return estimatePortableHeight(p)
 const role=effectiveRole(p),padding=p.widthMode==='auto'?18:24
 const special=role!=='heading'&&role!=='subheading'&&role!=='body'
 const inset=special&&profile.pastel?12:0
 const available=Math.max(12,p.width-34-(special?style.size+8+inset:0))
 const lineHeight=style.size*style.lineHeight
 const doc=readStructured(p.content)
 if(doc?.kind==='code'){
  const lines=doc.source.split('\\n').reduce((n,line)=>n+(doc.wrap?Math.max(1,Math.ceil(line.length*style.size*.6/available)):1),0)
  return Math.min(100000,Math.max(48,padding+inset+42+(doc.collapsed?0:Math.min(20,Math.max(3,lines+1))*lineHeight+16)))
 }
 const lines=documentText(p.content).split('\\n').reduce((n,line)=>n+Math.max(1,Math.ceil(Array.from(line).reduce((sum,ch)=>sum+Math.max(1,style.size*(/[^\\u0000-\\u00ff]/.test(ch)?1:/[MW@#]/.test(ch)?.88:/[il., ]/.test(ch)?.30:.56)+style.letterSpacing),0)/available)),0)
 return Math.max(p.widthMode==='auto'?36:48,padding+inset+lines*lineHeight)
}
export function roleGapRule<T extends LayoutRect>(profile:SpacingProfile,roles:readonly RhythmBox[],fallback=13){
 const lookup=new Map(roles.map(p=>[p.id,p]))
 return (axis:Axis,before:T,after:T)=>{
  const a=lookup.get(before.id),b=lookup.get(after.id)
  return profile.magnetic&&a&&b&&a.context===b.context?gap(profile,axis,a,b):fallback
 }
}
