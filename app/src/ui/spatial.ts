import {groupLocked} from '../core/groups'
import {planRootSectionTranslation,spatialInput} from '../core/spatialMutation'
import {nearestSequence,type SpacingPolicy} from '../core/spatialGrammar'
import type {Anchor,ConnectionStyle,Section} from '../core/types'
import type {SnapMode} from '../core/preferences'
import {toWorld,type Point,type Camera} from './camera'
export type Rect=Point&{width:number;height:number}
export type Direction='ArrowLeft'|'ArrowRight'|'ArrowUp'|'ArrowDown'
export const rectCenter=(r:Rect):Point=>({x:r.x+r.width/2,y:r.y+r.height/2})
export function bounds(rects:Rect[]):Rect{
 const x=Math.min(...rects.map(r=>r.x)),y=Math.min(...rects.map(r=>r.y))
 return {x,y,width:Math.max(...rects.map(r=>r.x+r.width))-x,height:Math.max(...rects.map(r=>r.y+r.height))-y}
}
export function nearestSpatial(items:(Rect&{id:string})[],origin:Point,direction:Direction,exclude:string[]):string|null{
 const excluded=new Set(exclude),horizontal=direction==='ArrowLeft'||direction==='ArrowRight',sign=direction==='ArrowLeft'||direction==='ArrowUp'?-1:1
 let best:string|null=null,score=Infinity
 for(const item of items){if(excluded.has(item.id))continue
  const c=rectCenter(item),dx=c.x-origin.x,dy=c.y-origin.y
  const forward=(horizontal?dx:dy)*sign,side=Math.abs(horizontal?dy:dx)
  if(exclude.length&&forward<=0)continue
  const cost=exclude.length?forward+side*2+Math.hypot(forward,side)*.1:Math.hypot(dx,dy)
  if(cost<score||cost===score&&item.id<(best??'')){best=item.id;score=cost}
 }return best
}
export type Guide={axis:'x'|'y';at:number}
export function snapMovement(moving:Rect,targets:Rect[],raw:Point,scale:number,mode:SnapMode,gridSpacing:number,policy:SpacingPolicy):{delta:Point;guides:Guide[]}{
 const delta={...raw},guides:Guide[]=[]
 if(gridSpacing>0){delta.x=Math.round((moving.x+raw.x)/gridSpacing)*gridSpacing-moving.x;delta.y=Math.round((moving.y+raw.y)/gridSpacing)*gridSpacing-moving.y}
 if(mode==='off'||gridSpacing>0)return {delta,guides}
 const threshold=({subtle:4,standard:9,strong:14})[mode]/Math.max(.05,scale)
 for(const axis of ['x','y'] as const){
  const other=axis==='x'?'y':'x',dimension=axis==='x'?'width':'height',cross=axis==='x'?'height':'width'
  const start=moving[axis]+raw[axis],crossStart=moving[other]+raw[other],span=moving[dimension]
  const anchors=[start,start+span/2,start+span]
  let best=threshold+1e-8,offset=0,at=0
  const candidate=(from:number,to:number)=>{const d=to-from;if(Math.abs(d)<best){best=Math.abs(d);offset=d;at=to}}
  const reach=1200/Math.max(.05,scale)
  const nearby=targets.filter(r=>r[other]<=crossStart+moving[cross]+reach&&r[other]+r[cross]>=crossStart-reach)
  for(const r of nearby)for(const from of anchors)for(const to of [r[axis],r[axis]+r[dimension]/2,r[axis]+r[dimension]])candidate(from,to)
  // Equal spacing between opposing neighbors, within the same row/column.
  let before=-Infinity,after=Infinity
  for(const r of nearby){if(r[other]>crossStart+moving[cross]+threshold*3||r[other]+r[cross]<crossStart-threshold*3)continue;const end=r[axis]+r[dimension];if(end<=start+threshold)before=Math.max(before,end);if(r[axis]>=start+span-threshold)after=Math.min(after,r[axis])}
  if(Number.isFinite(before)&&Number.isFinite(after)&&after-before>=span)candidate(start,(before+after-span)/2)
  // Only when ordinary alignment found nothing does the strict policy pull an
  // otherwise invalid neighbouring gap onto the configured sequence.
  if(policy.enabled&&best>threshold){
   const valid=(gap:number)=>gap>0&&gap>=policy.minGap&&gap<=policy.maxGap&&Math.abs(nearestSequence(gap,policy)-gap)<=.001
   if(Number.isFinite(before)&&start>=before&&start-before<=policy.maxGap&&!valid(start-before))candidate(start,before+nearestSequence(start-before,policy))
   if(Number.isFinite(after)&&after>=start+span&&after-start-span<=policy.maxGap&&!valid(after-start-span))candidate(start+span,after-nearestSequence(after-start-span,policy))
  }
  if(best<=threshold){delta[axis]+=offset;guides.push({axis,at})}
 }
 return {delta,guides}
}
export function connectionPath(a:Point,b:Point,route:ConnectionStyle['route']='curved'){
 if(route==='straight')return `M ${a.x} ${a.y} L ${b.x} ${b.y}`
 if(route==='orthogonal'){const x=(a.x+b.x)/2;return `M ${a.x} ${a.y} H ${x} V ${b.y} H ${b.x}`}
 const dx=b.x-a.x,dy=b.y-a.y
 if(Math.abs(dx)>=Math.abs(dy)){const mid=a.x+dx/2;return 'M '+a.x+' '+a.y+' C '+mid+' '+a.y+' '+mid+' '+b.y+' '+b.x+' '+b.y}
 const mid=a.y+dy/2;return 'M '+a.x+' '+a.y+' C '+a.x+' '+mid+' '+b.x+' '+mid+' '+b.x+' '+b.y
}

export function anchorPoint(r:Rect,toward:Point,anchor:Anchor='auto'):Point{
 const c=rectCenter(r),dx=toward.x-c.x,dy=toward.y-c.y
 if(anchor==='top')return {x:c.x,y:r.y}
 if(anchor==='bottom')return {x:c.x,y:r.y+r.height}
 if(anchor==='left')return {x:r.x,y:c.y}
 if(anchor==='right')return {x:r.x+r.width,y:c.y}
 const t=1/Math.max(Math.abs(dx)/(r.width/2),Math.abs(dy)/(r.height/2),.00001)
 return {x:c.x+dx*t,y:c.y+dy*t}
}
export function sectionProjection(sections:Section[],id:string|null|undefined):Section|undefined{
 const byId=new Map(sections.map(s=>[s.id,s])),seen=new Set<string>();let collapsed:Section|undefined
 while(id&&!seen.has(id)){seen.add(id);const s=byId.get(id);if(!s)break;if(s.collapsed)collapsed=s;id=s.parentId}
 return collapsed
}
export function sectionTarget(sections:Section[],p:Point):Section|undefined{
 const byId=new Map(sections.map(s=>[s.id,s]))
 const depth=(s:Section)=>{let n=0,id=s.parentId;const seen=new Set([s.id]);while(id&&!seen.has(id)){seen.add(id);n++;id=byId.get(id)?.parentId??null}return n}
 return sections.filter(s=>!sectionProjection(sections,s.id)&&!sectionLocked(sections,s.id)&&p.x>s.x&&p.x<s.x+s.width&&p.y>s.y+32&&p.y<s.y+s.height).sort((a,b)=>depth(b)-depth(a)||a.width*a.height-b.width*b.height||a.id.localeCompare(b.id))[0]
}

export function sectionDropTarget(sections:Section[],screen:Point,viewport:{left:number;top:number},camera:Camera):Section|undefined{
 return sectionTarget(sections,toWorld(screen,viewport,camera))
}

export function sectionLocked(sections:Section[],id:string|null|undefined):boolean{
 const byId=new Map(sections.map(s=>[s.id,s])),seen=new Set<string>()
 while(id){if(seen.has(id))return true;seen.add(id);const s=byId.get(id);if(!s)return true;if(s.locked)return true;id=s.parentId}
 return false
}
export function sectionDrag(view:import('../core/types').WorkspaceView,id:string,screenDelta:Point,scale:number,mode:'move'|'resize',policy?:SpacingPolicy,heights?:Record<string,number>){
 const all=view.sections??[],root=all.find(s=>s.id===id)
 if(!root||!Number.isFinite(scale)||scale<=0||![screenDelta.x,screenDelta.y].every(Number.isFinite))throw new Error('Invalid section gesture')
 const descendants=new Set([id])
 let changed=true;while(changed){changed=false;for(const s of all)if(s.parentId&&descendants.has(s.parentId)&&!descendants.has(s.id)){descendants.add(s.id);changed=true}}
 const items=view.placements.filter(p=>p.sectionId&&descendants.has(p.sectionId))
 const groups=new Set(items.map(p=>p.groupId).filter(Boolean))
 if(sectionLocked(all,id)||all.some(s=>descendants.has(s.id)&&s.locked)||view.placements.some(p=>(items.includes(p)||p.groupId&&groups.has(p.groupId))&&(p.locked||groupLocked(p)||sectionLocked(all,p.sectionId))))throw new Error('Unlock protected section material before arranging')
 let dx=screenDelta.x/scale,dy=screenDelta.y/scale
 if(mode==='move'&&policy?.enabled&&!root.parentId&&(dx||dy)){const planned=planRootSectionTranslation(spatialInput(view,heights),id,{x:dx,y:dy},policy);dx=planned.x;dy=planned.y}
 const patch:import('../core/types').SectionPatch=mode==='move'?{x:root.x+dx,y:root.y+dy}:{width:Math.max(80,Math.min(100000,root.width+dx)),height:Math.max(60,Math.min(100000,root.height+dy))}
 const sections=new Map<string,Partial<Section>>(),placements=new Map<string,Partial<import('../core/types').Geometry>>()
 if(mode==='move'){
  for(const s of all)if(descendants.has(s.id))sections.set(s.id,{x:s.x+dx,y:s.y+dy})
  for(const p of items)placements.set(p.id,{x:p.x+dx,y:p.y+dy})
 }else sections.set(id,patch)
 return {patch,sections,placements}
}
