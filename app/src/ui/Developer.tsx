import React,{useState,useRef} from 'react'
import {createRoot} from 'react-dom/client'
import {crop,hit,shortcut,type Box,type Part,type Note} from '../developer'
import {snapshot} from './developerTargets'
import './developer.css'
import {PortalContainerContext} from './t3/portal-container'
import {CatalogueInspector} from './t3/CatalogueInspector'

type Frame={image:HTMLImageElement;parts:Part[];width:number;height:number;state:string}
function screenshot(f:Frame,target:Box,area:Box){
 const canvas=document.createElement('canvas')
 canvas.width=area.width
 canvas.height=area.height
 const ctx=canvas.getContext('2d')!
 ctx.drawImage(f.image,-area.x,-area.y,f.width,f.height)
 ctx.strokeStyle='#ff5126'
 ctx.strokeRect(target.x-area.x+.5,target.y-area.y+.5,target.width-1,target.height-1)
 return canvas.toDataURL()
}
async function reference(file:File){
 if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>16_000_000)throw Error()
 const image=await createImageBitmap(file)
 const canvas=document.createElement('canvas')
 const scale=Math.min(1,2048/Math.max(image.width,image.height))
 canvas.width=Math.ceil(image.width*scale)
 canvas.height=Math.ceil(image.height*scale)
 canvas.getContext('2d')!.drawImage(image,0,0,canvas.width,canvas.height)
 image.close()
 return canvas.toDataURL()
}

function Developer({frame:f,initial,close}:{frame:Frame;initial:Note[];close:()=>void}){
 const [notes,setNotes]=useState(initial),[index,select]=useState(-1)
 const [showCatalogue,setShowCatalogue]=useState(false)
 const [parts,setParts]=useState<Part[]>([]),[part,setPart]=useState(0)
 const [scope,setScope]=useState('Target'),[selection,review]=useState<(Note|null)[]|null>(null)
 const [ruler,measure]=useState(false)
 const start=useRef<{x:number;y:number}|null>(null)
 const [status,message]=useState(''),[busy,lock]=useState(false)
 const pending=useRef(Promise.resolve(true))
 const target=parts[part],note=notes[index]
 const panel=parts.find(p=>p.kind==='Panel')
 const area=target&&(scope==='Window'?{x:0,y:0,width:f.width,height:f.height}:scope==='Panel'&&panel?panel.box:crop(target.box,f.width,f.height,scope==='Region'?48:0))
 function save(next:Note[]){
  setNotes(next)
  message('Saving locally…')
  // Skip superseded edits while an earlier disk write is still in flight.
  const task:Promise<boolean>=pending.current.then(async()=>{
   if(task===pending.current)await window.ll3nn.saveDrafts(next)
   return true
  }).catch(()=>false)
  pending.current=task
  void task.then(ok=>{if(task===pending.current)message(ok?'Saved locally':'Save failed. Reduce images or discard a draft.')})
 }
 function edit(change:Partial<Note>){
  save(notes.map((n,i)=>i===index?{...n,...change}:n))
 }
 function choose(i:number){
  select(i);setParts([]);review(null);measure(false)
 }
 function pick(x:number,y:number){
  if(selection||busy||ruler)return
  const found=hit(f.parts,x,y)
  const unique=found.filter((p,i)=>found.findIndex(q=>q.kind===p.kind&&JSON.stringify(p.box)===JSON.stringify(q.box))===i)
  setParts(unique);setPart(0);setScope('Target');select(-1)
  message(unique.length?'':'Choose a control or canvas part.')
 }
 async function exit(){
  lock(true)
  if(await pending.current||confirm('Local save failed. Exit and lose unsaved edits?'))close()
  else {message('Unsaved changes. Edit or discard to retry.');lock(false)}
 }
 async function send(){
  if(!selection)return
  lock(true)
  try{
   await pending.current
   const folder=await window.ll3nn.exportNotes(selection.filter((n):n is Note=>!!n))
   message(folder?'Exported to '+folder:'Export cancelled')
  }catch{message('Export failed. Check the destination and available space.')}
  finally{lock(false)}
 }
 return <>
  <main>{showCatalogue?<CatalogueInspector/>:<div className="dev-frame" style={{cursor:ruler?'ew-resize':'crosshair'}} onPointerDown={e=>{
   if(!ruler||busy)return
   start.current={x:e.clientX,y:e.clientY}
   e.currentTarget.setPointerCapture(e.pointerId)
  }} onPointerCancel={()=>{start.current=null}} onPointerUp={e=>{
   if(!ruler||busy||!start.current)return
   const r=e.currentTarget.getBoundingClientRect()
   const dx=(e.clientX-start.current.x)*f.width/r.width,dy=(e.clientY-start.current.y)*f.height/r.height
   start.current=null
   edit({measurement:[note.measurement,Math.hypot(dx,dy).toFixed(1)+' CSS px (Δx '+dx.toFixed(1)+', Δy '+dy.toFixed(1)+')'].filter(Boolean).join('\n')})
  }} onClick={e=>{
   const r=e.currentTarget.getBoundingClientRect()
   pick((e.clientX-r.x)*f.width/r.width,(e.clientY-r.y)*f.height/r.height)
  }}>
   <img draggable={false} src={f.image.src} alt="Frozen interface"/>
   {target&&<i style={{left:target.box.x/f.width*100+'%',top:target.box.y/f.height*100+'%',width:target.box.width/f.width*100+'%',height:target.box.height/f.height*100+'%'}}/>}
  </div>}</main>
  <aside>
   <header><strong>Developer mode</strong><button disabled={busy} onClick={exit}>Exit</button></header>
   <small role="status">{status}</small>
   <button type="button" aria-expanded={showCatalogue} disabled={busy||!!selection} onClick={()=>setShowCatalogue(v=>!v)}>{showCatalogue?"Hide source catalogue":"Inspect T3 source catalogue"}</button>
   {showCatalogue&&<p>Prototype workspace. Exit the catalogue to continue annotating the frozen interface. No specimen writes to your library.</p>}
   <fieldset disabled={busy}>
   {selection?<><h3>Review export</h3>
    <p>Only the text and images below will be written to the folder you choose. Check for private details.</p>
    {selection.map((preview,id)=>{
     const update=(value:Note|null)=>review(selection.map((n,i)=>i===id?value:n))
     if(!preview)return <button key={id} disabled={!notes[id].target.trim()} onClick={()=>update(notes[id])}>Include draft {id+1}</button>
     return <section key={id}>
    <strong>{id+1} · {preview.target}</strong>
    <p>{preview.box.width} × {preview.box.height} at {preview.box.x}, {preview.box.y} CSS px</p>
    {(['state','steps','comment','measurement'] as const).map(k=>preview[k]&&<div key={k}><p>{k} · {preview[k]}</p><button onClick={()=>update({...preview,[k]:''})}>Exclude {k}</button></div>)}
    {preview.image&&<><img src={preview.image} alt="Selected screenshot"/><button onClick={()=>update({...preview,image:''})}>Exclude screenshot</button></>}
    {preview.refs.map((src,i)=><div key={i}><img src={src} alt="Reference"/><button onClick={()=>update({...preview,refs:preview.refs.filter((_,j)=>i!==j)})}>Exclude reference</button></div>)}
    <button onClick={()=>update(null)}>Exclude draft {id+1}</button>
    </section>
    })}
    <button onClick={()=>review(null)}>Back</button><button className="primary" disabled={!selection.some(Boolean)} onClick={send}>Export Markdown + assets…</button>
   </>:<>
   <label>Local drafts ({notes.length})<select value={index} onChange={e=>choose(Number(e.target.value))}>
    <option value={-1}>New annotation</option>{notes.map((n,i)=><option value={i} key={i}>{i+1} · {n.target}</option>)}
   </select></label>
   {!note&&<p>Click the frozen interface to inspect a part. Normal input resumes on Exit.</p>}
   {target&&<>
    <label>Refine target<select value={part} onChange={e=>{setPart(Number(e.target.value));setScope('Target')}}>
     {parts.map((p,i)=><option key={i} value={i}>{p.kind} · {p.name} ({p.box.width} × {p.box.height})</option>)}
    </select></label>
    <label>Include<select value={scope} onChange={e=>setScope(e.target.value)}>
     <option>Target</option><option value="Region">Region (+48 px)</option>{panel&&<option>Panel</option>}<option>Window</option>
    </select></label>
    <img src={screenshot(f,target.box,area)} alt="Crop preview"/>
    <button className="primary" onClick={()=>{
     const n={target:target.kind+' · '+target.name+(target.source?' ('+target.source+')':''),state:f.state+' · '+scope,comment:'',measurement:'',steps:'',image:screenshot(f,target.box,area),refs:[],box:target.box}
     save([...notes,n]);choose(notes.length)
    }}>Add local draft</button>
   </>}
   {note&&<>
    <img src={note.image} alt="Annotated target"/>
    <small>{note.box.width} × {note.box.height} CSS px</small>
    {([['target','Component'],['comment','Comment'],['measurement','Measurements'],['state','Interaction'],['steps','Steps to reproduce']] as const).map(([key,label])=>
     <label key={key}>{label}<textarea rows={key==='comment'?3:1} maxLength={10000} value={note[key]} onChange={e=>edit({[key]:e.target.value})}/></label>)}
    <button aria-pressed={ruler} onClick={()=>measure(!ruler)}>{ruler?'Done measuring':'Measure on frozen view'}</button>
    {ruler&&<small>Drag between two points to append a distance.</small>}
    {note.refs.map((src,i)=><div key={i}><img src={src} alt="Reference"/><button onClick={()=>edit({refs:note.refs.filter((_,j)=>j!==i)})}>Remove reference</button></div>)}
    <label>Reference image<input type="file" accept="image/png,image/jpeg,image/webp" disabled={note.refs.length>=12} onChange={async e=>{
     const file=e.target.files?.[0];e.target.value=''
     if(!file)return
     lock(true)
     try{edit({refs:[...note.refs,await reference(file)]})}catch{message('Choose a PNG, JPEG or WebP under 16 MB.')}finally{lock(false)}
    }}/></label>
    <button className="primary" disabled={!note.target.trim()} onClick={()=>{measure(false);review(notes.map((n,i)=>i===index?n:null));message('')}}>Preview export…</button>
    <button onClick={()=>{if(confirm('Discard this local annotation and its images?')){save(notes.filter((_,i)=>i!==index));choose(-1)}}}>Discard draft</button>
   </>}
   </>}
   </fieldset>
  </aside>
 </>
}

let active=false
let dialog:HTMLDialogElement|undefined
let pointer:PointerEvent|undefined
async function freeze(){
 active=true
 try{
  const frame=window.ll3nn.freeze()
  const width=innerWidth,height=innerHeight,parts=snapshot()
  const hovered=document.querySelectorAll(':hover')
  const state=[pointer?.buttons?'Pointer down':'Pointer idle',hovered.length&&pointer&&'Hover at '+pointer.clientX+', '+pointer.clientY,document.querySelector('.snap-guide')&&'Snapping',
   document.querySelector('[role=menu],[role=listbox],[aria-expanded=true]')&&'Expanded',
   document.querySelector('[role=dialog],dialog[open]')&&'Dialog',width+' × '+height].filter(Boolean).join(' · ')
  const image=new Image()
  image.src=await frame
  const [,initial]=await Promise.all([image.decode(),window.ll3nn.drafts()])
  // Release any live canvas gesture without committing the frozen preview.
  if(pointer?.buttons&&pointer.target instanceof Element){
   const id=pointer.pointerId
   const owner=Array.from(document.querySelectorAll('*')).find(el=>el.hasPointerCapture(id))??pointer.target
   owner.dispatchEvent(new PointerEvent('pointercancel',{pointerId:id,bubbles:true}))
   if(owner.hasPointerCapture(id))owner.releasePointerCapture(id)
  }
  pointer=undefined
  window.dispatchEvent(new Event('blur'))
  const host=document.createElement('dialog')
  host.className='developer'
  host.setAttribute('role','dialog')
  host.setAttribute('aria-label','Developer mode')
  host.oncancel=e=>e.preventDefault()
  for(const name of ['keydown','keyup','keypress','paste','copy','cut'])host.addEventListener(name,e=>e.stopPropagation())
  document.body.append(host)
  dialog=host
  const root=createRoot(host)
  host.showModal()
  root.render(<PortalContainerContext.Provider value={host}><Developer frame={{image,width,height,parts,state}} initial={initial} close={()=>{
   root.unmount();host.close();host.remove();dialog=undefined;active=false
  }}/></PortalContainerContext.Provider>)
 }catch{
  dialog?.remove();dialog=undefined;active=false
  alert('Could not freeze the interface or load local drafts.')
 }
}
// Installed before Shell's global shortcuts and clipboard handlers.
function gate(e:Event){
 if(e instanceof KeyboardEvent&&e.type==='keydown'&&shortcut(e)&&(active||document.documentElement.dataset.developerEnabled==='true')){
  e.preventDefault();e.stopImmediatePropagation()
  if(!active&&!e.repeat)void freeze()
  return
 }
 if(!active){
  if(e instanceof PointerEvent)pointer=e
  return
 }
 if(e.type==='pointercancel'&&!e.isTrusted)return
 if(!dialog||!(e.target instanceof Node)||!dialog.contains(e.target)){
  e.stopImmediatePropagation();e.preventDefault();return
 }
 if(e.type==='drop'||e.type==='dragover')e.preventDefault()
}
for(const name of 'keydown keypress keyup paste copy cut pointerdown pointermove pointerup pointercancel mousedown mousemove mouseup click dblclick contextmenu wheel beforeinput input dragstart dragover drop'.split(' ')){
 window.addEventListener(name,gate,{capture:true,passive:false})
}
