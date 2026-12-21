import {useEffect,useRef,useState,type PointerEvent} from 'react'
import type {Editor} from '@tiptap/react'
import type {Camera,Point} from './camera'
import {toWorld,zoomAt,fitCamera} from './camera'
import {textDocument,type Document,type Geometry,type Placement,type Reference,type WorkspaceView,type Workspace as W} from '../core/types'
import {TextBox} from './TextBox'
import {Icon} from './Icon'
type Props={view:WorkspaceView;workspaces:W[];camera:Camera;onCamera:(c:Camera)=>void;onAdd:(g:Geometry,doc:Document)=>Placement|undefined;onEdit:(id:string,content:Document)=>void;onArrange:(id:string,g:Partial<Geometry>)=>void;onPreview:(r:Reference)=>void;onMention:(insert:(w:W|null)=>void)=>void;onSelect:(ids:string[])=>void;selected:string[];onPull:(g:Geometry)=>void;onPush:()=>void;onActions:()=>void;onCapture:(g:Geometry)=>void;onDropMaterial:(data:DataTransfer,g:Geometry)=>void;onRefresh:()=>void}
type Gesture={kind:'pan'|'move'|'resize'|'marquee';start:Point;camera:Camera;box?:Placement}
export function Workspace(props:Props){
 const {view,workspaces,camera,onCamera,onAdd,onEdit,onArrange,onPreview,onMention,selected,onSelect}=props
 const canvas=useRef<HTMLDivElement>(null),gesture=useRef<Gesture|null>(null)
 const heights=useRef(new Map<string,{width:number;height:number}>()),[boundsEpoch,setBoundsEpoch]=useState(0),[marquee,setMarquee]=useState<{x:number;y:number;width:number;height:number}|null>(null)
 const height=(p:Placement)=>{const m=heights.current.get(p.id);return m&&m.width===p.width?m.height:p.kind==='image'?Math.max(200,p.width*2):Math.max(80,JSON.stringify(p.content).length*2)}
 const [active,setActive]=useState<string|null>(null),[preview,setPreview]=useState<{id:string;geometry:Partial<Geometry>}|null>(null),[size,setSize]=useState({w:1200,h:800}),[editor,setEditor]=useState<Editor|null>(null)
 const latest=useRef(props);latest.current=props
 const cameraRef=useRef(camera);cameraRef.current=camera
 useEffect(()=>{const el=canvas.current!;const observer=new ResizeObserver(entries=>{const r=entries[0].contentRect;setSize({w:r.width,h:r.height})});observer.observe(el);return ()=>observer.disconnect()},[])
 useEffect(()=>{
   const el=canvas.current!
   const wheel=(e:WheelEvent)=>{
    if((e.target as HTMLElement).closest('.text-editor')&&!e.metaKey&&!e.ctrlKey)return
    e.preventDefault();const current=cameraRef.current
    if(e.metaKey||e.ctrlKey){const b=el.getBoundingClientRect();latest.current.onCamera(zoomAt(current,{x:e.clientX-b.left,y:e.clientY-b.top},current.scale*Math.exp(-e.deltaY*.003)))}
    else latest.current.onCamera({...current,x:current.x-e.deltaX,y:current.y-e.deltaY})
   }
   el.addEventListener('wheel',wheel,{passive:false});return ()=>el.removeEventListener('wheel',wheel)
 },[])
 useEffect(()=>{
  const el=canvas.current!;let frame=0
  const observer=new ResizeObserver(entries=>{let changed=false;for(const entry of entries){const node=entry.target as HTMLElement,id=node.dataset.boxId;if(!id)continue;const width=node.offsetWidth,h=node.offsetHeight,old=heights.current.get(id);if(!old||old.width!==width||old.height!==h){heights.current.set(id,{width,height:h});changed=true}}if(changed){cancelAnimationFrame(frame);frame=requestAnimationFrame(()=>setBoundsEpoch(v=>v+1))}})
  const scan=()=>{observer.disconnect();el.querySelectorAll('[data-box-id]').forEach(n=>observer.observe(n))}
  scan();const mo=new MutationObserver(scan);mo.observe(el.querySelector('.world')!,{childList:true});return()=>{mo.disconnect();observer.disconnect();cancelAnimationFrame(frame)}
 },[])
 useEffect(()=>{if(active&&!view.placements.some(p=>p.id===active))setActive(null)},[view.placements,active])
 const start=(e:PointerEvent,kind:Gesture['kind'],box?:Placement)=>{
   if(e.button!==0&&e.button!==1)return
   e.preventDefault();canvas.current?.focus({preventScroll:true});if(kind==='pan'||kind==='marquee'){setActive(null);onSelect([])}
   else if(box){setActive(null);onSelect([box.id])}
   gesture.current={kind,start:{x:e.clientX,y:e.clientY},camera,box};canvas.current?.setPointerCapture(e.pointerId)
 }
 const move=(e:PointerEvent)=>{
   const g=gesture.current;if(!g)return
   const dx=e.clientX-g.start.x,dy=e.clientY-g.start.y
   if(g.kind==='marquee'){const b=canvas.current!.getBoundingClientRect();setMarquee({x:Math.min(g.start.x,e.clientX)-b.left,y:Math.min(g.start.y,e.clientY)-b.top,width:Math.abs(dx),height:Math.abs(dy)})}
   else if(g.kind==='pan')onCamera({...g.camera,x:g.camera.x+dx,y:g.camera.y+dy})
   else if(g.box)setPreview({id:g.box.id,geometry:g.kind==='move'?{x:g.box.x+dx/g.camera.scale,y:g.box.y+dy/g.camera.scale}:{width:Math.max(80,g.box.width+dx/g.camera.scale)}})
 }
 const end=(e:PointerEvent,cancel=false)=>{
   const g=gesture.current;if(!g)return;gesture.current=null
   if(canvas.current?.hasPointerCapture(e.pointerId))canvas.current.releasePointerCapture(e.pointerId)
   if(!cancel&&g.kind==='marquee'){
    const b=canvas.current!.getBoundingClientRect(),a=toWorld(g.start,b,g.camera),z=toWorld({x:e.clientX,y:e.clientY},b,g.camera),left=Math.min(a.x,z.x),top=Math.min(a.y,z.y),right=Math.max(a.x,z.x),bottom=Math.max(a.y,z.y)
    onSelect(view.placements.filter(p=>p.x<right&&p.x+p.width>left&&p.y<bottom&&p.y+height(p)>top).map(p=>p.id))
   }
   setMarquee(null)
   if(!cancel&&g.box){const dx=(e.clientX-g.start.x)/g.camera.scale,dy=(e.clientY-g.start.y)/g.camera.scale
     if(Math.abs(dx)+Math.abs(dy)>.5)onArrange(g.box.id,g.kind==='move'?{x:g.box.x+dx,y:g.box.y+dy}:{width:Math.max(80,g.box.width+dx)})
   }
   setPreview(null)
 }
 const addAt=(point:Point)=>{
   const p=onAdd({...point,width:260},textDocument(''))
   if(p){onSelect([p.id]);setActive(p.id)}
 }
 const center=()=>({x:(size.w/2-camera.x)/camera.scale-130,y:(size.h/2-camera.y)/camera.scale-25,width:260})
 const addCenter=()=>addAt(center())
 const position=(p:Placement)=>preview?.id===p.id?{...p,...preview.geometry}:p
 const visible=view.placements.filter(p=>{
   if(selected.includes(p.id)||p.id===active)return true
   const x=p.x*camera.scale+camera.x,y=p.y*camera.scale+camera.y
   // Conservative vertical culling: multiline documents may extend beyond their estimated height.
   const h=height(p)*camera.scale
   return x+p.width*camera.scale>-200&&x<size.w+200&&y+h>-200&&y<size.h+200
 })
 const selectedBox=active?view.placements.find(p=>p.id===active):null
 const toolbarPoint=selectedBox?{x:Math.max(12,Math.min(size.w-152,selectedBox.x*camera.scale+camera.x)),y:Math.max(8,Math.min(size.h-90,selectedBox.y*camera.scale+camera.y-64))}:null
 const zoom=(factor:number)=>onCamera(zoomAt(camera,{x:size.w/2,y:size.h/2},camera.scale*factor))
 const byId=new Map(view.placements.map(p=>[p.id,position(p)]))
 const fit=(selection=false)=>onCamera(fitCamera(view.placements.filter(p=>!selection||selected.includes(p.id)).map(p=>({...p,height:height(p)})),size))
 const edge=(a:Placement,b:Placement)=>{const ac={x:a.x+a.width/2,y:a.y+height(a)/2},bc={x:b.x+b.width/2,y:b.y+height(b)/2};const dx=bc.x-ac.x,dy=bc.y-ac.y;const endpoint=(p:Placement,c:Point,dx:number,dy:number)=>{const t=1/Math.max(Math.abs(dx)/(p.width/2),Math.abs(dy)/(height(p)/2),.00001);return {x:c.x+dx*t,y:c.y+dy*t}};return [endpoint(a,ac,dx,dy),endpoint(b,bc,-dx,-dy)]}
 const visibleEdge=(a:Point,b:Point)=>Math.max(a.x,b.x)*camera.scale+camera.x>=0&&Math.min(a.x,b.x)*camera.scale+camera.x<=size.w&&Math.max(a.y,b.y)*camera.scale+camera.y>=0&&Math.min(a.y,b.y)*camera.scale+camera.y<=size.h
 const groupBounds=[...new Set(view.placements.filter(p=>selected.includes(p.id)&&p.groupId).map(p=>p.groupId))].map(id=>{const members=view.placements.filter(p=>p.groupId===id),x=Math.min(...members.map(p=>p.x)),y=Math.min(...members.map(p=>p.y));return {id,x,y,width:Math.max(...members.map(p=>p.x+p.width))-x,height:Math.max(...members.map(p=>p.y+height(p)))-y}})
 void boundsEpoch
 return <div className="workspace">
  <div ref={canvas} className="canvas-viewport" tabIndex={0} aria-label="Infinite canvas" onDragOver={e=>{e.preventDefault();e.dataTransfer.dropEffect="copy"}} onDrop={e=>{e.preventDefault();props.onDropMaterial(e.dataTransfer,{...toWorld({x:e.clientX,y:e.clientY},canvas.current!.getBoundingClientRect(),camera),width:260})}} style={{backgroundSize:Math.max(8,24*camera.scale)+'px '+Math.max(8,24*camera.scale)+'px',backgroundPosition:camera.x+'px '+camera.y+'px'}} onPointerDown={e=>{if(e.target===e.currentTarget||e.target instanceof HTMLElement&&e.target.classList.contains('world'))start(e,e.shiftKey?'marquee':'pan')}} onPointerMove={move} onPointerUp={e=>end(e)} onPointerCancel={e=>end(e,true)} onDoubleClick={e=>{if(e.target===e.currentTarget||e.target instanceof HTMLElement&&e.target.classList.contains('world'))addAt(toWorld({x:e.clientX,y:e.clientY},canvas.current!.getBoundingClientRect(),camera))}}>
   {!view.placements.length&&<div className="canvas-hint"><Icon name={view.kind==='Universe'?'universe':'canvas'} size={27}/><strong>{view.name}</strong><span>Double-click anywhere to write.</span><span>Drag empty space to pan · pinch to zoom</span></div>}
   <div className="world" style={{transform:'translate('+camera.x+'px,'+camera.y+'px) scale('+camera.scale+')'}}>
    <svg className="connections" aria-hidden="true">{view.connections.map(c=>{const a=byId.get(c.fromId),b=byId.get(c.toId);if(!a||!b)return null;const [start,end]=edge(a,b);return visibleEdge(start,end)?<line key={c.id} x1={start.x} y1={start.y} x2={end.x} y2={end.y}><title>{c.explanation||"Connection"}</title></line>:null})}</svg>
    {groupBounds.map(g=><div key={g.id} className="group-outline" style={{left:g.x-6,top:g.y-6,width:g.width+12,height:g.height+12}}/>)}
    {visible.map(base=>{const p=position(base);return <TextBox key={p.id} placement={p} workspaces={workspaces} active={active===p.id} selected={selected.includes(p.id)} onContext={()=>{setActive(null);onSelect(selected.includes(p.id)?selected:[p.id]);props.onActions()}} onSelect={multi=>{canvas.current?.focus({preventScroll:true});if(active!==p.id)setActive(null);onSelect(multi?(selected.includes(p.id)?selected.filter(id=>id!==p.id):[...selected,p.id]):[p.id])}} onActivate={()=>{onSelect([p.id]);setActive(p.id)}} onDrag={(e,k)=>start(e,k,p)} onEdit={onEdit} onMention={onMention} onPreview={onPreview} editorRef={setEditor} onRefresh={props.onRefresh}/>})}
   </div>
   {marquee&&<div className="marquee" style={{left:marquee.x,top:marquee.y,width:marquee.width,height:marquee.height}}/>}
  </div>
  {editor&&active&&<div className="format-toolbar" style={toolbarPoint?{left:toolbarPoint.x,top:toolbarPoint.y}:undefined} onMouseDown={e=>e.preventDefault()}><button title="Bold" onClick={()=>editor.chain().focus().toggleBold().run()}><b>B</b></button><button title="Italic" onClick={()=>editor.chain().focus().toggleItalic().run()}><i>I</i></button><button title="Underline" onClick={()=>editor.chain().focus().toggleUnderline().run()}><u>U</u></button><button title="Strikethrough" onClick={()=>editor.chain().focus().toggleStrike().run()}><s>S</s></button></div>}
  <div className="canvas-controls"><button title="Fit all" aria-label="Fit all" onClick={()=>fit()}>Fit</button>{selected.length>0&&<button title="Fit selection" onClick={()=>fit(true)}>Selection</button>}<button title="Return to origin" aria-label="Return to origin" onClick={()=>onCamera({x:size.w/2,y:size.h/2,scale:camera.scale})}>Origin</button><div className="divider"/><button title="Capture image or link" onClick={()=>props.onCapture(center())}><Icon name="capture"/><span>Capture</span></button>{selected.length>0&&<button title="Material actions" onClick={props.onActions}>Actions</button>}<button onClick={()=>props.onPull(center())} title="Pull material"><Icon name="link"/><span>Pull</span></button>{selected.length>0&&<button onClick={props.onPush} title="Push selected material"><Icon name="arrow"/><span>Push</span></button>}<div className="divider"/><button className="icon-button" onClick={addCenter} title="Add text" aria-label="Add text"><Icon name="text"/></button><div className="divider"/><button className="icon-button" onClick={()=>zoom(1/1.2)} aria-label="Zoom out" title="Zoom out"><Icon name="zoomOut"/></button><button className="zoom-value" title="Reset zoom" onClick={()=>onCamera(zoomAt(camera,{x:size.w/2,y:size.h/2},1))}>{Math.round(camera.scale*100)}%</button><button className="icon-button" onClick={()=>zoom(1.2)} aria-label="Zoom in" title="Zoom in"><Icon name="zoomIn"/></button></div>
 </div>
}
