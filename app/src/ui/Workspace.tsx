import {frame,groupLocked,pathOf,selectionUnit} from '../core/groups'
import {measureGaps,sharedColumn,resizeColumn,dropMode,planDrop,arrangementAxis,type LayoutRect,type LayoutChange,type DropMode} from '../core/arrangement'
import {readStructured} from '../core/structured'
import {ScanIcon,LocateFixedIcon,ImagePlusIcon,Link2Icon,SquareDashedIcon,TypeIcon,ZoomInIcon,ZoomOutIcon,ArrowUpRightIcon} from 'lucide-react'
import {ThreadDetailsControl} from './t3/ThreadDetailsControl'
import {useEffect,useRef,useState,type PointerEvent,type KeyboardEvent,type ReactNode} from 'react'
import {useEditorState,type Editor} from '@tiptap/react'
import type {Camera,Point} from './camera'
import {toWorld,scrubZoom,zoomAt,fitCamera,recenterCamera,canvasFitViewport} from './camera'
import type {UISettings} from '../core/preferences'
import {textDocument,type Document,type Geometry,type Placement,type Reference,type WorkspaceView,type Section,type Workspace as W} from '../core/types'
import type {Command} from '../core/commands'
import {TextBox} from './TextBox'
import {Icon} from './Icon'
import {bounds,rectCenter,nearestSpatial,snapMovement,connectionPath,anchorPoint,sectionProjection,sectionDropTarget,sectionDrag,sectionLocked,type Direction,type Rect,type Guide} from './spatial'
type Props={renderDetails?:(tools:ReactNode)=>ReactNode;editTarget:string|null;onDiscard:(id:string)=>void;ui:UISettings;view:WorkspaceView;workspaces:W[];camera:Camera;onCamera:(c:Camera)=>void;onAdd:(g:Geometry,doc:Document,auto?:boolean)=>Placement|undefined;onEdit:(id:string,content:Document,measuredWidth?:number)=>void;onTransform:(ids:string[],anchor:Point,delta:Point,scale:number,sectionId?:string|null,heights?:Record<string,number>)=>void;onSection:(c:Command)=>void;onSectionActions:(id:string)=>void;onConnect:(fromId:string,toId:string)=>void;onPreview:(r:Reference)=>void;onMention:(insert:(w:W|null)=>void)=>void;onSelect:(ids:string[])=>void;selected:string[];onPull:(g:Geometry)=>void;onPush:()=>void;onActions:()=>void;onCapture:(g:Geometry)=>void;onDropMaterial:(data:DataTransfer,g:Geometry)=>void;onRefresh:()=>void}
type Gesture={kind:'zoom'|'pan'|'move'|'resize'|'marquee'|'connect';start:Point;camera:Camera;box?:Placement;ids:string[];rect?:Rect;members?:Placement[];targets?:Rect[];extend?:boolean}
export function Workspace(props:Props){
 const {view,workspaces,camera,onCamera,onAdd,onEdit,onTransform,onConnect,onPreview,onMention,selected,onSelect}=props
 const canvas=useRef<HTMLDivElement>(null),gesture=useRef<Gesture|null>(null)
 const heights=useRef(new Map<string,{width:number;height:number;key:string}>()),[boundsEpoch,setBoundsEpoch]=useState(0),[marquee,setMarquee]=useState<{x:number;y:number;width:number;height:number}|null>(null)
 const layoutKey=(p:Placement)=>JSON.stringify([p.revisionId,p.contentScale,p.textSize,p.crop,p.mediaHash,p.kind,props.ui.canvasFontSize,props.ui.codeFontSize,props.ui.justify])
 const measured=(p:Placement)=>{const m=heights.current.get(p.id);return m&&m.key===layoutKey(p)&&Math.abs(m.width-p.width)<.75?m:undefined}
 const height=(p:Placement)=>measured(p)?.height??(p.kind==='image'?Math.max(200,p.width*2):Math.max(80,JSON.stringify(p.content).length*2))
 const measureNode=(node:HTMLElement,scale:number)=>{const id=node.dataset.boxId,key=node.dataset.layoutKey;if(!id||!key)return false;const r=node.getBoundingClientRect(),width=r.width/scale,h=r.height/scale;if(!Number.isFinite(width)||!Number.isFinite(h)||width<=0||h<=0)return false;const old=heights.current.get(id);if(old&&old.key===key&&Math.abs(old.width-width)<.01&&Math.abs(old.height-h)<.01)return false;heights.current.set(id,{width,height:h,key});return true}
 const measureMounted=(scale:number)=>{for(const node of canvas.current?.querySelectorAll<HTMLElement>('[data-box-id]')??[])measureNode(node,scale)}
 const fitTimer=useRef<ReturnType<typeof setTimeout>|null>(null)
 const cancelFit=()=>{if(fitTimer.current!==null){clearTimeout(fitTimer.current);fitTimer.current=null}}
 useEffect(()=>cancelFit,[])

 const [active,setActive]=useState<string|null>(null),[preview,setPreview]=useState<Map<string,Partial<Geometry>>|null>(null),[size,setSize]=useState({w:1200,h:800}),[editor,setEditor]=useState<Editor|null>(null)
 const [guides,setGuides]=useState<Guide[]>([]),[wire,setWire]=useState<{from:Point;to:Point;target?:string}|null>(null),[armed,setArmed]=useState<string|null>(null),[textMode,setTextMode]=useState(false),[space,setSpace]=useState(false),[zoomMode,setZoomMode]=useState(false)
 const latest=useRef(props);latest.current=props
 const activeRef=useRef<string|null>(null)
 useEffect(()=>{if(activeRef.current&&activeRef.current!==active)latest.current.onDiscard(activeRef.current);activeRef.current=active},[active])
 useEffect(()=>{
  const discard=()=>{if(activeRef.current)latest.current.onDiscard(activeRef.current)}
  window.addEventListener('beforeunload',discard)
  return()=>{window.removeEventListener('beforeunload',discard);discard()}
 },[])
 useEffect(()=>{const id=props.editTarget;if(id&&view.placements.some(p=>p.id===id&&!protectedItem(p))){setActive(id);canvas.current?.focus({preventScroll:true})}},[props.editTarget])
 const cameraRef=useRef(camera);cameraRef.current=camera
 useEffect(()=>{const el=canvas.current!;let previous:{w:number;h:number}|null=null;const observer=new ResizeObserver(entries=>{const r=entries[0].contentRect,next={w:r.width,h:r.height};if(next.w<=0||next.h<=0)return;if(previous&&(previous.w!==next.w||previous.h!==next.h)){const c=recenterCamera(cameraRef.current,previous,next);cameraRef.current=c;latest.current.onCamera(c)}previous=next;setSize(next)});observer.observe(el);return ()=>observer.disconnect()},[])
 useEffect(()=>{
   const el=canvas.current!
   const wheel=(e:WheelEvent)=>{
    if((e.target as HTMLElement).closest('.text-editor,.structured-element input,.structured-element textarea,.table-scroll,.code-frame pre')&&!e.metaKey&&!e.ctrlKey)return
    e.preventDefault();const current=cameraRef.current
    if(e.metaKey||e.ctrlKey){const b=el.getBoundingClientRect();latest.current.onCamera(zoomAt(current,{x:e.clientX-b.left,y:e.clientY-b.top},current.scale*Math.exp(-e.deltaY*.003)))}
    else latest.current.onCamera({...current,x:current.x-e.deltaX,y:current.y-e.deltaY})
   }
   el.addEventListener('wheel',wheel,{passive:false});return ()=>el.removeEventListener('wheel',wheel)
 },[])
 useEffect(()=>{
  const el=canvas.current!;let frame=0
  const update=(nodes:HTMLElement[])=>{let changed=false;for(const node of nodes)changed=measureNode(node,cameraRef.current.scale)||changed;if(changed){cancelAnimationFrame(frame);frame=requestAnimationFrame(()=>setBoundsEpoch(v=>v+1))}}
  const observer=new ResizeObserver(entries=>update(entries.map(e=>e.target as HTMLElement)))
  const scan=()=>{observer.disconnect();const nodes=[...el.querySelectorAll<HTMLElement>('[data-box-id]')];nodes.forEach(n=>observer.observe(n));update(nodes)}
  const world=el.querySelector('.world')!
  scan();const mo=new MutationObserver(records=>{if(records.some(r=>r.type==='childList'&&r.target===world))scan();else update(records.filter(r=>r.type==='attributes').map(r=>r.target as HTMLElement))});mo.observe(world,{childList:true,subtree:true,attributes:true,attributeFilter:['data-layout-key']});return()=>{mo.disconnect();observer.disconnect();cancelAnimationFrame(frame)}
 },[])
 useEffect(()=>{
  if(!active)return
  if(!selected.includes(active)||!view.placements.some(p=>p.id===active)){setActive(null);return}
  const leave=(e:Event)=>{
   const target=e.target as HTMLElement
   if(target.closest('.format-toolbar,[role=dialog]')||target.closest<HTMLElement>('[data-box-id]')?.dataset.boxId===active)return
   setActive(null)
  }
  document.addEventListener('pointerdown',leave,true)
  return()=>document.removeEventListener('pointerdown',leave,true)
 },[view.placements,active,selected])
 const sections=view.sections??[],hidden=(p:Placement)=>sectionProjection(sections,p.sectionId),visibleSections=sections.filter(s=>!sectionProjection(sections,s.parentId))
 const sectionGesture=useRef<{id:string;start:Point;scale:number;mode:'move'|'resize';view:WorkspaceView}|null>(null)
 const [sectionPreview,setSectionPreview]=useState<Map<string,Partial<Section>>|null>(null)
 const startSection=(e:PointerEvent,s:Section,mode:'move'|'resize')=>{
  if(e.button!==0)return
  e.stopPropagation();e.preventDefault()
  try{sectionDrag(view,s.id,{x:0,y:0},camera.scale,mode)}catch{props.onSection({type:'updateSection',id:s.id,patch:{x:s.x}});return}
  setActive(null);onSelect([]);canvas.current?.focus({preventScroll:true})
  sectionGesture.current={id:s.id,start:{x:e.clientX,y:e.clientY},scale:camera.scale,mode,view}
  canvas.current?.setPointerCapture(e.pointerId)
 }
 const moveSection=(e:PointerEvent,finish=false,cancel=false)=>{
  const g=sectionGesture.current;if(!g)return false
  const delta={x:e.clientX-g.start.x,y:e.clientY-g.start.y}
  if(finish){sectionGesture.current=null;if(canvas.current?.hasPointerCapture(e.pointerId))canvas.current.releasePointerCapture(e.pointerId);setSectionPreview(null);setPreview(null)}
  if(cancel)return true
  const plan=sectionDrag(g.view,g.id,delta,g.scale,g.mode)
  if(finish){if(Math.hypot(delta.x,delta.y)>3)props.onSection({type:'updateSection',id:g.id,patch:plan.patch})}
  else{setSectionPreview(plan.sections);setPreview(plan.placements)}
  return true
 }
 const [membership,setMembership]=useState<string|null>(null)
 const rect=(p:Placement):Rect&{id:string}=>({...p,height:height(p)})
 const [inside,setInside]=useState<string|null>(null)
 const [hover,setHover]=useState<string|null>(null)
 const [optionHeld,setOptionHeld]=useState(false),[layoutCue,setLayoutCue]=useState<{text:string;target?:LayoutRect;mode?:DropMode;axis?:'x'|'y';blocked?:boolean}|null>(null)
 const protectedItem=(p:Placement)=>p.locked||groupLocked(p)||sectionLocked(sections,p.sectionId)
 const unit=(p:Placement)=>selectionUnit(view.placements,p,inside)
 const contextIds=(p:Placement)=>selected.includes(p.id)?selected:unit(p)
 const measuredHeights=()=>Object.fromEntries(view.placements.flatMap(p=>measured(p)?[[p.id,measured(p)!.height]]:[]))
 const start=(e:PointerEvent,kind:Gesture['kind'],box?:Placement)=>{
   if(e.button!==0&&e.button!==1)return
   e.preventDefault();cancelFit();measureMounted(camera.scale);canvas.current?.focus({preventScroll:true})
   const direct=kind==='move'&&(e.metaKey||e.ctrlKey)
   if(box&&(direct||!pathOf(box).some(g=>g.id===inside)))setInside(direct?pathOf(box).at(-1)?.id??null:null)
   if(kind==='marquee')setInside(null)
   const ids=box?(direct?[box.id]:contextIds(box)):selected
   const members=box&&(kind==='move'||kind==='resize')?view.placements.filter(p=>ids.includes(p.id)):undefined
   if(kind==='marquee'||kind==='pan')setActive(null)
   else if(box){setActive(null);onSelect(kind==='connect'?[box.id]:ids)}
   if(members?.some(protectedItem)){onTransform(ids,{x:0,y:0},{x:0,y:0},1);return}
   const r=members?.length?bounds(members.map(rect)):undefined
   gesture.current={kind,start:{x:e.clientX,y:e.clientY},camera,box,ids,members,rect:r,targets:members?[...view.placements.filter(p=>!hidden(p)&&!members.some(m=>m.id===p.id)).map(rect),...visibleSections.filter(s=>!s.collapsed)]:undefined,extend:e.shiftKey}
   if(kind==='move'&&e.currentTarget.tagName==='ARTICLE')e.currentTarget.setPointerCapture(e.pointerId)
   else canvas.current?.setPointerCapture(e.pointerId)
 }
 const transform=(g:Gesture,e:PointerEvent)=>{
   const raw={x:(e.clientX-g.start.x)/g.camera.scale,y:(e.clientY-g.start.y)/g.camera.scale},r=g.rect!
   if(g.kind==='resize'){
     const min=Math.max(...g.members!.map(p=>80/p.width)),max=Math.min(...g.members!.map(p=>100000/p.width))
     return {delta:{x:0,y:0},scale:Math.min(max,Math.max(min,1+(g.members!.length>1?(raw.x*r.width+raw.y*r.height)/(r.width*r.width+r.height*r.height):raw.x/r.width))),guides:[] as Guide[]}
   }
   return {...snapMovement(r,g.targets!,raw,g.camera.scale,props.ui.snapMode,props.ui.gridSnap?props.ui.gridSpacing:0,e.altKey&&props.ui.optionSpacingBypass,props.ui.fibonacciSpacing),scale:1}
 }
 // Shared-column resize and reorder use the same checked plan for preview and commit.
 const layoutChanges=(next:Map<string,Partial<Geometry>>):LayoutChange[]=>view.placements.flatMap(p=>{
   const g=next.get(p.id);if(!g)return []
   const geometry={x:g.x??p.x,y:g.y??p.y,width:g.width??p.width}
   return geometry.x===p.x&&geometry.y===p.y&&geometry.width===p.width?[]:[{id:p.id,expected:{x:p.x,y:p.y,width:p.width,revisionId:p.revisionId},geometry}]
 })
 const previewHeight=(p:Placement,width:number)=>{
   const node=Array.from(canvas.current?.querySelectorAll<HTMLElement>('[data-box-id]')??[]).find(n=>n.dataset.boxId===p.id)
   if(!node||!node.parentElement)return Math.max(36,height(p)*p.width/width)
   const clone=node.cloneNode(true) as HTMLElement
   clone.removeAttribute('data-box-id');clone.removeAttribute('data-layout-key');clone.style.width=width+'px';clone.style.visibility='hidden';clone.style.pointerEvents='none'
   node.parentElement.appendChild(clone)
   const h=clone.getBoundingClientRect().height/camera.scale;clone.remove()
   return h>0?h:height(p)
 }
 const layoutGesture=(g:Gesture,e:PointerEvent):{positions:Map<string,Partial<Geometry>>;heights?:Record<string,number>;cue:{text:string;target?:LayoutRect;mode?:DropMode;axis?:'x'|'y';blocked?:boolean}}|null=>{
   if(!g.box||!g.members||!g.rect)return null
   if(g.kind==='resize'&&g.members.length===1&&(e.metaKey||e.ctrlKey)&&g.box.kind==='text'&&!readStructured(g.box.content)){
    const box=g.box,peers=view.placements.filter(p=>!hidden(p)&&p.kind==='text'&&!readStructured(p.content)&&p.sectionId===box.sectionId&&p.groupId===box.groupId).map(p=>({...rect(p),locked:protectedItem(p)}))
    const column=sharedColumn(peers,box.id)
    if(column.length<2)return null
    const width=Math.max(80,Math.min(100000,box.width+(e.clientX-g.start.x)/g.camera.scale))
    const heights=Object.fromEntries(column.map(p=>[p.id,previewHeight(view.placements.find(q=>q.id===p.id)!,width)]))
    try{
     const plan=resizeColumn(column,width,heights)
     const positions=new Map(plan.map(p=>[p.id,{x:p.x,y:p.y,width:p.width}]))
     const outsiders=view.placements.filter(p=>!positions.has(p.id)&&!hidden(p)).map(rect)
     const overlaps=(a:Rect,b:Rect)=>a.x<b.x+b.width&&a.x+a.width>b.x&&a.y<b.y+b.height&&a.y+a.height>b.y
     if(plan.some(p=>outsiders.some(q=>overlaps(p,q)&&!overlaps(column.find(c=>c.id===p.id)!,q))))return {positions:new Map(),cue:{text:'Shared width blocked by neighbouring material',blocked:true}}
     return {positions,heights,cue:{text:'Shared width · '+column.length+' text boxes'}}
    }catch(error){return {positions:new Map(),cue:{text:String(error),blocked:true}}}
   }
   if(g.kind!=='move'||g.members.length!==unit(g.box).length)return null
   const targetSection=sectionDropTarget(sections,{x:e.clientX,y:e.clientY},canvas.current!.getBoundingClientRect(),g.camera)
   const sourceSection=g.box.sectionId??null
   // Section membership changes take precedence over reordering.
   if((targetSection?.id??null)!==sourceSection||(!sourceSection&&!inside))return null
   const point=toWorld({x:e.clientX,y:e.clientY},canvas.current!.getBoundingClientRect(),g.camera)
   const peers=view.placements.filter(p=>!hidden(p)&&p.sectionId===sourceSection&&(!inside||pathOf(p).some(q=>q.id===inside)))
   const buckets=new Map<string,Placement[]>()
   for(const p of peers){const ids=unit(p).filter(id=>peers.some(q=>q.id===id)),key=ids[0]??p.id;if(!buckets.has(key))buckets.set(key,peers.filter(q=>ids.includes(q.id)))}
   const units=[...buckets].map(([id,ps])=>({id,...bounds(ps.map(rect)),locked:ps.some(protectedItem)}))
   const moving=units.find(p=>buckets.get(p.id)!.some(q=>g.ids.includes(q.id)))
   if(!moving)return null
   const target=units.filter(p=>p.id!==moving.id&&point.x>=p.x&&point.x<=p.x+p.width&&point.y>=p.y&&point.y<=p.y+p.height).sort((a,b)=>a.width*a.height-b.width*b.height||a.id.localeCompare(b.id))[0]
   if(!target)return null
   const axis=arrangementAxis(units),direction=axis==='grid'?'x':axis,mode=dropMode(target,point,direction)
   if(!mode)return null
   try{
    const plan=planDrop(units,moving.id,target.id,mode),positions=new Map<string,Partial<Geometry>>()
    for(const p of plan){const old=units.find(q=>q.id===p.id)!;for(const q of buckets.get(p.id)!)positions.set(q.id,{x:q.x+p.x-old.x,y:q.y+p.y-old.y,width:q.width})}
    return {positions,cue:{text:mode==='swap'?'Swap targets':'Insert '+mode,target,mode,axis:direction}}
   }catch(error){return {positions:new Map(),cue:{text:String(error),target,mode,axis:direction,blocked:true}}}
 }
 const connectionPreview=(source:Placement,e:PointerEvent)=>{
   const point=toWorld({x:e.clientX,y:e.clientY},canvas.current!.getBoundingClientRect(),camera)
   const hit=document.elementFromPoint(e.clientX,e.clientY)?.closest<HTMLElement>('[data-box-id]')?.dataset.boxId
   const origin=rect(source)
   let distance=18/camera.scale,target:Placement|undefined
   for(const p of visible){
     if(p.id===source.id)continue
     if(p.id===hit){target=p;break}
     const r=rect(p),d=Math.hypot(Math.max(r.x-point.x,0,point.x-r.x-r.width),Math.max(r.y-point.y,0,point.y-r.y-r.height))
     if(d<distance){target=p;distance=d}
   }
   const dest=target&&rect(target)
   return {target:target?.id,from:anchorPoint(origin,dest?rectCenter(dest):point),to:dest?anchorPoint(dest,rectCenter(origin)):point}
 }
 const move=(e:PointerEvent)=>{
   if(moveSection(e))return
   const g=gesture.current;if(!g)return
   const dx=e.clientX-g.start.x,dy=e.clientY-g.start.y
   if(g.kind==='zoom'){
     const b=canvas.current!.getBoundingClientRect()
     onCamera(scrubZoom(g.camera,{x:g.start.x-b.left,y:g.start.y-b.top},dx))
   }else if(g.kind==='marquee'){const b=canvas.current!.getBoundingClientRect();setMarquee({x:Math.min(g.start.x,e.clientX)-b.left,y:Math.min(g.start.y,e.clientY)-b.top,width:Math.abs(dx),height:Math.abs(dy)})}
   else if(g.kind==='pan')onCamera({...g.camera,x:g.camera.x+dx,y:g.camera.y+dy})
   else if(g.kind==='connect'&&g.box)setWire(connectionPreview(g.box,e))
   else if(g.members&&g.rect&&Math.hypot(dx,dy)>3){
    const layout=layoutGesture(g,e)
    if(layout){setPreview(layout.positions);setLayoutCue(layout.cue);setGuides([]);setMembership(null);return}
    setLayoutCue(null)
    const t=transform(g,e),r=g.rect;setGuides(t.guides);if(g.kind==='move')setMembership(sectionDropTarget(sections,{x:e.clientX,y:e.clientY},canvas.current!.getBoundingClientRect(),g.camera)?.id??null);setPreview(new Map(g.members.map(p=>[p.id,{x:r.x+(p.x-r.x)*t.scale+t.delta.x,y:r.y+(p.y-r.y)*t.scale+t.delta.y,width:p.width*t.scale}])))
   }
 }
 const end=(e:PointerEvent,cancel=false)=>{
   if(moveSection(e,true,cancel))return
   const g=gesture.current;if(!g)return;gesture.current=null
   if(canvas.current?.hasPointerCapture(e.pointerId))canvas.current.releasePointerCapture(e.pointerId)
   const moved=Math.hypot(e.clientX-g.start.x,e.clientY-g.start.y)>3
   if(!cancel&&g.kind==='marquee'){
    const b=canvas.current!.getBoundingClientRect(),a=toWorld(g.start,b,g.camera),z=toWorld({x:e.clientX,y:e.clientY},b,g.camera),left=Math.min(a.x,z.x),top=Math.min(a.y,z.y),right=Math.max(a.x,z.x),bottom=Math.max(a.y,z.y)
    const ids=moved?[...new Set(view.placements.filter(p=>!protectedItem(p)&&!hidden(p)&&p.x<right&&p.x+p.width>left&&p.y<bottom&&p.y+height(p)>top).flatMap(p=>selectionUnit(view.placements,p,null)).filter(id=>!protectedItem(view.placements.find(q=>q.id===id)!)))]:[]
    onSelect(g.extend?[...new Set([...g.ids,...ids])]:ids)
   }
   if(!cancel&&g.kind==='connect'&&g.box){
    const target=moved?connectionPreview(g.box,e).target:undefined
    if(target&&target!==g.box.id&&view.placements.some(p=>p.id===target)){onConnect(g.box.id,target);onSelect([g.box.id,target])}
    else if(!moved)setArmed(g.box.id)
   }
   if(!cancel&&moved&&g.rect&&g.members){
    const layout=layoutGesture(g,e)
    if(layout){const changes=layoutChanges(layout.positions);if(changes.length&&!layout.cue.blocked)props.onSection({type:'applyLayout',changes,heights:layout.heights??measuredHeights()})}
    else{const t=transform(g,e);const r=g.rect,target=g.kind==='move'?sectionDropTarget(sections,{x:e.clientX,y:e.clientY},canvas.current!.getBoundingClientRect(),g.camera):undefined;onTransform(g.ids,{x:r.x,y:r.y},t.delta,t.scale,g.kind==='move'?target?.id??null:undefined,measuredHeights())}
   }
   setMarquee(null);setPreview(null);setGuides([]);setWire(null);setMembership(null);setLayoutCue(null)
 }
 const addAt=(point:Point)=>{
   const p=onAdd({...point,width:80},textDocument(''),true)
   if(p){onSelect([p.id]);setActive(p.id);canvas.current?.focus({preventScroll:true})}
 }
 const toolSize=()=>{const el=canvas.current,card=el?.parentElement?.querySelector<HTMLElement>('[data-thread-details-card]');return canvasFitViewport(size,el&&card?card.getBoundingClientRect().left-el.getBoundingClientRect().left:null)}
 const toolCenter=()=>{const area=toolSize();return {x:area.w/2,y:area.h/2}}
 const center=()=>{const point=toolCenter();return {x:(point.x-camera.x)/camera.scale-130,y:(point.y-camera.y)/camera.scale-25,width:260}}
 const addCenter=()=>addAt(center())
 const selectBox=(p:Placement,multi:boolean,direct:boolean)=>{
  cancelFit();canvas.current?.focus({preventScroll:true})
  if(active!==p.id)setActive(null)
  if(armed&&armed!==p.id){onConnect(armed,p.id);onSelect([armed,p.id]);setArmed(null);return}
  const ids=direct?[p.id]:unit(p)
  if(direct)setInside(pathOf(p).at(-1)?.id??null)
  else if(!pathOf(p).some(g=>g.id===inside))setInside(null)
  onSelect(multi?(selected.includes(p.id)?selected.filter(id=>!ids.includes(id)):[...new Set([...selected,...ids])]):ids)
 }
 const activate=(p:Placement)=>{
   if(protectedItem(p))return
   const path=pathOf(p),next=path[path.findIndex(g=>g.id===inside)+1]
   if(next){setInside(next.id);onSelect(selectionUnit(view.placements,p,next.id));return}
   if(p.kind==='text'){onSelect([p.id]);setActive(p.id)}
 }
 const keyDown=(e:KeyboardEvent<HTMLDivElement>)=>{
   if(e.nativeEvent.isComposing)return
   const editing=(e.target as HTMLElement).closest('input,textarea,select,[contenteditable=true]')
   if(e.key==='Escape'){if(active||armed||textMode||selected.length){e.preventDefault();e.stopPropagation();setActive(null);setArmed(null);setTextMode(false);if(!active){
     const p=view.placements.find(q=>selected.includes(q.id))
     if(inside&&p){
       const path=pathOf(p),parent=path[path.findIndex(g=>g.id===inside)-1]?.id??null
       setInside(parent);onSelect(selectionUnit(view.placements,p,parent))
     }else onSelect([])
   }canvas.current?.focus({preventScroll:true})}return}
   if(editing||(e.target as HTMLElement).closest('button')||e.metaKey||e.ctrlKey)return
   if(e.key===' '){e.preventDefault();setSpace(true);return}
   if(!e.altKey&&!e.shiftKey&&e.key.toLowerCase()==='f'){e.preventDefault();fit(!!selected.length);return}
   if(!e.altKey&&['+','=','-','0'].includes(e.key)){e.preventDefault();if(e.key==='0')onCamera(zoomAt(camera,toolCenter(),1));else zoom(e.key==='-'?1/1.2:1.2);return}
   if(e.key.toLowerCase()==='t'&&!e.altKey){e.preventDefault();setTextMode(v=>!v);setArmed(null);return}
   if(e.key==='Enter'&&!e.altKey){
    e.preventDefault()
    if(textMode){setTextMode(false);addCenter();return}
    const p=view.placements.find(p=>p.id===selected.at(-1))
    if(armed&&p&&p.id!==armed){onConnect(armed,p.id);onSelect([armed,p.id]);setArmed(null);return}
    if(p)activate(p)
    return
   }
   if(e.key.toLowerCase()==='c'&&!e.altKey&&selected.length){e.preventDefault();if(selected.length===2){onConnect(selected[0],selected[1]);setArmed(null)}else if(selected.length===1)setArmed(selected[0]);return}
   if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){
    e.preventDefault()
    if(e.altKey){if(selected.length)onTransform(selected,{x:0,y:0},{x:e.key==='ArrowLeft'?-1:e.key==='ArrowRight'?1:0,y:e.key==='ArrowUp'?-1:e.key==='ArrowDown'?1:0},1);return}
    const current=view.placements.find(p=>p.id===selected.at(-1))
    const origin=current?rectCenter(rect(current)):toWorld({x:size.w/2,y:size.h/2},{left:0,top:0},camera)
    const id=nearestSpatial(view.placements.filter(p=>!hidden(p)).map(rect),origin,e.key as Direction,e.shiftKey?selected:current?[current.id]:[])
    if(!id)return
    onSelect(e.shiftKey?[...selected,id]:[id])
    const p=view.placements.find(p=>p.id===id)!,c=rectCenter(rect(p)),x=c.x*camera.scale+camera.x,y=c.y*camera.scale+camera.y
    if(x<40||y<40||x>size.w-40||y>size.h-40)onCamera({...camera,x:size.w/2-c.x*camera.scale,y:size.h/2-c.y*camera.scale})
   }
 }
 useEffect(()=>{
  const hold=(e:globalThis.KeyboardEvent)=>{
   if(e.key==='Alt')setOptionHeld(true)
   if(e.defaultPrevented||e.isComposing||e.repeat||e.metaKey||e.ctrlKey||e.altKey||e.key.toLowerCase()!=='z')return
   if((e.target as HTMLElement).closest('input,textarea,select,[contenteditable=true],[role=dialog]')||document.querySelector('[role=dialog]'))return
   e.preventDefault();setZoomMode(true)
  }
  const release=(e:globalThis.KeyboardEvent)=>{
   if(e.key==='Alt')setOptionHeld(false)
   if(e.code==='Space')setSpace(false)
   if(e.key.toLowerCase()==='z')setZoomMode(false)
  }
  const blur=()=>{setSpace(false);setZoomMode(false);setOptionHeld(false)}
  window.addEventListener('keydown',hold)
  window.addEventListener('keyup',release)
  window.addEventListener('blur',blur)
  return()=>{
   window.removeEventListener('keydown',hold)
   window.removeEventListener('keyup',release)
   window.removeEventListener('blur',blur)
  }
 },[])

 const position=(p:Placement)=>{const next=preview?.has(p.id)?{...p,...preview.get(p.id)}:p;return protectedItem(p)&&!next.locked?{...next,locked:true}:next}
 const visible=view.placements.filter(p=>{
   if(hidden(p))return false
   if(selected.includes(p.id)||p.id===active)return true
   const x=p.x*camera.scale+camera.x,y=p.y*camera.scale+camera.y
   // Conservative vertical culling: multiline documents may extend beyond their estimated height.
   const h=height(p)*camera.scale
   return x+p.width*camera.scale>-200&&x<size.w+200&&y+h>-200&&y<size.h+200
 })
 const selectedBox=active?view.placements.find(p=>p.id===active):null
 const zoomFactor=props.ui.appZoom/100
 const toolbarPoint=selectedBox?{
  left:Math.max(6,Math.min(size.w/zoomFactor-140,(selectedBox.x*camera.scale+camera.x)/zoomFactor)),
  top:Math.max(6,Math.min(size.h/zoomFactor-92,(selectedBox.y*camera.scale+camera.y)/zoomFactor-48))
 }:undefined
 const zoom=(factor:number)=>onCamera(zoomAt(camera,toolCenter(),camera.scale*factor))
 const byId=new Map(view.placements.map(p=>[p.id,position(p)]))
 const fit=(selection=false)=>{
  cancelFit();measureMounted(camera.scale)
  const items=view.placements.filter(p=>selection?selected.includes(p.id):!hidden(p))
  const frames=selection?[]:visibleSections.map(s=>({...s,height:s.collapsed?44:s.height}))
  const calculate=()=>fitCamera([...items.map(projected),...frames],toolSize())
  const first=calculate(),needsMeasure=items.some(p=>!hidden(p)&&!measured(p))
  onCamera(first)
  // Fit can bring virtualized elements into view. Replace estimates with their
  // rendered bounds once, unless a later camera gesture or workspace edit intervenes.
  if(needsMeasure)fitTimer.current=setTimeout(()=>{
   fitTimer.current=null
   const current=cameraRef.current
   if(latest.current.view!==view||Math.abs(current.x-first.x)>.01||Math.abs(current.y-first.y)>.01||Math.abs(current.scale-first.scale)>.00001)return
   measureMounted(current.scale)
   latest.current.onCamera(calculate())
  },120)

 }
 const projected=(p:Placement)=>{const s=hidden(p);return s?{...s,...sectionPreview?.get(s.id),height:Math.min(s.height,44)}:rect(p)}
 const createSection=()=>{const members=view.placements.filter(p=>selected.includes(p.id));if(!members.length)return;const r=bounds(members.map(rect));props.onSection({type:'createSection',workspaceId:view.id,title:'Section',parentId:members.every(p=>p.sectionId===members[0].sectionId)?members[0].sectionId:null,geometry:{x:r.x-24,y:r.y-44,width:Math.max(260,r.width+48),height:Math.max(160,r.height+68)},ids:members.map(p=>p.id)});onSelect([])}
 const visibleEdge=(a:Point,b:Point)=>Math.max(a.x,b.x)*camera.scale+camera.x>=0&&Math.min(a.x,b.x)*camera.scale+camera.x<=size.w&&Math.max(a.y,b.y)*camera.scale+camera.y>=0&&Math.min(a.y,b.y)*camera.scale+camera.y<=size.h
 const selectedIds=new Set(selected)
 const selectedLocked=view.placements.filter(p=>selectedIds.has(p.id)).every(protectedItem)
 const groupBounds=[...new Set(view.placements.filter(p=>(selectedIds.has(p.id)||hover===p.id)&&p.groupId).map(p=>p.groupId))].map(id=>{
   const members=view.placements.filter(p=>p.groupId===id)
   const resize=members.every(p=>selectedIds.has(p.id)&&!protectedItem(p))&&members.length===selected.length
   return {id,...bounds(members.map(p=>({...position(p),height:height(p)}))),handle:resize?members[0]:null}
 })
 const hoverBox=hover&&view.placements.find(p=>p.id===hover)
 const selectedBoxes=view.placements.filter(p=>selectedIds.has(p.id)&&!hidden(p))
 const gapMeasurements=optionHeld&&!gesture.current&&hoverBox&&!hidden(hoverBox)?selectedBoxes.length&&!selectedIds.has(hoverBox.id)?measureGaps({id:'selection',...bounds(selectedBoxes.map(rect))},[rect(hoverBox)],false):measureGaps(rect(hoverBox),view.placements.filter(p=>p.id!==hoverBox.id&&!hidden(p)).map(rect)): []
 const incoming=membership&&preview?view.placements.filter(p=>preview.has(p.id)).map(p=>({...p,...preview.get(p.id),height:height(p)})):[]
 void boundsEpoch
 return <div className="workspace">
  <div ref={canvas} className={'canvas-viewport'+(zoomMode?' zoom-mode':'')+(space?' pan-mode':'')+(textMode?' text-mode':'')} tabIndex={0} onKeyDown={keyDown} onPointerDownCapture={e=>{if(zoomMode&&e.button===0){e.stopPropagation();start(e,"zoom");return}if(space&&!(e.target as HTMLElement).closest('[contenteditable=true]')){e.stopPropagation();start(e,'pan')}}} aria-label="Infinite canvas" onDragOver={e=>{e.preventDefault();e.dataTransfer.dropEffect="copy"}} onDrop={e=>{e.preventDefault();props.onDropMaterial(e.dataTransfer,{...toWorld({x:e.clientX,y:e.clientY},canvas.current!.getBoundingClientRect(),camera),width:260})}} style={{backgroundImage:props.ui.gridVisible?undefined:'none',backgroundSize:Math.max(8,props.ui.gridSpacing*camera.scale)+'px '+Math.max(8,props.ui.gridSpacing*camera.scale)+'px',backgroundPosition:camera.x+'px '+camera.y+'px'}} onPointerDown={e=>{if(e.target===e.currentTarget||e.target instanceof HTMLElement&&e.target.classList.contains('world')){if(textMode&&e.button===0){e.preventDefault();setTextMode(false);addAt(toWorld({x:e.clientX,y:e.clientY},canvas.current!.getBoundingClientRect(),camera))}else start(e,e.button===1||space?'pan':'marquee')}}} onPointerMove={move} onPointerUp={e=>end(e)} onPointerCancel={e=>end(e,true)} onDoubleClick={e=>{if(e.target===e.currentTarget||e.target instanceof HTMLElement&&e.target.classList.contains('world'))addAt(toWorld({x:e.clientX,y:e.clientY},canvas.current!.getBoundingClientRect(),camera))}}>
   {!view.placements.length&&<div className="canvas-hint"><Icon name={view.kind==='Universe'?'universe':'canvas'} size={27}/><strong>{view.name}</strong><span>Double-click anywhere to write.</span><span>Drag to select · Hold <kbd>Space</kbd> and drag to pan · Hold <kbd>Z</kbd> and drag to zoom · <kbd>F</kbd> to fit</span></div>}
   <div className="world" style={{transform:'translate('+camera.x+'px,'+camera.y+'px) scale('+camera.scale+')'}}>
    {visibleSections.map(base=>{const s={...base,...sectionPreview?.get(base.id),...(base.id===membership&&incoming.length?frame(incoming,base):{})},locked=sectionLocked(sections,s.id);return <div key={s.id} className={'canvas-section section-'+s.color+(membership===s.id?' section-target':'')} style={{left:s.x,top:s.y,width:s.width,height:s.collapsed?44:s.height}}><header className="canvas-section-header"><button aria-label={s.collapsed?'Expand '+s.title:'Collapse '+s.title} onClick={()=>{props.onSection({type:'updateSection',id:s.id,patch:{collapsed:!s.collapsed}});onSelect([]);setActive(null)}}>{s.collapsed?'▸':'▾'}</button><span className="section-title-handle" onPointerDown={e=>startSection(e,base,'move')} title={locked?"Locked section":"Drag to move section"}>{s.title}{locked?' · Locked':''}</span><button aria-label={'Actions for section '+s.title} onClick={()=>props.onSectionActions(s.id)}>···</button></header>{!s.collapsed&&!locked&&<button className="section-resize" aria-label={'Resize section '+s.title} title="Resize section" onPointerDown={e=>startSection(e,base,'resize')}/>}</div>})}
    <svg className="connections" aria-hidden="true"><defs><marker id="connection-arrow" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto-start-reverse"><path d="M 0 0 L 7 3.5 L 0 7 Z" className="connection-arrow"/></marker></defs>{view.connections.map(c=>{const a=byId.get(c.fromId),b=byId.get(c.toId);if(!a||!b)return null;const pa=projected(a),pb=projected(b);if(pa.id===pb.id)return null;const start=anchorPoint(pa,rectCenter(pb),hidden(a)?'auto':c.fromAnchor),end=anchorPoint(pb,rectCenter(pa),hidden(b)?'auto':c.toAnchor);return visibleEdge(start,end)?<g key={c.id}><path d={connectionPath(start,end,c.route)} markerEnd={c.direction&&c.direction!=='none'?'url(#connection-arrow)':undefined} markerStart={c.direction==='both'?'url(#connection-arrow)':undefined}><title>{c.label||c.explanation||"Connection"}</title></path>{c.label&&<text className="edge-label" x={(start.x+end.x)/2} y={(start.y+end.y)/2-6} textAnchor="middle">{c.label}</text>}</g>:null})}{wire&&<path className="connection-preview" d={connectionPath(wire.from,wire.to)}/>}</svg>
    {groupBounds.map(g=><div key={g.id} className="group-outline" style={{left:g.x-6,top:g.y-6,width:g.width+12,height:g.height+12}}>
     {g.handle&&<button className="resize-handle" aria-label="Resize group" style={{pointerEvents:'auto',opacity:1,cursor:'nwse-resize'}} onPointerDown={e=>{e.stopPropagation();start(e,'resize',g.handle!)}}/>}
    </div>)}
    {visible.map(base=>{const p=position(base),ids=contextIds(p);return <TextBox hideResize={!!p.groupId&&ids.length>1} layoutKey={layoutKey(p)} connectionTarget={wire?.target===p.id} draggableBody={!armed} key={p.id} placement={p} workspaces={workspaces} active={active===p.id} selected={selected.includes(p.id)} onContextSelect={()=>{setActive(null);onSelect(contextIds(p))}} contextIds={ids} contextLocked={selectedIds.has(p.id)?selectedLocked:protectedItem(p)} onContextCommand={props.onSection} onContext={()=>{setActive(null);onSelect(contextIds(p));props.onActions()}} onHover={setHover} onSelect={(multi,direct)=>selectBox(p,multi,direct)} onActivate={()=>activate(p)} onDrag={(e,k)=>start(e,k,p)} onArm={()=>{onSelect([p.id]);setArmed(p.id);canvas.current?.focus()}} onEdit={onEdit} onMention={onMention} onPreview={onPreview} editorRef={setEditor} onRefresh={props.onRefresh}/>})}
    {!!gapMeasurements.length&&<svg className="measurement-overlay" aria-label="World-unit distance measurements">{gapMeasurements.map((m,i)=><g key={i}><line x1={m.from.x} y1={m.from.y} x2={m.to.x} y2={m.to.y} strokeWidth={1/camera.scale}/><text x={(m.from.x+m.to.x)/2} y={(m.from.y+m.to.y)/2-5/camera.scale} fontSize={12/camera.scale} textAnchor="middle">{Math.round(m.distance*10)/10}</text></g>)}</svg>}
    {layoutCue?.target&&<div className={'layout-drop-target'+(layoutCue.blocked?' blocked':'')+(layoutCue.mode!=='swap'?' insertion':'')} style={{left:layoutCue.target.x+(layoutCue.mode==='after'&&layoutCue.axis==='x'?layoutCue.target.width:0),top:layoutCue.target.y+(layoutCue.mode==='after'&&layoutCue.axis==='y'?layoutCue.target.height:0),width:layoutCue.mode!=='swap'&&layoutCue.axis==='x'?2/camera.scale:layoutCue.target.width,height:layoutCue.mode!=='swap'&&layoutCue.axis==='y'?2/camera.scale:layoutCue.target.height}}/>}
   </div>
   {layoutCue&&<div className="canvas-mode" role="status">{layoutCue.text}</div>}
   {guides.map(g=><div key={g.axis} className={'snap-guide '+g.axis} style={g.axis==='x'?{left:g.at*camera.scale+camera.x}:{top:g.at*camera.scale+camera.y}}/>)}
   {marquee&&<div className="marquee" style={{left:marquee.x,top:marquee.y,width:marquee.width,height:marquee.height}}/>}
  </div>
  {(armed||textMode)&&<div className="canvas-mode" role="status">{armed?'Choose a connection target (arrows + Enter or click). Esc to cancel.':'Click to write, or press Enter to write at the center.'}</div>}
  {editor&&active&&<Formatting editor={editor} position={toolbarPoint}/>}
  {props.renderDetails?.(<div data-slot="canvas-tools" className="flex flex-col" role="group" aria-label="Canvas tools">
   <div className="group/details-split flex w-full items-center rounded-lg"><ThreadDetailsControl data-slot="thread-details-control" part="primary" className="flex-1" onClick={()=>fit()} title="Fit all" aria-label="Fit all"><ScanIcon className="size-4 shrink-0 text-muted-foreground"/>Fit canvas</ThreadDetailsControl><ThreadDetailsControl data-slot="thread-details-control" part="secondary" onClick={()=>onCamera({...toolCenter(),scale:camera.scale})} title="Return to origin" aria-label="Return to origin"><LocateFixedIcon className="size-4 shrink-0 text-muted-foreground"/></ThreadDetailsControl></div>
   {selected.length>0&&<ThreadDetailsControl data-slot="thread-details-control" onClick={()=>fit(true)}><ScanIcon className="size-4 shrink-0 text-muted-foreground"/>Fit selection</ThreadDetailsControl>}
   <ThreadDetailsControl data-slot="thread-details-control" title="Capture image or link" onClick={()=>props.onCapture(center())}><ImagePlusIcon className="size-4 shrink-0 text-muted-foreground"/>Capture</ThreadDetailsControl>
   <ThreadDetailsControl data-slot="thread-details-control" title="Pull material" onClick={()=>props.onPull(center())}><Link2Icon className="size-4 shrink-0 text-muted-foreground"/>Pull</ThreadDetailsControl>
   {selected.length>0&&<ThreadDetailsControl data-slot="thread-details-control" title="Push selected material" onClick={props.onPush}><ArrowUpRightIcon className="size-4 shrink-0 text-muted-foreground"/>Push</ThreadDetailsControl>}
   <div className="group/details-split flex w-full items-center rounded-lg"><ThreadDetailsControl data-slot="thread-details-control" part="primary" title="Create section" disabled={!selected.length} onClick={createSection}><SquareDashedIcon className="size-4 shrink-0 text-muted-foreground"/>Section</ThreadDetailsControl><ThreadDetailsControl data-slot="thread-details-control" part="secondary" title="Add text" aria-label="Add text" onClick={addCenter}><TypeIcon className="size-4 shrink-0 text-muted-foreground"/></ThreadDetailsControl></div>
   <div className="flex h-8 items-center gap-1 px-2.5"><ThreadDetailsControl data-slot="thread-details-control" part="icon" onClick={()=>zoom(1/1.2)} aria-label="Zoom out"><ZoomOutIcon className="size-4 shrink-0 text-muted-foreground"/></ThreadDetailsControl><ThreadDetailsControl data-slot="thread-details-control" part="inlinePrimary" className="zoom-value justify-center tabular-nums" title="Reset zoom" aria-label="Reset zoom" onClick={()=>onCamera(zoomAt(camera,toolCenter(),1))}>{Math.round(camera.scale*100)}%</ThreadDetailsControl><ThreadDetailsControl data-slot="thread-details-control" part="icon" onClick={()=>zoom(1.2)} aria-label="Zoom in"><ZoomInIcon className="size-4 shrink-0 text-muted-foreground"/></ThreadDetailsControl></div>
  </div>)}
 </div>
}

function Formatting({editor,position}:{editor:Editor;position?:{left:number;top:number}}){
 const active=useEditorState({editor,selector:({editor})=>({
  bold:editor.isActive('bold'),italic:editor.isActive('italic'),
  underline:editor.isActive('underline'),strike:editor.isActive('strike')
 })})
 return <div className="format-toolbar" role="group" aria-label="Text formatting" style={position} onMouseDown={e=>e.preventDefault()}>
  <button title="Bold" aria-label="Bold" aria-pressed={active.bold} onClick={()=>editor.chain().focus().toggleBold().run()}><b>B</b></button>
  <button title="Italic" aria-label="Italic" aria-pressed={active.italic} onClick={()=>editor.chain().focus().toggleItalic().run()}><i>I</i></button>
  <button title="Underline" aria-label="Underline" aria-pressed={active.underline} onClick={()=>editor.chain().focus().toggleUnderline().run()}><u>U</u></button>
  <button title="Strikethrough" aria-label="Strikethrough" aria-pressed={active.strike} onClick={()=>editor.chain().focus().toggleStrike().run()}><s>S</s></button>
 </div>
}
