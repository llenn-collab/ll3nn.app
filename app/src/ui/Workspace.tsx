import {rhythmBox,roleGapRule,estimateRoleHeight,type RhythmBox} from '../core/rhythm'
import type {SpacingProfile} from '../core/typography'
import {TextRoleControl} from './TextRoleControl'
import {resolveTypography,resolvePlacementStyle} from '../core/typography'
import {Popover,PopoverTrigger,PopoverPopup} from './t3/popover'
import {SectionActionFields} from './SectionActions'
import {TableSettings} from './TableSettings'
import {THREAD_DETAILS_PANEL_SPLIT_GROUP_CLASS,THREAD_DETAILS_PANEL_SPLIT_SEPARATOR_CLASS} from './t3/threadDetailsPanelStyles'
import type {MembershipTarget} from '../core/membership'
import {createConnectionGraph,projected as projectConnection} from '../core/connectionGraph'
import {frame,groupLocked,pathOf,selectionUnit} from '../core/groups'
import {measureGaps,sharedColumn,resizeColumn,dropTarget,planDrop,planCollectiveScale,type LayoutRect,type LayoutChange,type DropMode,type ReflowMeasurement} from '../core/arrangement'
import {readStructured,structuredDocument} from '../core/structured'
import {ScanIcon,ImagePlusIcon,Link2Icon,SquareDashedIcon,TypeIcon,ArrowUpRightIcon,GroupIcon,GitBranchIcon,LockIcon,LockOpenIcon,Trash2Icon,PlusIcon,ChevronDownIcon,SettingsIcon,Table2Icon,CopyIcon} from 'lucide-react'
import {Menu,MenuTrigger,MenuPopup,MenuItem} from './t3/menu'
import {ThreadDetailsSection} from './t3/ThreadDetailsSection'
import {ContextMenu,ContextMenuTrigger,ContextMenuPopup,ContextMenuItem,ContextMenuSeparator} from './t3/ContextMenu'
import {ThreadDetailsControl} from './t3/ThreadDetailsControl'
import {useEffect,useRef,useState,type PointerEvent,type KeyboardEvent,type ReactNode} from 'react'
import {type Editor} from '@tiptap/react'
import type {Camera,Point} from './camera'
import {toWorld,scrubZoom,zoomAt,fitCamera,recenterCamera,canvasFitViewport} from './camera'
import type {UISettings} from '../core/preferences'
import {documentText,textDocument,type ConnectEndpoint,type Document,type Geometry,type Placement,type Reference,type WorkspaceView,type Section,type Workspace as W} from '../core/types'
import {planTextWidth} from '../core/textSizing'
import {structuralSelection,sectionStructuralSelection,nextFitMode,sectionGear,sectionSelectionState,type FitMode} from '../core/canvasControls'
import type {Command} from '../core/commands'
import {TextBox} from './TextBox'
import {Icon} from './Icon'
import {bounds,rectCenter,nearestSpatial,snapRhythmMovement,connectionPath,anchorPoint,sectionProjection,membershipDropTarget,sectionDrag,sectionLocked,type Direction,type Rect,type Guide} from './spatial'
type Props={projectId?:string|null;sectionIds?:string[];onSectionSelect?:(ids:string[])=>void;onPlacementConsumed?:()=>void;placementRequest?:{mode:'text'|'image'|'link';seq:number}|null;renderDetails?:(tools:ReactNode)=>ReactNode;editTarget:string|null;onDiscard:(id:string)=>void;ui:UISettings;view:WorkspaceView;workspaces:W[];camera:Camera;onCamera:(c:Camera)=>void;onAdd:(g:Geometry,doc:Document,auto?:boolean)=>Placement|undefined;onEdit:(id:string,content:Document,measuredWidth?:number,measurement?:ReflowMeasurement)=>void;onTransform:(ids:string[],anchor:Point,delta:Point,scale:number,sectionId?:string|null,heights?:Record<string,number>,scaledHeights?:Record<string,number>,bypassSpacing?:boolean,membershipTarget?:MembershipTarget)=>void;onSection:(c:Command)=>void|boolean;onCreateTable?:()=>void;onSectionActions:(id:string,deleteIntent?:boolean)=>void;onConnect:(from:ConnectEndpoint,to:ConnectEndpoint)=>void;onPreview:(r:Reference)=>void;onMention:(insert:(w:W|null)=>void)=>void;onSelect:(ids:string[])=>void;selected:string[];onPull:(g:Geometry)=>void;onPush:()=>void;onActions:()=>void;onCapture:(g:Geometry,kind?:'image'|'link')=>void;onBranch?:()=>void;onOwnership?:(id:string,originId:string|null)=>void;onDropMaterial:(data:DataTransfer,g:Geometry)=>void;onRefresh:()=>void}
type PreviewPlacement=Partial<Placement>&{visibleHeight?:number}
type LayoutPointer=Pick<PointerEvent,'clientX'|'clientY'|'metaKey'|'ctrlKey'|'altKey'>
type Gesture={kind:'zoom'|'pan'|'move'|'resize'|'marquee'|'connect';start:Point;camera:Camera;box?:Placement;ids:string[];rect?:Rect;members?:Placement[];targets?:Rect[];rhythmMoving?:RhythmBox;rhythmPeers?:RhythmBox[];rhythmProfile?:SpacingProfile;heights?:Record<string,number>;lastPointer?:LayoutPointer;extend?:boolean}
export function Workspace(props:Props){
 const {view,workspaces,camera,onAdd,onEdit,onTransform,onConnect,onPreview,onMention,selected,onSelect}=props
 const typography=resolveTypography(props.ui,props.projectId??null,view.id)
 const canvas=useRef<HTMLDivElement>(null),gesture=useRef<Gesture|null>(null)
 const capture=useRef<{element:Element;id:number}|null>(null)
 const capturePointer=(element:Element|null,id:number)=>{if(element){element.setPointerCapture(id);capture.current={element,id}}}
 const releasePointer=()=>{const held=capture.current;capture.current=null;if(held?.element.hasPointerCapture?.(held.id))held.element.releasePointerCapture(held.id)}
 const heights=useRef(new Map<string,{width:number;height:number;key:string}>()),[boundsEpoch,setBoundsEpoch]=useState(0),[marquee,setMarquee]=useState<{x:number;y:number;width:number;height:number}|null>(null)
 const layoutKey=(p:Placement)=>JSON.stringify([p.revisionId,p.contentScale,p.textSize,p.textRole,typography,p.crop,p.mediaHash,p.kind,props.ui.canvasFontSize,props.ui.codeFontSize,props.ui.justify])
 const measured=(p:Placement)=>{const m=heights.current.get(p.id);return m&&m.key===layoutKey(p)&&Math.abs(m.width-p.width)<.75?m:undefined}
 const height=(p:Placement)=>measured(p)?.height??(p.kind==='image'?Math.max(200,p.width*2):estimateRoleHeight(p,typography))
 const measureNode=(node:HTMLElement,scale:number)=>{const id=node.dataset.boxId,key=node.dataset.layoutKey;if(!id||!key)return false;const r=node.getBoundingClientRect(),width=r.width/scale,h=r.height/scale;if(!Number.isFinite(width)||!Number.isFinite(h)||width<=0||h<=0)return false;const old=heights.current.get(id);if(old&&old.key===key&&Math.abs(old.width-width)<.01&&Math.abs(old.height-h)<.01)return false;heights.current.set(id,{width,height:h,key});return true}
 const measureMounted=(scale:number)=>{for(const node of canvas.current?.querySelectorAll<HTMLElement>('[data-box-id]')??[])measureNode(node,scale)}
 const fitTimer=useRef<ReturnType<typeof setTimeout>|null>(null)
 const cancelFit=()=>{if(fitTimer.current!==null){clearTimeout(fitTimer.current);fitTimer.current=null}}
 // Manual camera commands always invalidate an outstanding delayed Fit correction.
 const onCamera=(c:Camera)=>{cancelFit();props.onCamera(c)}
 useEffect(()=>cancelFit,[])

 const [active,setActive]=useState<string|null>(null),[preview,setPreview]=useState<Map<string,PreviewPlacement>|null>(null),[size,setSize]=useState({w:1200,h:800}),[editor,setEditor]=useState<Editor|null>(null)
 const [localSections,setLocalSections]=useState<string[]>([])
 const sectionIds=props.sectionIds??localSections
 const setSectionIds=props.onSectionSelect??setLocalSections
 const sectionSelection=sectionIds.length===1?sectionIds[0]:null
 const setSectionSelection=(id:string|null)=>setSectionIds(id?[id]:[])
 const [sectionPopover,setSectionPopover]=useState(false)
 const [tablePopover,setTablePopover]=useState<Placement|null>(null)
 useEffect(()=>setSectionPopover(false),[sectionSelection])
 const [fitState,setFitState]=useState<{mode:FitMode;selection:string[]}|null>(null)
 const fitSelectionKey=JSON.stringify([view.id,[...sectionIds].sort(),[...selected].sort()])
 const fitKeyRef=useRef(fitSelectionKey);fitKeyRef.current=fitSelectionKey
 useEffect(()=>{cancelFit();setFitState(null);setTablePopover(null)},[fitSelectionKey])
 useEffect(()=>{if(selected.length)setSectionSelection(null)},[selected.length])
 const [guides,setGuides]=useState<Guide[]>([]),[wire,setWire]=useState<{from:Point;to:Point;target?:string}|null>(null),[armed,setArmed]=useState<ConnectEndpoint|null>(null),[textMode,setTextMode]=useState<false|'text'|'image'|'link'>(false),[space,setSpace]=useState(false),[zoomMode,setZoomMode]=useState(false)
 const latest=useRef(props);latest.current=props
 // Menu close may restore focus to the Add trigger; Escape still cancels placement.
 useEffect(()=>{if(!textMode)return
  const cancel=(event:globalThis.KeyboardEvent)=>{if(document.querySelector('dialog.developer[open]')||event.key!=='Escape'||event.defaultPrevented||document.querySelector('[role=menu],[role=listbox],[role=dialog],dialog[open]'))return;event.preventDefault();event.stopPropagation();setTextMode(false);canvas.current?.focus({preventScroll:true})}
  window.addEventListener('keydown',cancel,true);return()=>window.removeEventListener('keydown',cancel,true)
 },[textMode])
 useEffect(()=>{if(props.placementRequest){setTextMode(props.placementRequest.mode);setActive(null);canvas.current?.focus();props.onPlacementConsumed?.()}},[props.placementRequest])
 const activeRef=useRef<string|null>(null)
 useEffect(()=>{if(activeRef.current&&activeRef.current!==active)latest.current.onDiscard(activeRef.current);activeRef.current=active},[active])
 useEffect(()=>{
  const discard=()=>{if(activeRef.current)latest.current.onDiscard(activeRef.current)}
  window.addEventListener('beforeunload',discard)
  return()=>{window.removeEventListener('beforeunload',discard);discard()}
 },[])
 useEffect(()=>{const id=props.editTarget;if(id&&view.placements.some(p=>p.id===id&&!protectedItem(p))){setActive(id);canvas.current?.focus({preventScroll:true})}},[props.editTarget])
 const cameraRef=useRef(camera);cameraRef.current=camera
 useEffect(()=>{const el=canvas.current!;let previous:{w:number;h:number}|null=null;const observer=new ResizeObserver(entries=>{const r=entries[0].contentRect,next={w:r.width,h:r.height};if(next.w<=0||next.h<=0)return;if(previous&&(previous.w!==next.w||previous.h!==next.h)){cancelFit();const c=recenterCamera(cameraRef.current,previous,next);cameraRef.current=c;latest.current.onCamera(c)}previous=next;setSize(next)});observer.observe(el);return ()=>observer.disconnect()},[])
 useEffect(()=>{
   const el=canvas.current!
   const wheel=(e:WheelEvent)=>{
    if((e.target as HTMLElement).closest('.text-editor,.structured-element input,.structured-element textarea,.table-scroll,.code-frame pre')&&!e.metaKey&&!e.ctrlKey)return
    e.preventDefault();cancelFit();const current=cameraRef.current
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
   if(target.closest('[role=dialog],[role=menu],[data-thread-details-panel]')||target.closest<HTMLElement>('[data-box-id]')?.dataset.boxId===active)return
   setActive(null)
  }
  document.addEventListener('pointerdown',leave,true)
  return()=>document.removeEventListener('pointerdown',leave,true)
 },[view.placements,active,selected])
 useEffect(()=>{
   if(!active)return
   let frame=0
   const keepCaret=()=>{
     cancelAnimationFrame(frame);frame=requestAnimationFrame(()=>{
      const selection=window.getSelection(),el=canvas.current
      if(!el||!selection?.rangeCount||!selection.focusNode||!(selection.focusNode.parentElement?.closest('.text-editor')))return
      const range=selection.getRangeAt(0).cloneRange();range.collapse(false)
      const r=range.getBoundingClientRect(),b=el.getBoundingClientRect()
      if(!r.height)return
      const right=Math.min(b.right,el.parentElement?.querySelector('[data-thread-details-card]')?.getBoundingClientRect().left??b.right)
      const margin=36,dx=r.right>right-margin?right-margin-r.right:r.left<b.left+margin?b.left+margin-r.left:0,dy=r.bottom>b.bottom-margin?b.bottom-margin-r.bottom:r.top<b.top+margin?b.top+margin-r.top:0
      if(dx||dy){cancelFit();const c=cameraRef.current;latest.current.onCamera({...c,x:c.x+dx,y:c.y+dy})}
     })
   }
   document.addEventListener('selectionchange',keepCaret);document.addEventListener('input',keepCaret)
   return()=>{cancelAnimationFrame(frame);document.removeEventListener('selectionchange',keepCaret);document.removeEventListener('input',keepCaret)}
 },[active])
 const sections=view.sections??[],hidden=(p:Placement)=>sectionProjection(sections,p.sectionId),visibleSections=sections.filter(s=>!sectionProjection(sections,s.parentId))
 const sectionGesture=useRef<{id:string;start:Point;scale:number;mode:'move'|'resize';view:WorkspaceView;heights:Record<string,number>}|null>(null)
 const [sectionPreview,setSectionPreview]=useState<Map<string,Partial<Section>>|null>(null)
 const startSection=(e:PointerEvent,s:Section,mode:'move'|'resize')=>{
  if(e.button!==0)return
  setLayoutCue(null);e.stopPropagation();e.preventDefault();cancelFit();onSelect([]);setActive(null);canvas.current?.focus()
  if(e.shiftKey){setSectionIds(sectionIds.includes(s.id)?sectionIds.filter(id=>id!==s.id):[...sectionIds,s.id]);return}
  setSectionSelection(s.id)
  try{sectionDrag(view,s.id,{x:0,y:0},camera.scale,mode)}catch(error){setLayoutCue({text:String(error),blocked:true});return}
  setActive(null);onSelect([]);canvas.current?.focus({preventScroll:true})
  sectionGesture.current={id:s.id,start:{x:e.clientX,y:e.clientY},scale:camera.scale,mode,view,heights:measuredHeights()}
  capturePointer(canvas.current,e.pointerId)
 }
 const moveSection=(e:PointerEvent,finish=false,cancel=false)=>{
  const g=sectionGesture.current;if(!g)return false
  const delta={x:e.clientX-g.start.x,y:e.clientY-g.start.y}
  if(finish){sectionGesture.current=null;releasePointer();setSectionPreview(null);setPreview(null)}
  if(cancel){setLayoutCue(null);return true}
  try{
   const plan=sectionDrag(g.view,g.id,delta,g.scale,g.mode)
   setLayoutCue(null)
   if(finish){if(Math.hypot(delta.x,delta.y)>3)props.onSection({type:'updateSection',id:g.id,patch:plan.patch,heights:g.heights})}
   else{setSectionPreview(plan.sections);setPreview(plan.placements)}
  }catch(error){setLayoutCue({text:String(error),blocked:true})}
  return true
 }
 const [membership,setMembership]=useState<string|null>(null)
 const rect=(p:Placement):Rect&{id:string}=>({...p,height:preview?.get(p.id)?.visibleHeight??height(p)})
 const [inside,setInside]=useState<string|null>(null)
 const [hover,setHover]=useState<string|null>(null)
 const [optionHeld,setOptionHeld]=useState(false),[layoutCue,setLayoutCue]=useState<{text:string;target?:LayoutRect;moving?:LayoutRect;mode?:DropMode;axis?:'x'|'y';blocked?:boolean}|null>(null)
 const protectedItem=(p:Placement)=>p.locked||groupLocked(p)||sectionLocked(sections,p.sectionId)
 const unit=(p:Placement)=>selectionUnit(view.placements,p,inside)
 const contextIds=(p:Placement)=>selected.includes(p.id)?selected:unit(p)
 const measuredHeights=()=>Object.fromEntries(view.placements.flatMap(p=>measured(p)?[[p.id,measured(p)!.height]]:[]))
 const start=(e:PointerEvent,kind:Gesture['kind'],box?:Placement)=>{
   if(e.button!==0&&e.button!==1)return
   setLayoutCue(null);e.preventDefault();setSectionSelection(null);cancelFit();measureMounted(camera.scale);canvas.current?.focus({preventScroll:true})
   const direct=kind==='move'&&(e.metaKey||e.ctrlKey)
   if(box&&(direct||!pathOf(box).some(g=>g.id===inside)))setInside(direct?pathOf(box).at(-1)?.id??null:null)
   if(kind==='marquee')setInside(null)
   const ids=box?(direct?[box.id]:contextIds(box)):selected
   const members=box&&(kind==='move'||kind==='resize')?view.placements.filter(p=>ids.includes(p.id)):undefined
   if(kind==='marquee'||kind==='pan')setActive(null)
   else if(box){setActive(null);onSelect(kind==='connect'?[box.id]:ids)}
   if(members?.some(protectedItem)){setLayoutCue({text:'Unlock protected material before arranging',blocked:true});return}
   const r=members?.length?bounds(members.map(rect)):undefined
   const roles=kind==='move'&&members?.length===1?view.placements.filter(p=>!hidden(p)).flatMap(p=>{const role=rhythmBox(p,height(p),!!protectedItem(p));return role?[role]:[]}):[]
   const rhythmMoving=roles.find(p=>p.id===members?.[0]?.id)
   gesture.current={rhythmMoving,rhythmPeers:roles.filter(p=>p.id!==rhythmMoving?.id),rhythmProfile:typography.spacing,kind,start:{x:e.clientX,y:e.clientY},camera,box,ids,members,rect:r,heights:members?Object.fromEntries(view.placements.filter(p=>!hidden(p)).map(p=>[p.id,height(p)])):undefined,targets:members?[...view.placements.filter(p=>!hidden(p)&&!members.some(m=>m.id===p.id)).map(rect),...visibleSections.filter(s=>!s.collapsed)]:undefined,extend:e.shiftKey}
   if(kind==='move'&&e.currentTarget.tagName==='ARTICLE')capturePointer(e.currentTarget,e.pointerId)
   else capturePointer(canvas.current,e.pointerId)
 }
 const transform=(g:Gesture,e:LayoutPointer)=>{
   const raw={x:(e.clientX-g.start.x)/g.camera.scale,y:(e.clientY-g.start.y)/g.camera.scale},r=g.rect!
   if(g.kind==='resize'){
     const min=Math.max(...g.members!.map(p=>80/p.width)),max=Math.min(...g.members!.map(p=>100000/p.width))
     return {delta:{x:0,y:0},scale:Math.min(max,Math.max(min,1+(g.members!.length>1?(raw.x*r.width+raw.y*r.height)/(r.width*r.width+r.height*r.height):raw.x/r.width))),guides:[] as Guide[]}
   }
   return {...snapRhythmMovement(r,g.targets!,raw,g.camera.scale,props.ui.snapMode,props.ui.gridSnap?props.ui.gridSpacing:0,g.rhythmMoving,g.rhythmPeers??[],g.rhythmProfile??typography.spacing),scale:1}
 }
 // Shared-column resize and reorder use the same checked plan for preview and commit.
 const layoutChanges=(next:Map<string,Partial<Geometry>>):LayoutChange[]=>view.placements.flatMap(p=>{
   const g=next.get(p.id);if(!g)return []
   const geometry={x:g.x??p.x,y:g.y??p.y,width:g.width??p.width}
   return geometry.x===p.x&&geometry.y===p.y&&geometry.width===p.width?[]:[{id:p.id,expected:{x:p.x,y:p.y,width:p.width,revisionId:p.revisionId},geometry}]
 })
 const previewHeight=(p:Placement,width:number,scale=1,baseline=height(p))=>{
   const node=Array.from(canvas.current?.querySelectorAll<HTMLElement>('[data-box-id]')??[]).find(n=>n.dataset.boxId===p.id)
   if(!node||!node.parentElement)return scale!==1?baseline*scale:Math.max(36,baseline*p.width/width)
   const clone=node.cloneNode(true) as HTMLElement
   clone.removeAttribute('data-box-id');clone.removeAttribute('data-layout-key');clone.style.width=width+'px';if(width!==p.width)clone.classList.remove('auto-width');const role=clone.querySelector<HTMLElement>('[data-text-role]'),style=resolvePlacementStyle(typography,p,'light');if(role&&style){role.style.fontSize=style.size*scale+'px';if(role.dataset.textRole==='code')role.style.setProperty('--code-font-size',style.size*scale+'px')}else clone.style.fontSize=((p.textSize??props.ui.canvasFontSize)*(p.contentScale??1)*scale)+'px';clone.style.visibility='hidden';clone.style.pointerEvents='none'
   node.parentElement.appendChild(clone)
   const h=clone.getBoundingClientRect().height/camera.scale;clone.remove()
   return h>0?h:baseline
 }
 const editWithReflow=(id:string,doc:Document,measuredWidth?:number)=>{
   const p=view.placements.find(p=>p.id===id)
   const before=measuredHeights()
   if(!p||!before[id]){onEdit(id,doc,measuredWidth);return}
   const contextPeers=view.placements.filter(q=>q.id!==p.id&&q.kind==='text'&&!readStructured(q.content)&&q.sectionId===p.sectionId&&(q.groupPath??null)===(p.groupPath??null)&&q.groupId===p.groupId).map(q=>({id:q.id,x:q.x,y:q.y,width:q.width,height:height(q),widthMode:q.widthMode??'manual',locked:!!q.locked}))
   const sizing=planTextWidth({box:{id:p.id,x:p.x,y:p.y,width:p.width,height:height(p),widthMode:p.widthMode??'manual',locked:!!p.locked},peers:contextPeers,intrinsicWidth:measuredWidth??p.width,rowHeight:height(p),maxGap:121393,preferences:{autoTextWidth:props.ui.autoTextWidth,columnWidthInheritance:props.ui.columnWidthInheritance,rowHeightAdaptation:props.ui.rowHeightAdaptation,manualWidthPrecedence:props.ui.manualWidthPrecedence,readabilityOptimization:props.ui.readabilityOptimization}})
   const width=p.widthMode==='auto'&&measuredWidth!==undefined?sizing.width:p.width
   const after=previewHeight(p,width)
   onEdit(id,doc,measuredWidth,{before,after})
 }
 const layoutGesture=(g:Gesture,e:LayoutPointer):{positions:Map<string,PreviewPlacement>;heights?:Record<string,number>;collective?:{factor:number;after:Record<string,number>;bypass:boolean};cue:{text:string;target?:LayoutRect;moving?:LayoutRect;mode?:DropMode;axis?:'x'|'y';blocked?:boolean}}|null=>{
   if(!g.box||!g.members||!g.rect)return null
   const baseline=(p:Placement)=>({...p,height:g.heights?.[p.id]??height(p),locked:!!protectedItem(p)})
   if(g.kind==='resize'&&g.members.length>1){
    const factor=transform(g,e).scale,anchor={x:g.rect.x,y:g.rect.y},bypass=false
    const after=Object.fromEntries(g.members.map(p=>[p.id,previewHeight(p,p.width*factor,factor,g.heights?.[p.id])]))
    try{
     const plan=planCollectiveScale(view.placements.filter(p=>!hidden(p)).map(baseline),g.ids,anchor,{x:0,y:0},factor,after)
     const positions=new Map<string,PreviewPlacement>(plan.map(p=>[p.id,{x:p.x,y:p.y,width:p.width,visibleHeight:p.height,...(g.ids.includes(p.id)?{contentScale:(p.contentScale??1)*factor,widthMode:'manual' as const}:{})}]))
     return {positions,collective:{factor,after,bypass},cue:{text:'Scale · preserve group offsets'}}
    }catch(error){return {positions:new Map(),cue:{text:String(error),blocked:true}}}
   }
   if(g.kind==='resize'&&g.members.length===1&&(e.metaKey||e.ctrlKey)&&g.box.kind==='text'&&!readStructured(g.box.content)){
    const box=g.box,peers=view.placements.filter(p=>!hidden(p)&&p.kind==='text'&&!readStructured(p.content)&&p.sectionId===box.sectionId&&p.groupId===box.groupId).map(baseline)
    const column=sharedColumn(peers,box.id)
    if(column.length<2)return null
    const width=Math.max(80,Math.min(100000,box.width+(e.clientX-g.start.x)/g.camera.scale))
    const heights=Object.fromEntries(column.map(p=>[p.id,previewHeight(view.placements.find(q=>q.id===p.id)!,width,1,p.height)]))
    try{
     const plan=resizeColumn(column,width,heights)
     const positions=new Map(plan.map(p=>[p.id,{x:p.x,y:p.y,width:p.width,visibleHeight:p.height}]))
     const outsiders=view.placements.filter(p=>!positions.has(p.id)&&!hidden(p)).map(baseline)
     const overlaps=(a:Rect,b:Rect)=>a.x<b.x+b.width&&a.x+a.width>b.x&&a.y<b.y+b.height&&a.y+a.height>b.y
     if(plan.some(p=>outsiders.some(q=>overlaps(p,q)&&!overlaps(column.find(c=>c.id===p.id)!,q))))return {positions:new Map(),cue:{text:'Shared width blocked by neighbouring material',blocked:true}}
     return {positions,heights,cue:{text:'Shared width · '+column.length+' text boxes'}}
    }catch(error){return {positions:new Map(),cue:{text:String(error),blocked:true}}}
   }
   if(g.kind!=='move'||g.members.length!==unit(g.box).length)return null
   const target=membershipDropTarget(view,{x:e.clientX,y:e.clientY},canvas.current!.getBoundingClientRect(),g.camera,g.ids,g.heights??{})
   const graph=createConnectionGraph(view),parents=graph.get({kind:'placement',id:g.box.id})?.parents??[]
   const parent=[...parents].reverse().find(p=>p.kind==='section'||!graph.get(p)?.members.every(m=>g.ids.includes(m.id)))
   if((target?.id??null)!==(parent?.id??null))return null
   const sourceSection=g.box.sectionId??null
   if(!sourceSection&&!inside)return null
   const point=toWorld({x:e.clientX,y:e.clientY},canvas.current!.getBoundingClientRect(),g.camera)
   const peers=view.placements.filter(p=>!hidden(p)&&p.sectionId===sourceSection&&(!inside||pathOf(p).some(q=>q.id===inside)))
   const buckets=new Map<string,Placement[]>()
   for(const p of peers){const ids=unit(p).filter(id=>peers.some(q=>q.id===id)),key=ids[0]??p.id;if(!buckets.has(key))buckets.set(key,peers.filter(q=>ids.includes(q.id)))}
   const units=[...buckets].map(([id,ps])=>({id,...bounds(ps.map(baseline)),locked:ps.some(protectedItem)}))
   const moving=units.find(p=>buckets.get(p.id)!.some(q=>g.ids.includes(q.id)))
   if(!moving)return null
   const hit=dropTarget(units,moving.id,point)
   if(!hit)return null
   const {target:drop,mode,axis:direction}=hit
   try{
    const roles=units.flatMap(u=>{const ps=buckets.get(u.id)!;if(ps.length!==1)return [];const role=rhythmBox(ps[0],u.height,!!u.locked);return role?[{...role,id:u.id}]:[]});const plan=planDrop(units,moving.id,drop.id,mode,roleGapRule(typography.spacing,roles)),positions=new Map<string,Partial<Geometry>>()
    for(const p of plan){const old=units.find(q=>q.id===p.id)!;for(const q of buckets.get(p.id)!)positions.set(q.id,{x:q.x+p.x-old.x,y:q.y+p.y-old.y,width:q.width})}
    return {positions,cue:{text:mode==='swap'?'Swap targets':'Insert '+mode,target:drop,moving,mode,axis:direction}}
   }catch(error){return {positions:new Map(),cue:{text:String(error),target:drop,moving,mode,axis:direction,blocked:true}}}
 }
 const connectionPreview=(source:ConnectEndpoint,e:PointerEvent)=>{
   const point=toWorld({x:e.clientX,y:e.clientY},canvas.current!.getBoundingClientRect(),camera)
   const hit=document.elementFromPoint(e.clientX,e.clientY)?.closest<HTMLElement>('[data-box-id]')?.dataset.boxId
   const origin=endpointRect(source)
   if(!origin)return {from:point,to:point}
   let distance=18/camera.scale,target:Placement|undefined
   for(const p of visible){
     if(source.kind==='placement'&&p.id===source.id)continue
     if(p.id===hit){target=p;break}
     const r=rect(p),d=Math.hypot(Math.max(r.x-point.x,0,point.x-r.x-r.width),Math.max(r.y-point.y,0,point.y-r.y-r.height))
     if(d<distance){target=p;distance=d}
   }
   const dest=target&&rect(target)
   return {target:target?.id,from:anchorPoint(origin,dest?rectCenter(dest):point),to:dest?anchorPoint(dest,rectCenter(origin)):point}
 }
 const renderTransformPreview=(g:Gesture,e:LayoutPointer)=>{
   if(!g.rect||!g.members)return
    const layout=layoutGesture(g,e)
    if(layout){setPreview(layout.positions);setLayoutCue(layout.cue);setGuides([]);setMembership(null);return}
    setLayoutCue(null)
    const t=transform(g,e),r=g.rect;setGuides(t.guides);if(g.kind==='move')setMembership(membershipDropTarget(view,{x:e.clientX,y:e.clientY},canvas.current!.getBoundingClientRect(),g.camera,g.ids,g.heights??{})?.id??null);setPreview(new Map(g.members.map(p=>[p.id,{x:r.x+(p.x-r.x)*t.scale+t.delta.x,y:r.y+(p.y-r.y)*t.scale+t.delta.y,width:p.width*t.scale}])))
 }
 // Holding/releasing a modifier changes the live plan even when the pointer
 // is stationary. A preview is never a committed geometry mutation.
 const modifierPreview=useRef<(event:globalThis.KeyboardEvent)=>void>(()=>{})
 modifierPreview.current=(event)=>{
  const g=gesture.current
  if(!g||!g.lastPointer||!['resize','move'].includes(g.kind)||!['Meta','Control','Alt'].includes(event.key))return
  const down=event.type==='keydown'
  const p={...g.lastPointer,metaKey:event.key==='Meta'?down:event.metaKey,ctrlKey:event.key==='Control'?down:event.ctrlKey,altKey:event.key==='Alt'?down:event.altKey}
  g.lastPointer=p;renderTransformPreview(g,p)
 }
 useEffect(()=>{
  const update=(event:globalThis.KeyboardEvent)=>modifierPreview.current(event)
  window.addEventListener('keydown',update);window.addEventListener('keyup',update)
  return()=>{window.removeEventListener('keydown',update);window.removeEventListener('keyup',update)}
 },[])
 const move=(e:PointerEvent)=>{
   if(moveSection(e))return
   const g=gesture.current;if(!g)return
   const dx=e.clientX-g.start.x,dy=e.clientY-g.start.y
   if(g.kind==='zoom'){
     const b=canvas.current!.getBoundingClientRect()
     onCamera(scrubZoom(g.camera,{x:g.start.x-b.left,y:g.start.y-b.top},dx))
   }else if(g.kind==='marquee'){const b=canvas.current!.getBoundingClientRect();setMarquee({x:Math.min(g.start.x,e.clientX)-b.left,y:Math.min(g.start.y,e.clientY)-b.top,width:Math.abs(dx),height:Math.abs(dy)})}
   else if(g.kind==='pan')onCamera({...g.camera,x:g.camera.x+dx,y:g.camera.y+dy})
   else if(g.kind==='connect'&&g.box)setWire(connectionPreview(endpointFor(g.box),e))
   else if(g.members&&g.rect&&Math.hypot(dx,dy)>3){
    const point={clientX:e.clientX,clientY:e.clientY,metaKey:e.metaKey,ctrlKey:e.ctrlKey,altKey:e.altKey}
    g.lastPointer=point
    renderTransformPreview(g,point)
   }
 }
 const end=(e:PointerEvent,cancel=false)=>{
   if(moveSection(e,true,cancel))return
   const g=gesture.current;if(!g)return;gesture.current=null
   releasePointer()
   const moved=Math.hypot(e.clientX-g.start.x,e.clientY-g.start.y)>3
   if(!cancel&&g.kind==='marquee'){
    const b=canvas.current!.getBoundingClientRect(),a=toWorld(g.start,b,g.camera),z=toWorld({x:e.clientX,y:e.clientY},b,g.camera),left=Math.min(a.x,z.x),top=Math.min(a.y,z.y),right=Math.max(a.x,z.x),bottom=Math.max(a.y,z.y)
    const ids=moved?[...new Set(view.placements.filter(p=>!protectedItem(p)&&!hidden(p)&&p.x<right&&p.x+p.width>left&&p.y<bottom&&p.y+height(p)>top).flatMap(p=>selectionUnit(view.placements,p,null)).filter(id=>!protectedItem(view.placements.find(q=>q.id===id)!)))]:[]
    onSelect(g.extend?[...new Set([...g.ids,...ids])]:ids)
   }
   if(!cancel&&g.kind==='connect'&&g.box){
    const target=moved?connectionPreview(endpointFor(g.box),e).target:undefined
    const targetBox=target?view.placements.find(p=>p.id===target):undefined
    if(targetBox&&targetBox.id!==g.box.id&&!protectedItem(targetBox)){onConnect(endpointFor(g.box),endpointFor(targetBox));onSelect([g.box.id,targetBox.id])}
    else if(!moved)setArmed(endpointFor(g.box))
   }
   if(!cancel&&moved&&g.rect&&g.members){
    const layout=layoutGesture(g,e)
    if(layout){if(!layout.cue.blocked){if(layout.collective){onTransform(g.ids,{x:g.rect.x,y:g.rect.y},{x:0,y:0},layout.collective.factor,undefined,g.heights,layout.collective.after,layout.collective.bypass)}else{const changes=layoutChanges(layout.positions);if(changes.length)props.onSection({type:'applyLayout',changes,heights:layout.heights??g.heights??measuredHeights()})}}}
    else{const t=transform(g,e);const r=g.rect,target=g.kind==='move'?membershipDropTarget(view,{x:e.clientX,y:e.clientY},canvas.current!.getBoundingClientRect(),g.camera,g.ids,g.heights??{}):undefined;onTransform(g.ids,{x:r.x,y:r.y},t.delta,t.scale,undefined,measuredHeights(),undefined,undefined,target)}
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
  setSectionSelection(null);cancelFit();canvas.current?.focus({preventScroll:true})
  if(active!==p.id)setActive(null)
  if(armed&&armed.id!==p.id){onConnect(armed,endpointFor(p));onSelect([armed.kind==='placement'?armed.id:p.id,p.id]);setArmed(null);return}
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
   if(e.key==='Escape'){
    if(gesture.current||sectionGesture.current){
     gesture.current=null;sectionGesture.current=null;releasePointer();setMarquee(null);setSectionPreview(null);setPreview(null);setGuides([]);setWire(null);setMembership(null);setLayoutCue(null);e.preventDefault();e.stopPropagation();return
    }
    if(tablePopover){setTablePopover(null);e.preventDefault();e.stopPropagation();return}
    if(sectionIds.length){if(sectionPopover){setSectionPopover(false);e.preventDefault();e.stopPropagation();return}setLayoutCue(null);setSectionSelection(null);e.preventDefault();e.stopPropagation();return}if(active||armed||textMode||selected.length){e.preventDefault();e.stopPropagation();setActive(null);setArmed(null);setTextMode(false);if(!active){
     const p=view.placements.find(q=>selected.includes(q.id))
     if(inside&&p){
       const path=pathOf(p),parent=path[path.findIndex(g=>g.id===inside)-1]?.id??null
       setInside(parent);onSelect(selectionUnit(view.placements,p,parent))
     }else onSelect([])
   }canvas.current?.focus({preventScroll:true})}return}
   if(sectionSelection&&!editing&&['Delete','Backspace'].includes(e.key)){e.preventDefault();e.stopPropagation();const s=sections.find(s=>s.id===sectionSelection);if(s&&!sectionLocked(sections,s.id))props.onSectionActions(s.id,true);return}
   if(editing||(e.target as HTMLElement).closest('button')||e.metaKey||e.ctrlKey||document.querySelector('[role=dialog],dialog[open]'))return
   if(e.key===' '){e.preventDefault();setSpace(true);return}
   if(!e.altKey&&!e.shiftKey&&e.key.toLowerCase()==='f'){e.preventDefault();fitSelection();return}
   if(!e.altKey&&['+','=','-','0'].includes(e.key)){e.preventDefault();if(e.key==='0')onCamera(zoomAt(camera,toolCenter(),1));else zoom(e.key==='-'?1/1.2:1.2);return}
   if(e.key.toLowerCase()==='t'&&!e.altKey){e.preventDefault();setTextMode(v=>v?false:'text');setArmed(null);return}
   if(e.key==='Enter'&&!e.altKey){
    e.preventDefault()
    if(textMode){setTextMode(false);if(textMode==='text')addCenter();else props.onCapture(center(),textMode);return}
    const p=view.placements.find(p=>p.id===selected.at(-1))
    if(armed&&p&&p.id!==armed.id){onConnect(armed,endpointFor(p));onSelect([armed.kind==='placement'?armed.id:p.id,p.id]);setArmed(null);return}
    if(p)activate(p)
    return
   }
   if(e.key.toLowerCase()==='c'&&!e.altKey&&selected.length){e.preventDefault();const boxes=view.placements.filter(p=>selected.includes(p.id));if(selected.length===2&&boxes.length===2){onConnect(...projectConnection(createConnectionGraph(view),{kind:'placement',id:boxes[0].id},{kind:'placement',id:boxes[1].id}));setArmed(null)}else if(selected.length===1&&boxes[0])setArmed(endpointFor(boxes[0]));return}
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

 const position=(p:Placement)=>{const next=preview?.has(p.id)?{...p,...preview.get(p.id),...(preview.get(p.id)?.width!==undefined&&preview.get(p.id)?.width!==p.width?{widthMode:'manual' as const}:{})}:p;return protectedItem(p)&&!next.locked?{...next,locked:true}:next}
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
  const frames=(selection?selectedFrames:visibleSections).map(s=>({...s,height:s.collapsed?44:s.height}))
  if(!items.length&&!frames.length)return false
  const key=fitSelectionKey
  const calculate=()=>fitCamera([...items.map(projected),...frames],toolSize())
  const first=calculate(),needsMeasure=items.some(p=>!hidden(p)&&!measured(p))
  onCamera(first)
  // Fit can bring virtualized elements into view. Replace estimates with their
  // rendered bounds once, unless a later camera gesture or workspace edit intervenes.
  if(needsMeasure)fitTimer.current=setTimeout(()=>{
   fitTimer.current=null
   const current=cameraRef.current
   if(fitKeyRef.current!==key||latest.current.view!==view||Math.abs(current.x-first.x)>.01||Math.abs(current.y-first.y)>.01||Math.abs(current.scale-first.scale)>.00001)return
   measureMounted(current.scale)
   latest.current.onCamera(calculate())
  },120)
  return true
 }
 const projected=(p:Placement)=>{const s=hidden(p);return s?{...s,...sectionPreview?.get(s.id),height:Math.min(s.height,44)}:rect(p)}
 const createSection=()=>{const members=view.placements.filter(p=>selected.includes(p.id));if(!members.length)return;const r=bounds(members.map(rect));props.onSection({type:'createSection',workspaceId:view.id,title:'Section',exact:true,parentId:members.every(p=>p.sectionId===members[0].sectionId)?members[0].sectionId:null,geometry:{x:r.x-24,y:r.y-44,width:Math.max(260,r.width+48),height:Math.max(160,r.height+68)},ids:members.map(p=>p.id)});onSelect([])}
 // Q25: Fit alternates between selection and canvas without clearing the selection.
 const fitCandidate=()=>{const selection=[...sectionIds,...selected];return {selection,mode:nextFitMode({selection,previous:fitState})}}
 const fitSelection=()=>{const {selection,mode}=fitCandidate();if(fit(mode==='selection'&&selection.length>0))setFitState({mode,selection})}
 const fitLabel=()=>fitCandidate().mode==='selection'?'Fit selection':'Fit canvas'
 const canFit=()=>view.placements.some(p=>!hidden(p))||visibleSections.length>0
 const visibleEdge=(a:Point,b:Point)=>Math.max(a.x,b.x)*camera.scale+camera.x>=0&&Math.min(a.x,b.x)*camera.scale+camera.x<=size.w&&Math.max(a.y,b.y)*camera.scale+camera.y>=0&&Math.min(a.y,b.y)*camera.scale+camera.y<=size.h
 const selectedFrames=sections.filter(s=>sectionIds.includes(s.id)),selectedFrame=selectedFrames.length===1?selectedFrames[0]:undefined
 const selectedIds=new Set(selected)
 const selectedLocked=view.placements.filter(p=>selectedIds.has(p.id)).every(protectedItem)
 const currentGroup=(p:Placement)=>{const path=pathOf(p);return path[path.findIndex(g=>g.id===inside)+1]?.id}
 const endpointFor=(p:Placement):ConnectEndpoint=>{const group=currentGroup(p);return group?{id:group,kind:'group'}:p.sectionId&&!group?{id:p.sectionId,kind:'section'}:{id:p.id,kind:'placement'}}
 const endpointRect=(endpoint:ConnectEndpoint):Rect|undefined=>{
  if(endpoint.kind==='placement'){const p=view.placements.find(q=>q.id===endpoint.id);return p?rect(p):undefined}
  if(endpoint.kind==='group'){const members=view.placements.filter(p=>!hidden(p)&&pathOf(p).some(g=>g.id===endpoint.id));return members.length?bounds(members.map(rect)):undefined}
  const section=sections.find(q=>q.id===endpoint.id);return section?{...section,height:section.collapsed?44:section.height}:undefined
 }
 const groupBounds=[...new Set([...view.placements.filter(p=>(selectedIds.has(p.id)||hover===p.id)&&!hidden(p)).map(currentGroup).filter(Boolean),...(membership&&view.placements.some(p=>pathOf(p).some(g=>g.id===membership))?[membership]:[])])].map(id=>{
   const members=view.placements.filter(p=>pathOf(p).some(g=>g.id===id)&&!hidden(p))
   const resize=members.every(p=>selectedIds.has(p.id)&&!protectedItem(p))&&members.length===selected.length
   const shown=membership===id&&preview?[...members,...view.placements.filter(p=>preview.has(p.id)&&!members.some(q=>q.id===p.id))]:members
   return {id,...bounds(shown.map(p=>({...position(p),height:preview?.get(p.id)?.visibleHeight??height(p)}))),handle:resize?members[0]:null}
 })
 const hoverBox=hover&&view.placements.find(p=>p.id===hover)
 const selectedBoxes=view.placements.filter(p=>selectedIds.has(p.id)&&!hidden(p))
 const tableCandidate=selected.length===1&&selectedBoxes.length===1?selectedBoxes[0]:undefined
 const tableContent=tableCandidate&&readStructured(tableCandidate.content)
 const selectedTable=tableContent?.kind==='table'&&tableContent.format==='simple'?tableCandidate:undefined
 const tableOpen=!!selectedTable&&tablePopover?.id===selectedTable.id&&tablePopover.revisionId===selectedTable.revisionId&&!protectedItem(selectedTable)
 const groupUi=sectionIds.length?sectionStructuralSelection(view,sectionIds):structuralSelection(view,selected)
 const duplicateSelection=()=>{setActive(null);if(props.onSection(sectionIds.length?{type:'duplicateTargets',targets:sectionIds.map(id=>({kind:'section',id})),heights:measuredHeights()}:{type:'duplicateTargets',exact:true,targets:selected.map(id=>({kind:'placement',id})),heights:measuredHeights()})!==false)setLayoutCue(null)}
 const applyGroup=()=>{
  if(groupUi.disabled)return
  if(sectionIds.length)props.onSection(groupUi.kind==='group'?{type:'groupSections',ids:sectionIds}:{type:'deleteSection',id:sectionIds[0]})
  else props.onSection(groupUi.kind==='group'?{type:'group',ids:selected,exact:true}:{type:'ungroup',ids:selected})
 }


 const gapMeasurements=optionHeld&&!gesture.current&&hoverBox&&!hidden(hoverBox)?selectedBoxes.length&&!selectedIds.has(hoverBox.id)?measureGaps({id:'selection',...bounds(selectedBoxes.map(rect))},[rect(hoverBox)],false):measureGaps(rect(hoverBox),view.placements.filter(p=>p.id!==hoverBox.id&&!hidden(p)).map(rect)): []
 const incoming=membership&&preview?view.placements.filter(p=>preview.has(p.id)).map(p=>({...p,...preview.get(p.id),height:height(p)})):[]
 void boundsEpoch
 return <div className="workspace">
  <ContextMenu><ContextMenuTrigger render={<div ref={canvas} className={'canvas-viewport'+(zoomMode?' zoom-mode':'')+(space?' pan-mode':'')+(textMode?' text-mode':'')} tabIndex={0} onKeyDown={keyDown} onPointerDownCapture={e=>{if(textMode&&e.button===0&&!space&&!zoomMode){e.preventDefault();e.stopPropagation();const point=toWorld({x:e.clientX,y:e.clientY},canvas.current!.getBoundingClientRect(),camera);const mode=textMode;setTextMode(false);if(mode==='text')addAt(point);else props.onCapture({...point,width:260},mode);return}if(zoomMode&&e.button===0){e.stopPropagation();start(e,"zoom");return}if(space&&!(e.target as HTMLElement).closest('[contenteditable=true]')){e.stopPropagation();start(e,'pan')}}} aria-label="Infinite canvas" onDragOver={e=>{e.preventDefault();e.dataTransfer.dropEffect="copy"}} onDrop={e=>{e.preventDefault();props.onDropMaterial(e.dataTransfer,{...toWorld({x:e.clientX,y:e.clientY},canvas.current!.getBoundingClientRect(),camera),width:260})}} style={{backgroundImage:props.ui.gridVisible?undefined:'none',backgroundSize:Math.max(8,props.ui.gridSpacing*camera.scale)+'px '+Math.max(8,props.ui.gridSpacing*camera.scale)+'px',backgroundPosition:camera.x+'px '+camera.y+'px'}} onPointerDown={e=>{if(e.target===e.currentTarget||e.target instanceof HTMLElement&&e.target.classList.contains('world')){start(e,e.button===1||space?'pan':'marquee')}}} onPointerMove={move} onPointerUp={e=>end(e)} onPointerCancel={e=>end(e,true)} onDoubleClick={e=>{if(e.target===e.currentTarget||e.target instanceof HTMLElement&&e.target.classList.contains('world'))addAt(toWorld({x:e.clientX,y:e.clientY},canvas.current!.getBoundingClientRect(),camera))}}>
   {!view.placements.length&&<div className="canvas-hint"><Icon name={view.kind==='Universe'?'universe':'canvas'} size={27}/><strong>{view.name}</strong><span>Double-click anywhere to write.</span><span>Drag to select · Hold <kbd>Space</kbd> and drag to pan · Hold <kbd>Z</kbd> and drag to zoom · <kbd>F</kbd> to fit</span></div>}
   <div className="world" style={{transform:'translate('+camera.x+'px,'+camera.y+'px) scale('+camera.scale+')'}}>
    {visibleSections.map(base=>{const s={...base,...sectionPreview?.get(base.id),...(base.id===membership&&incoming.length?frame(incoming,base):{})},locked=sectionLocked(sections,s.id);return <div key={s.id} className={'canvas-section section-'+s.color+(membership===s.id?' section-target':'')+(sectionIds.includes(s.id)?' section-selected':'')} style={{left:s.x,top:s.y,width:s.width,height:s.collapsed?44:s.height}}> {(['top','right','bottom','left'] as const).map(side=><span key={side} className={'section-boundary '+side} aria-label={s.title+' '+side+' boundary'} onPointerDown={e=>startSection(e,base,'move')} onContextMenu={e=>{e.preventDefault();e.stopPropagation();setSectionSelection(s.id);onSelect([]);props.onSectionActions(s.id)}}/>)}<header className="canvas-section-header"><button aria-label={s.collapsed?'Expand '+s.title:'Collapse '+s.title} onClick={()=>{props.onSection({type:'updateSection',id:s.id,patch:{collapsed:!s.collapsed}});onSelect([]);setActive(null)}}>{s.collapsed?'▸':'▾'}</button><span className="section-title-handle" role="button" tabIndex={0} aria-label={s.title+" section"} aria-pressed={sectionIds.includes(s.id)} onKeyDown={e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();e.stopPropagation();onSelect([]);setActive(null);setSectionIds(e.shiftKey?(sectionIds.includes(s.id)?sectionIds.filter(id=>id!==s.id):[...sectionIds,s.id]):[s.id])}else if(e.key==="ContextMenu"||e.shiftKey&&e.key==="F10"){e.preventDefault();e.stopPropagation();onSelect([]);setSectionSelection(s.id);props.onSectionActions(s.id)}}} onPointerDown={e=>startSection(e,base,'move')} title={locked?"Locked section":"Drag to move section"}>{s.title}{locked?' · Locked':''}</span><button className="connect-handle section-connect" aria-label={'Connect section '+s.title} title="Connect this section" onClick={e=>{e.stopPropagation();setArmed({id:s.id,kind:'section'});onSelect([]);canvas.current?.focus()}}><Icon name="link" size={12}/></button></header>{sectionSelectionState({hasSelection:selected.length>0,sectionLocked:locked,collapsed:!!s.collapsed}).resizeVisible&&<button className="section-resize" aria-label={'Resize section '+s.title} title="Resize section" onPointerDown={e=>startSection(e,base,'resize')}/>}</div>})}
    <svg className="connections" aria-hidden="true"><defs><marker id="connection-arrow" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto-start-reverse"><path d="M 0 0 L 7 3.5 L 0 7 Z" className="connection-arrow"/></marker></defs>{view.connections.map(c=>{const pa=endpointRect({id:c.fromId,kind:c.fromKind??'placement'}),pb=endpointRect({id:c.toId,kind:c.toKind??'placement'});if(!pa||!pb)return null;const start=anchorPoint(pa,rectCenter(pb),c.fromAnchor),end=anchorPoint(pb,rectCenter(pa),c.toAnchor);return visibleEdge(start,end)?<g key={c.id}><path d={connectionPath(start,end,c.route)} markerEnd={c.direction&&c.direction!=='none'?'url(#connection-arrow)':undefined} markerStart={c.direction==='both'?'url(#connection-arrow)':undefined}><title>{c.label||c.explanation||"Connection"}</title></path>{c.label&&<text className="edge-label" x={(start.x+end.x)/2} y={(start.y+end.y)/2-6} textAnchor="middle">{c.label}</text>}</g>:null})}{wire&&<path className="connection-preview" d={connectionPath(wire.from,wire.to)}/>}</svg>
    {groupBounds.map(g=><div key={g.id} className={'group-outline'+(membership===g.id?' section-target':'')} style={{left:g.x-6,top:g.y-6,width:g.width+12,height:g.height+12}}>
     {g.handle&&<button className="resize-handle" aria-label="Resize group" style={{pointerEvents:'auto',opacity:1,cursor:'nwse-resize'}} onPointerDown={e=>{e.stopPropagation();start(e,'resize',g.handle!)}}/>}
     <button className="connect-handle container-connect" aria-label="Connect this group" title="Connect this group" onClick={e=>{e.stopPropagation();setArmed({id:g.id,kind:'group'});onSelect([]);canvas.current?.focus()}}><Icon name="link" size={13}/></button>
    </div>)}
    {visible.map(base=>{const p=position(base),ids=contextIds(p);return <TextBox typography={typography} externalLinks={props.ui.general.externalLinks} hideResize={!!p.groupId&&ids.length>1} layoutKey={layoutKey(p)} connectionTarget={wire?.target===p.id} draggableBody={!armed} containerMember={!!(p.groupId||p.sectionId)} key={p.id} placement={p} workspaces={workspaces} active={active===p.id} selected={selected.includes(p.id)} onContextSelect={()=>{if(active!==p.id){setActive(null);onSelect(contextIds(p))}}} contextIds={contextIds(p)} formattingEditor={active===p.id?editor:null} contextLocked={selectedIds.has(p.id)?selectedLocked:protectedItem(p)} contextProtected={selectedIds.has(p.id)?selectedBoxes.some(protectedItem):protectedItem(p)} contextNeighbors={view.connections.filter(c=>(selected.includes(p.id)?selected:[p.id]).some(id=>id===c.fromId||id===c.toId)).flatMap(c=>{const ids=selected.includes(p.id)?selected:[p.id],neighbor=view.placements.find(q=>q.id===(ids.includes(c.fromId)?c.toId:c.fromId));return neighbor?[{id:c.id,label:c.label||c.explanation||documentText(neighbor.content).slice(0,60)||'Connected element',focus:()=>{const r=rect(neighbor);onCamera({...camera,x:size.w/2-(r.x+r.width/2)*camera.scale,y:size.h/2-(r.y+r.height/2)*camera.scale});onSelect([neighbor.id])}}]:[]})} onContextCommand={props.onSection} onContext={()=>{setActive(null);onSelect(selected.includes(p.id)?selected:[p.id]);props.onActions()}} onHover={setHover} onSelect={(multi,direct)=>selectBox(p,multi,direct)} onActivate={()=>activate(p)} onDrag={(e,k)=>start(e,k,p)} onArm={()=>{onSelect([p.id]);setArmed(endpointFor(p));canvas.current?.focus()}} onEdit={editWithReflow} onMention={onMention} onPreview={onPreview} editorRef={setEditor} onRefresh={props.onRefresh}/>})}
    {!!gapMeasurements.length&&<svg className="measurement-overlay" data-measurement aria-label="World-unit distance measurements">{gapMeasurements.map((m,i)=><g key={i}><line x1={m.from.x} y1={m.from.y} x2={m.to.x} y2={m.to.y} strokeWidth={1/camera.scale}/><text x={(m.from.x+m.to.x)/2} y={(m.from.y+m.to.y)/2-5/camera.scale} fontSize={12/camera.scale} textAnchor="middle">{Math.round(m.distance)}</text></g>)}</svg>}
    {layoutCue?.mode==='swap'&&layoutCue.moving&&<div className={'layout-drop-target'+(layoutCue.blocked?' blocked':'')} style={{left:layoutCue.moving.x,top:layoutCue.moving.y,width:layoutCue.moving.width,height:layoutCue.moving.height}}/>}
    {layoutCue?.target&&<div className={'layout-drop-target'+(layoutCue.blocked?' blocked':'')+(layoutCue.mode!=='swap'?' insertion':'')} style={{left:layoutCue.target.x+(layoutCue.mode==='after'&&layoutCue.axis==='x'?layoutCue.target.width:0),top:layoutCue.target.y+(layoutCue.mode==='after'&&layoutCue.axis==='y'?layoutCue.target.height:0),width:layoutCue.mode!=='swap'&&layoutCue.axis==='x'?2/camera.scale:layoutCue.target.width,height:layoutCue.mode!=='swap'&&layoutCue.axis==='y'?2/camera.scale:layoutCue.target.height}}/>}
   </div>
   {layoutCue?<div className="canvas-mode" role="status">{layoutCue.text}</div>:null}
   {guides.map(g=><div key={g.axis} className={'snap-guide '+g.axis} style={g.axis==='x'?{left:g.at*camera.scale+camera.x}:{top:g.at*camera.scale+camera.y}}/>)}
   {marquee&&<div className="marquee" style={{left:marquee.x,top:marquee.y,width:marquee.width,height:marquee.height}}/>}
  </div>}/><ContextMenuPopup aria-label="Canvas actions">
   <ContextMenuItem disabled={!canFit()} onClick={()=>fitSelection()}>{fitLabel()}</ContextMenuItem>{(selected.length>0||sectionIds.length>0)&&<ContextMenuItem disabled={groupUi.disabled} onClick={applyGroup}>{groupUi.label}</ContextMenuItem>}{(selected.length>0||sectionIds.length>0)&&<ContextMenuItem onClick={duplicateSelection}><CopyIcon/>Duplicate</ContextMenuItem>}
   <ContextMenuItem onClick={()=>zoom(1.2)}>Zoom in</ContextMenuItem><ContextMenuItem onClick={()=>zoom(1/1.2)}>Zoom out</ContextMenuItem>
   <ContextMenuItem onClick={()=>onCamera(zoomAt(camera,toolCenter(),1))}>Reset zoom</ContextMenuItem>
   <ContextMenuItem onClick={()=>onCamera({...toolCenter(),scale:camera.scale})}>Return to origin</ContextMenuItem>
   <ContextMenuSeparator/><ContextMenuItem onClick={()=>props.onPull(center())}>Pull</ContextMenuItem><ContextMenuItem onClick={props.onBranch}>Branch</ContextMenuItem>
  </ContextMenuPopup></ContextMenu>
  {(armed||textMode)&&<div className="canvas-mode" role="status">{armed?'Choose a connection target (arrows + Enter or click). Esc to cancel.':'Click to place '+textMode+', or press Enter to place at the center. Esc to cancel.'}</div>}
  {props.renderDetails?.(<div data-slot="canvas-tools" className="flex flex-col" role="group" aria-label="Canvas tools">
   <ThreadDetailsSection headingId="details-arrange" title="Arrange" showHeading={false}><div className="flex flex-col">
    <ThreadDetailsControl data-slot="thread-details-control" disabled={!canFit()} onClick={()=>fitSelection()} title={fitLabel()} aria-label={fitLabel()}><ScanIcon/> {fitLabel()}</ThreadDetailsControl>
    <Menu><MenuTrigger render={<ThreadDetailsControl data-slot="thread-details-control" aria-label="Add"/>}><PlusIcon/>Add<ChevronDownIcon className="ms-auto size-3"/></MenuTrigger><MenuPopup align="end"><MenuItem onClick={()=>{setTextMode('text');canvas.current?.focus()}}><TypeIcon/>Text</MenuItem><MenuItem onClick={()=>{setTextMode('image');canvas.current?.focus()}}><ImagePlusIcon/>Image</MenuItem><MenuItem onClick={()=>{setTextMode('link');canvas.current?.focus()}}><Link2Icon/>Hyperlink</MenuItem></MenuPopup></Menu>
    <ThreadDetailsControl data-slot="thread-details-control" disabled={groupUi.disabled} title={groupUi.reason} onClick={applyGroup}><GroupIcon/>{groupUi.label}</ThreadDetailsControl>
    {selectedFrame?<div className={THREAD_DETAILS_PANEL_SPLIT_GROUP_CLASS}>
      <ThreadDetailsControl data-slot="thread-details-control" part="primary" title="Selected section" onClick={()=>fitSelection()}><SquareDashedIcon/><span className="truncate">Section · {selectedFrame.title}</span></ThreadDetailsControl>
      <span aria-hidden className={THREAD_DETAILS_PANEL_SPLIT_SEPARATOR_CLASS}/>
      <Popover open={sectionPopover} onOpenChange={setSectionPopover}><PopoverTrigger render={<ThreadDetailsControl data-slot="section-gear" part="secondary" aria-label={'Section settings for '+selectedFrame.title} title={sectionGear({collapsed:selectedFrame.collapsed,locked:sectionLocked(sections,selectedFrame.id)}).label}/>}><SettingsIcon/></PopoverTrigger><PopoverPopup aria-label="Section settings" width="md" align="end" side="left" className="max-h-[80vh] overflow-auto"><SectionActionFields key={selectedFrame.id} section={selectedFrame} view={view} onClose={()=>setSectionPopover(false)} onCommand={c=>{props.onSection(c);setSectionPopover(false)}}/></PopoverPopup></Popover>
    </div>:<ThreadDetailsControl data-slot="thread-details-control" title="Create section" disabled={!selected.length||selectedBoxes.some(protectedItem)} onClick={createSection}><SquareDashedIcon/>Section</ThreadDetailsControl>}
    {selectedTable&&tableContent?.kind==='table'?<div className={THREAD_DETAILS_PANEL_SPLIT_GROUP_CLASS}>
      <ThreadDetailsControl part="primary" disabled={protectedItem(selectedTable)} onClick={()=>{setInside(pathOf(selectedTable).at(-1)?.id??null);onSelect([selectedTable.id]);setActive(selectedTable.id);requestAnimationFrame(()=>{const el=[...document.querySelectorAll<HTMLElement>('[data-box-id]')].find(el=>el.dataset.boxId===selectedTable.id);el?.querySelector<HTMLTextAreaElement>('textarea')?.focus()})}}><Table2Icon/>Table · {tableContent.rows.length} × {tableContent.widths.length}</ThreadDetailsControl>
      <span aria-hidden className={THREAD_DETAILS_PANEL_SPLIT_SEPARATOR_CLASS}/>
      <Popover open={tableOpen} onOpenChange={open=>setTablePopover(open?selectedTable:null)}><PopoverTrigger render={<ThreadDetailsControl part="secondary" aria-label="Table settings" disabled={protectedItem(selectedTable)}/>}><SettingsIcon/></PopoverTrigger><PopoverPopup aria-label="Table settings" width="sm" side="left" align="end">{tableOpen&&tablePopover&&<TableSettings key={tablePopover.revisionId} placement={tablePopover} onClose={()=>setTablePopover(null)} onSave={table=>props.onSection({type:'edit',id:tablePopover.id,content:structuredDocument(table),expectedRevisionId:tablePopover.revisionId})} onDelete={()=>props.onSection({type:'trash',ids:[tablePopover.id]})}/>}</PopoverPopup></Popover>
    </div>:<ThreadDetailsControl disabled={!props.onCreateTable} onClick={props.onCreateTable}><Table2Icon/>Table</ThreadDetailsControl>}
    {!sectionIds.length&&<TextRoleControl key={fitSelectionKey} placements={selectedBoxes} disabled={selectedBoxes.some(protectedItem)} onCommand={c=>{const before=measuredHeights();return props.onSection(c.type==='setTextRole'&&Object.keys(before).length?{...c,measurement:{before,after:{}}}:c)}}/>}
   </div></ThreadDetailsSection>
   <ThreadDetailsSection headingId="details-lineage" title="Lineage" showHeading={false}><div className="flex flex-col">
    <ThreadDetailsControl data-slot="thread-details-control" disabled={selectedBoxes.length!==1||!selectedBoxes[0]?.originWorkspaceId} onClick={()=>{const id=selectedBoxes[0]?.originWorkspaceId;if(id)props.onOwnership?.(id,selectedBoxes[0].originId)}}><Link2Icon/><span className="truncate">Ownership{selectedBoxes.length===1?' · '+(workspaces.find(w=>w.id===selectedBoxes[0].originWorkspaceId)?.name??'Original'):''}</span></ThreadDetailsControl>
    <ThreadDetailsControl data-slot="thread-details-control" onClick={props.onBranch}><GitBranchIcon/>Branch</ThreadDetailsControl>
    <ThreadDetailsControl data-slot="thread-details-control" disabled={!selected.length} onClick={props.onPush}><ArrowUpRightIcon/>Push</ThreadDetailsControl>
   </div></ThreadDetailsSection>
   <ThreadDetailsSection headingId="details-protection" title="Protection" showHeading={false}><div className="flex flex-col">
    <ThreadDetailsControl data-slot="thread-details-control" disabled={!selected.length&&!selectedFrame} onClick={()=>selectedFrame?props.onSection({type:'updateSection',id:selectedFrame.id,patch:{locked:!selectedFrame.locked}}):props.onSection({type:'flags',ids:selected,patch:{locked:!selectedLocked}})}>{(selectedFrame?.locked||selectedLocked&&selected.length)?<LockOpenIcon/>:<LockIcon/>}{(selectedFrame?.locked||selectedLocked&&selected.length)?'Unlock':'Lock'}</ThreadDetailsControl>
    <ThreadDetailsControl data-slot="thread-details-control" disabled={!selected.length&&!sectionIds.length} onClick={duplicateSelection}><CopyIcon/>Duplicate</ThreadDetailsControl>
    <ThreadDetailsControl data-slot="thread-details-control" tone="destructive" disabled={selectedFrame?sectionLocked(sections,selectedFrame.id):!selected.length||selectedBoxes.some(protectedItem)} onClick={()=>selectedFrame?props.onSectionActions(selectedFrame.id,true):props.onSection({type:'trash',ids:selected})}><Trash2Icon/>Delete</ThreadDetailsControl>
   </div></ThreadDetailsSection>
  </div>)}
 </div>
}
