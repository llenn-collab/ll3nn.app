import {useEffect,useRef,useState,type PointerEvent} from 'react'
import type {Camera} from './camera'
import {documentText} from '../core/types'
import type {PushOptions} from '../core/review'
import type {SearchResult} from '../core/search'
import type {Document,Geometry,Placement,Reference,Workspace as W,WorkspaceKind,WorkspaceView} from '../core/types'
import type {Theme,Command,UISettings} from '../core/commands'
import {Sidebar} from './Sidebar'
import {Workspace} from './Workspace'
import {CommandPalette,type PaletteItem} from './CommandPalette'
import {Settings} from './Settings'
import {Icon} from './Icon'
import {DocumentView} from './DocumentView'
import {PullDialog,PushDialog} from './Reuse'
import {ReviewDialog} from './Review'
import {Recovery} from './Recovery'
import {MaterialActions} from './MaterialActions'
import {SearchPreview} from './SearchPreview'
import {Capture} from './Capture'
import {captureDrop} from './drop'
import {ConfirmWorkspaceTrash,WorkspaceTrash,type TrashImpact} from './WorkspaceTrash'
type Modal={type:'settings'|'palette'|'create'|'push'|'reviews'|'recovery'|'actions'|'workspaceTrash'}|{type:'confirmWorkspaceTrash';impact:TrashImpact}|{type:'searchPreview';result:SearchResult}|{type:'capture';geometry:Geometry}|{type:'pull';geometry:Geometry;initialSource?:Placement}|{type:'rename';workspace:W}|{type:'reference';insert:(w:W|null)=>void}|{type:'preview';reference:Reference}
const defaultCamera:Camera={x:0,y:0,scale:1}
const api=()=>window.ll3nn
export function Shell(){
 const [workspaces,setWorkspaces]=useState(()=>api().execute({type:'list'}))
 const [trashed,setTrashed]=useState(()=>api().execute({type:'listTrashedWorkspaces'}))
 const [notice,setNotice]=useState<W|null>(null)
 const [prefs]=useState(()=>api().execute({type:'getPreferences'}))
 const [activeId,setActiveId]=useState<string|null>(()=>workspaces.find(w=>w.id===prefs.activeWorkspace)?.id??workspaces[0]?.id??null)
 const [view,setView]=useState<WorkspaceView|null>(()=>activeId?api().execute({type:'read',id:activeId}):null)
 const [theme,setTheme]=useState<Theme>(prefs.theme),[systemDark,setSystemDark]=useState(()=>matchMedia('(prefers-color-scheme: dark)').matches)
 const [cameras,setCameras]=useState<Record<string,Camera>>({}),[selections,setSelections]=useState<Record<string,string[]>>({})
 const [ui,setUI]=useState(()=>api().execute({type:'uiSettings'}))
 const [sidebarWidth,setSidebarWidth]=useState(ui.sidebarWidth),[collapsed,setCollapsed]=useState(ui.collapsed)
 const [modal,setModal]=useState<Modal|null>(null),[name,setName]=useState(''),[kind,setKind]=useState<WorkspaceKind>('Universe')
 const [,setReviewEpoch]=useState(0)
 const [error,setError]=useState<{message:string;retry:()=>void;unsaved:boolean}|null>(null)
 const previousFocus=useRef<HTMLElement|null>(null),resize=useRef<{start:number;width:number}|null>(null)
 const camera=activeId?cameras[activeId]??defaultCamera:defaultCamera
 const selected=activeId?selections[activeId]??[]:[]
 const pending=activeId?api().execute({type:'proposals',workspaceId:activeId,direction:'incoming'}).filter(p=>p.status==='pending'&&!p.paused).length:0
 const updateUI=(patch:Partial<UISettings>)=>{attempt(()=>setUI(api().execute({type:'setUISettings',patch})))}
 useEffect(()=>{document.documentElement.style.setProperty('--interface-size',ui.fontSize+'px');document.documentElement.style.setProperty('--grid-intensity',String(ui.grid))},[ui.fontSize,ui.grid])
 useEffect(()=>{window.dispatchEvent(new Event('ll3nn:workspaces-changed'))},[workspaces,trashed])
 const actualTheme=theme==='system'?(systemDark?'dark':'light'):theme
 useEffect(()=>{document.documentElement.dataset.theme=actualTheme;document.documentElement.style.colorScheme=actualTheme},[actualTheme])
 useEffect(()=>{const query=matchMedia('(prefers-color-scheme: dark)');const change=()=>setSystemDark(query.matches);query.addEventListener('change',change);return ()=>query.removeEventListener('change',change)},[])
 useEffect(()=>{const fn=(e:BeforeUnloadEvent)=>{if(error?.unsaved){e.preventDefault();e.returnValue=''}};window.addEventListener('beforeunload',fn);return ()=>window.removeEventListener('beforeunload',fn)},[error])
 const attempt=<T,>(fn:()=>T,unsaved=false):T|undefined=>{
  try{const result=fn();setError(old=>old?.unsaved&&!unsaved?old:null);return result}
  catch(e){setError({message:e instanceof Error?e.message:String(e),retry:()=>{attempt(fn,unsaved)},unsaved});return undefined}
 }
 const refresh=(id=activeId)=>{const live=api().execute({type:'list'});setWorkspaces(live);setTrashed(api().execute({type:'listTrashedWorkspaces'}));const next=live.some(w=>w.id===id)?id:live.at(-1)?.id??null;setActiveId(next);setView(next?api().execute({type:'read',id:next}):null)}
 const open=(m:Modal)=>{
   if(!modal)previousFocus.current=document.activeElement as HTMLElement
   setModal(m)
   if(m.type==='create'){setName('');setKind('Universe')}
   if(m.type==='rename')setName(m.workspace.name)
 }
 const close=()=>{setModal(null);requestAnimationFrame(()=>{if(previousFocus.current?.isConnected)previousFocus.current.focus();previousFocus.current=null})}
 const switchWorkspace=(id:string)=>{
  if(error?.unsaved){return}
  attempt(()=>{const v=api().execute({type:'read',id});api().execute({type:'activeWorkspace',id});setActiveId(id);setView(v);setModal(null)})
 }
 const requestTrash=(w:W)=>{if(error?.unsaved)return;attempt(()=>open({type:'confirmWorkspaceTrash',impact:api().execute({type:'workspaceTrashImpact',id:w.id})}))}
 const confirmTrash=()=>{
  if(modal?.type!=='confirmWorkspaceTrash'||error?.unsaved)return
  const {impact}=modal
  try{
   const latest=api().execute({type:'workspaceTrashImpact',id:impact.workspace.id})
   if(latest.token!==impact.token){setModal({type:'confirmWorkspaceTrash',impact:latest});return}
   const w=api().execute({type:'trashWorkspace',id:impact.workspace.id,token:impact.token})
   const next=activeId===w.id?api().execute({type:'getPreferences'}).activeWorkspace:activeId
   setSelections(old=>{const copy={...old};delete copy[w.id];return copy});setCameras(old=>{const copy={...old};delete copy[w.id];return copy})
   refresh(next);setNotice(w);close()
  }catch(e){setError({message:String(e),retry:confirmTrash,unsaved:false})}
 }
 const restoreWorkspace=(id:string,shouldOpen=false)=>{
  if(error?.unsaved)return
  attempt(()=>{const w=api().execute({type:'restoreWorkspace',id});refresh(activeId??w.id);setNotice(null);if(shouldOpen)switchWorkspace(w.id)})
 }
 const create=()=>{
  if(!name.trim())return
  attempt(()=>{
    const w=modal?.type==='rename'?api().execute({type:'rename',id:modal.workspace.id,name}):api().execute({type:'create',kind,name})
    setWorkspaces(api().execute({type:'list'}))
    if(modal?.type==='rename'){refresh();close()}else switchWorkspace(w.id)
  })
 }
 const undo=(redo=false)=>{if(activeId&&!error?.unsaved)attempt(()=>{api().execute({type:redo?'redo':'undo',workspaceId:activeId});refresh()})}
 const patchPlacement=(p:WorkspaceView['placements'][number])=>setView(v=>v&&v.id===p.workspaceId?{...v,placements:v.placements.some(x=>x.id===p.id)?v.placements.map(x=>x.id===p.id?p:x):[...v.placements,p]}:v)
 const add=(g:Geometry,content:Document)=>activeId?attempt(()=>{const p=api().execute({type:'add',workspaceId:activeId,geometry:g,content});patchPlacement(p);return p}):undefined
 const edit=(id:string,content:Document)=>{attempt(()=>{const p=api().execute({type:'edit',id,content,groupTyping:true});patchPlacement(p)},true)}
 const arrange=(id:string,g:Partial<Geometry>)=>{attempt(()=>{api().execute({type:'arrange',id,geometry:g});refresh()})}
 const pull=(source:Placement,g:Geometry)=>{if(activeId)attempt(()=>{const p=api().execute({type:'pull',sourceId:source.id,destination:activeId,geometry:g,expectedRevisionId:source.revisionId});patchPlacement(p);setSelections(old=>({...old,[activeId]:[p.id]}));close()})}
 const push=(destinations:string[],sourceIds:string[],options:PushOptions)=>{if(view)attempt(()=>{api().execute({type:'push',sourceIds,destinations,options});setReviewEpoch(v=>v+1);close()})}
 const captured=(p:Placement)=>{patchPlacement(p);setSelections(old=>({...old,[p.workspaceId]:[p.id]}));close()}
 const drop=async(data:DataTransfer,geometry:Geometry)=>{if(!activeId)return;try{const ps=await captureDrop(data,activeId,geometry);if(activeId===view?.id){refresh();setSelections(old=>({...old,[activeId]:ps.map(p=>p.id)}))}}catch(e){refresh();setError({message:String(e),retry:()=>setError(null),unsaved:false})}}
 const command=(c:Command)=>{attempt(()=>{api().execute(c);refresh();if(c.type==='trash')setSelections(old=>({...old,[activeId!]:[]}));close()})}
 const navigate=(p:Placement)=>{switchWorkspace(p.workspaceId);const el=document.querySelector('.canvas-viewport')?.getBoundingClientRect();setCameras(old=>({...old,[p.workspaceId]:{x:(el?.width??800)/2-p.x-p.width/2,y:(el?.height??600)/2-p.y-50,scale:1}}));setSelections(old=>({...old,[p.workspaceId]:[p.id]}))}
 const searchItems=(query:string):PaletteItem[]=>api().execute({type:'search',query}).slice(0,100).map(r=>({id:r.id,label:documentText(r.content).replace(/\s+/g,' ').slice(0,100)||r.locations[0].url||'Image',detail:r.kind==='draft'?'Draft · '+workspaces.find(w=>w.id===r.locations[0].workspaceId)?.name:r.locations.length+' location(s)',icon:'search',action:()=>open({type:'searchPreview',result:r})}))
 const updateTheme=(value:Theme)=>{attempt(()=>{api().execute({type:'theme',value});setTheme(value)})}
 const keyboard=useRef<(e:KeyboardEvent)=>void>(()=>{})
 keyboard.current=e=>{
   if(e.key==='Tab'&&modal){const dialog=document.querySelector('[aria-modal=true]');if(dialog){const focusable=[...dialog.querySelectorAll<HTMLElement>('button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex="0"]')].filter(el=>el.getClientRects().length);const first=focusable[0],last=focusable.at(-1);if(e.shiftKey&&document.activeElement===first&&last){e.preventDefault();last.focus()}else if(!e.shiftKey&&document.activeElement===last&&first){e.preventDefault();first.focus()}}}
   if(e.key==='Escape'&&modal){e.preventDefault();close();return}
   if(!modal&&selected.length&&['Backspace','Delete'].includes(e.key)&&!(e.target as HTMLElement)?.closest('input,textarea,select,[contenteditable=true]')){e.preventDefault();command({type:'trash',ids:selected});return}
   if(!(e.metaKey||e.ctrlKey)||e.isComposing)return
   if(e.key.toLowerCase()==='k'){e.preventDefault();open({type:'palette'});return}
   if(e.key===','){e.preventDefault();open({type:'settings'});return}
   if(e.key.toLowerCase()==='z'&&!modal){if((e.target as HTMLElement)?.matches('input,textarea,select'))return;e.preventDefault();e.stopPropagation();undo(e.shiftKey)}
 }
 useEffect(()=>{const listener=(e:KeyboardEvent)=>keyboard.current(e);window.addEventListener('keydown',listener,true);return ()=>window.removeEventListener('keydown',listener,true)},[])
 const onResize=(e:PointerEvent)=>{e.preventDefault();resize.current={start:e.clientX,width:sidebarWidth};e.currentTarget.setPointerCapture(e.pointerId)}
 const onResizeMove=(e:PointerEvent)=>{if(resize.current)setSidebarWidth(Math.max(208,Math.min(420,resize.current.width+e.clientX-resize.current.start)))}
 const items:PaletteItem[]=[
  {id:'workspace-trash',label:'Workspace Trash',icon:'trash',action:()=>open({type:'workspaceTrash'})},
  ...workspaces.map(w=>({id:'delete:'+w.id,label:'Delete / Move '+w.kind+' '+w.name+' to Trash',icon:'trash',action:()=>requestTrash(w)})),
  {id:'new',label:'New workspace',icon:'plus',action:()=>open({type:'create'})},
  {id:'settings',label:'Settings',detail:'⌘,',icon:'settings',action:()=>open({type:'settings'})},
  {id:'sidebar',label:collapsed?'Expand sidebar':'Collapse sidebar',icon:'sidebar',action:()=>{setCollapsed(!collapsed);updateUI({collapsed:!collapsed});close()}},
  {id:'recovery',label:'Commits, forks and recycle bin',icon:'inbox',action:()=>open({type:'recovery'})},
  {id:'capture',label:'Capture image or link',icon:'plus',action:()=>open({type:'capture',geometry:{x:120,y:120,width:260}})},
  ...(selected.length?[{id:'actions',label:'Selected material actions',icon:'settings',action:()=>open({type:'actions'})} as PaletteItem]:[]),
  {id:'reviews',label:'Reviews',detail:pending?String(pending)+' pending':undefined,icon:'inbox',action:()=>open({type:'reviews'})},
  {id:'pull',label:'Pull material',icon:'link',action:()=>open({type:'pull',geometry:{x:120,y:120,width:260}})},
  {id:'push',label:'Push material or connections',icon:'arrow',action:()=>open({type:'push'})},
  {id:'undo',label:'Undo',detail:'⌘Z',icon:'undo',action:()=>{undo();close()}},
  {id:'redo',label:'Redo',detail:'⇧⌘Z',icon:'redo',action:()=>{undo(true);close()}},
  ...workspaces.map(w=>({id:w.id,label:w.name,detail:w.kind,icon:w.kind.toLowerCase(),action:()=>switchWorkspace(w.id)}))
 ]
 const referenceItems=modal?.type==='reference'?[...workspaces.map(w=>({id:w.id,label:w.name,detail:w.kind,icon:w.kind.toLowerCase(),action:()=>{const insert=modal.insert;close();insert(w)}})),{id:'literal-at',label:'Insert @ as text',icon:'text',action:()=>{const insert=modal.insert;close();insert(null)}}]:[]
 const target=modal?.type==='preview'?workspaces.find(w=>w.id===modal.reference.targetId&&w.kind===modal.reference.targetKind):null
 const trashTarget=modal?.type==='preview'?trashed.find(w=>w.id===modal.reference.targetId):null
 const targetView=target?api().execute({type:'read',id:target.id}):null
 return <div className="app-shell" onPointerMove={onResizeMove} onPointerUp={()=>{if(resize.current)updateUI({sidebarWidth});resize.current=null}} onPointerCancel={()=>{if(resize.current)updateUI({sidebarWidth});resize.current=null}}>
  <header className="titlebar">
   <div className="titlebar-sidebar" style={{width:collapsed?88:sidebarWidth}}><span className="brand">ll3nn</span></div>
   <button className="icon-button no-drag" title={collapsed?'Expand sidebar':'Collapse sidebar'} aria-label={collapsed?'Expand sidebar':'Collapse sidebar'} onClick={()=>{setCollapsed(!collapsed);updateUI({collapsed:!collapsed})}}><Icon name="sidebar"/></button>
   <div className="breadcrumb">{view&&<><Icon name={view.kind.toLowerCase()}/><span>{view.name}</span><small>{view.kind}</small></>}</div>
   <div className="titlebar-right"><button className="icon-button no-drag review-button" aria-label="Reviews" title="Reviews" onClick={()=>open({type:'reviews'})}><Icon name="inbox"/>{pending>0&&<span className="notification-count">{pending}</span>}</button><span className="save-state"><Icon name={error?.unsaved?'x':'check'} size={13}/>{error?.unsaved?'Not saved':'Saved locally'}</span></div>
  </header>
  <div className="shell-content">
   <Sidebar workspaces={workspaces} activeId={activeId} width={sidebarWidth} collapsed={collapsed} folded={ui.folded} onFold={folded=>updateUI({folded})} onOpen={switchWorkspace} onNew={()=>open({type:'create'})} onSearch={()=>open({type:'palette'})} onSettings={()=>open({type:'settings'})} onResize={onResize} onRename={w=>open({type:'rename',workspace:w})} onTrash={requestTrash} onOpenTrash={()=>open({type:'workspaceTrash'})}/>
   {view?<Workspace key={view.id} view={view} workspaces={[...workspaces,...trashed]} camera={camera} onCamera={c=>setCameras(old=>({...old,[view.id]:c}))} onAdd={add} onPull={geometry=>open({type:'pull',geometry})} onPush={()=>open({type:'push'})} onActions={()=>open({type:'actions'})} onCapture={geometry=>open({type:'capture',geometry})} onDropMaterial={drop} onRefresh={()=>refresh()} onEdit={edit} onArrange={arrange} onPreview={r=>open({type:'preview',reference:r})} onMention={insert=>open({type:'reference',insert})} selected={selected} onSelect={ids=>setSelections(old=>({...old,[view.id]:ids}))}/>:<main className="empty-library"><h2>Your local library</h2><button className="primary-button" onClick={()=>open({type:'create'})}>New workspace</button><button className="secondary-button" onClick={()=>open({type:'workspaceTrash'})}>Open Trash</button></main>}
  </div>
  {notice&&<div className="trash-toast" role="status"><span>{notice.name} moved to Trash</span><button onClick={()=>restoreWorkspace(notice.id)}>Undo</button><button className="icon-button" aria-label="Dismiss notification" onClick={()=>setNotice(null)}><Icon name="x"/></button></div>}
  {modal?.type==='workspaceTrash'&&<WorkspaceTrash entries={trashed} active={workspaces} onClose={close} onRestore={restoreWorkspace}/>}
  {modal?.type==='confirmWorkspaceTrash'&&<ConfirmWorkspaceTrash impact={modal.impact} onCancel={close} onConfirm={confirmTrash}/>}
  {error&&<div role="alert" className="error-toast"><span>{error.unsaved?'Save failed: ':''}{error.message}</span><button onClick={error.retry}>Retry</button>{!error.unsaved&&<button className="icon-button" aria-label="Dismiss error" onClick={()=>setError(null)}><Icon name="x"/></button>}</div>}
  {modal?.type==='pull'&&activeId&&<PullDialog workspaces={workspaces} destination={activeId} geometry={modal.geometry} initialSource={modal.initialSource} onConfirm={pull} onClose={close}/>}
  {modal?.type==='push'&&view&&<PushDialog workspaces={workspaces} view={view} selected={selected} onConfirm={push} onClose={close}/>}
  {modal?.type==='reviews'&&activeId&&<ReviewDialog key={activeId} workspaceId={activeId} workspaces={[...workspaces,...trashed]} onClose={close} onResolved={()=>{refresh();setReviewEpoch(v=>v+1)}} onError={message=>setError({message,retry:()=>{},unsaved:false})}/>}
  {modal?.type==='recovery'&&view&&<Recovery view={view} workspaces={workspaces} onClose={close} onRefresh={()=>refresh()} onFork={switchWorkspace}/>}
  {modal?.type==='actions'&&view&&selected.length>0&&<MaterialActions view={view} selected={selected} onClose={close} onCommand={command}/>}
  {modal?.type==='capture'&&activeId&&<Capture workspaceId={activeId} geometry={modal.geometry} onClose={close} onCaptured={captured}/>}
  {modal?.type==='searchPreview'&&<SearchPreview result={modal.result} workspaces={workspaces} activeId={activeId} onClose={close} onNavigate={navigate} onPull={p=>open({type:'pull',initialSource:p,geometry:{x:120,y:120,width:p.width}})}/>}
  {modal?.type==='settings'&&<Settings theme={theme} ui={ui} onUI={updateUI} onTheme={updateTheme} onClose={close} onSwitch={()=>{const list=api().execute({type:'list'}),p=api().execute({type:'getPreferences'}),id=list.find(w=>w.id===p.activeWorkspace)?.id??list[0]?.id??null;setWorkspaces(list);setTrashed(api().execute({type:'listTrashedWorkspaces'}));setActiveId(id);setView(id?api().execute({type:'read',id}):null);setTheme(p.theme);const nextUI=api().execute({type:'uiSettings'});setUI(nextUI);setSidebarWidth(nextUI.sidebarWidth);setCollapsed(nextUI.collapsed);setCameras({});setSelections({});close()}}/>}
  {modal?.type==='palette'&&<CommandPalette key="palette" items={items} onClose={close} searchItems={searchItems}/>}
  {modal?.type==='reference'&&<CommandPalette key="reference" items={referenceItems} onClose={close} placeholder="Reference a workspace…"/>}
  {(modal?.type==='create'||modal?.type==='rename')&&<div className="overlay" onMouseDown={e=>{if(e.target===e.currentTarget)close()}}><form className="small-dialog" role="dialog" aria-modal="true" aria-label={modal.type==='rename'?'Rename workspace':'New workspace'} onSubmit={e=>{e.preventDefault();create()}}><header className="modal-header"><strong>{modal.type==='rename'?'Rename workspace':'New workspace'}</strong><button className="icon-button" type="button" aria-label="Close" onClick={close}><Icon name="x"/></button></header><div className="dialog-content">{modal.type==='create'&&<div className="segmented">{(['Universe','Canvas'] as const).map(k=><button type="button" key={k} className={kind===k?'active':''} onClick={()=>setKind(k)}><Icon name={k.toLowerCase()}/>{k}</button>)}</div>}<label>Name<input autoFocus value={name} onChange={e=>setName(e.target.value)} placeholder={kind==='Universe'?'e.g. Philosophy':'e.g. Video research'}/></label></div><footer className="dialog-footer"><button type="button" className="secondary-button" onClick={close}>Cancel</button><button type="submit" disabled={!name.trim()} className="primary-button">{modal.type==='rename'?'Save':'Create'}</button></footer></form></div>}
  {modal?.type==='preview'&&<div className="overlay" onMouseDown={e=>{if(e.target===e.currentTarget)close()}}><section className="small-dialog" role="dialog" aria-modal="true" aria-label="Workspace preview"><header className="modal-header"><strong>{target?.name??trashTarget?.name??modal.reference.fallback}</strong><button className="icon-button" autoFocus aria-label="Close preview" onClick={close}><Icon name="x"/></button></header><div className="dialog-content preview-content">{targetView?<><small>{targetView.kind} · {targetView.placements.length} elements</small>{targetView.placements.slice(0,6).map(p=><div className="preview-card" key={p.id}><DocumentView content={p.content} workspaces={workspaces} onPreview={r=>open({type:'preview',reference:r})}/></div>)}</>:<p>{trashTarget? "This workspace is in Trash. Restore it to open it again.":"This workspace is unavailable. The saved reference is retained."}</p>}</div><footer className="dialog-footer"><button className="secondary-button" onClick={close}>Close</button>{trashTarget&&<button className="secondary-button" onClick={()=>open({type:'workspaceTrash'})}>Open Trash</button>}{target&&<button className="primary-button" onClick={()=>switchWorkspace(target.id)}>Open workspace</button>}</footer></section></div>}
 </div>
}
