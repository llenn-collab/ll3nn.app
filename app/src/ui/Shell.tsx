import type {TypographyPatch} from '../core/typography'
import {TypographyContext} from './SpecialAppearance'
import {MaterialView} from './MaterialView'
import {resolveStartup,resolveCreationDefaults,resolveCaptureDestination} from '../core/generalPreferences'
import {updateUISettings} from '../core/preferences'
import {structuralSelection,sectionStructuralSelection} from '../core/canvasControls'
import {createConnectionGraph,projected} from '../core/connectionGraph'
import type {ReflowMeasurement} from '../core/arrangement'
import {nativeTitlebarControlsInset} from '../core/titlebarGeometry'
import {applyAppearance} from './appearance'
import {groupLocked} from '../core/groups'
import {CameraPersistence} from './cameraPersistence'
import {SidebarStageBackdrop} from './t3/SidebarStageBackdrop'
import {closeOpenPopups} from './t3/open-popups'
import {HardDriveIcon,GitBranchIcon,SquareMenuIcon,CheckCircle2Icon,LoaderCircleIcon,AlertCircleIcon,SquareDashedIcon,PanelLeftIcon} from 'lucide-react'
import {ProjectIdentity} from './t3/ProjectMonogram'
import {ChromeButton} from './t3/controls'
import {AgentRequests} from './AgentPanel'
import {PortableDialog} from './PortableDialog'
import {initialStructured,readStructured} from '../core/structured'
import {useEffect,useMemo,useRef,useState,type PointerEvent} from 'react'
import type {Camera} from './camera'
import {documentText} from '../core/types'
import {pathOf} from '../core/groups'
import type {PushOptions} from '../core/review'
import type {SearchResult} from '../core/search'
import type {Document,Geometry,Placement,Reference,Workspace as W,WorkspaceKind,WorkspaceView} from '../core/types'
import type {Theme,Command,UISettings} from '../core/commands'
import {activateCanvasPanel,effectiveCanvasPanel,clickPanelOrigin,type CanvasPanel,type PanelOrigin} from '../core/preferences'
import {matchShortcut,shortcutDisplay,type ShortcutId} from '../core/shortcuts'
import {DetailsPanel} from './DetailsPanel'
import {Sidebar} from './Sidebar'
import {workspaceStatus} from './workspaceStatus'
import {Workspace} from './Workspace'
import {CommandPalette,type PaletteItem} from './CommandPalette'
import {Settings} from './Settings'
import {Icon} from './Icon'
import {DocumentView} from './DocumentView'
import {PullDialog,PushDialog} from './Reuse'
import {Recovery} from './Recovery'
import {SectionActions} from './SectionActions'
import {MaterialActions} from './MaterialActions'
import {SearchPreview} from './SearchPreview'
import {Capture} from './Capture'
import {prepareDrop} from './drop'
import {ConfirmWorkspaceTrash,WorkspaceTrash,type TrashImpact} from './WorkspaceTrash'
type Modal={type:'tableSize'}|{type:'push';selectionOnly?:boolean}|{type:'import';source?:string}|{type:'export'}|{type:'section';id:string;deleteIntent?:boolean}|{type:'reviews';workspaceId?:string;proposalId?:string}|{type:'settings';tab?:import('./Settings').Category}|{type:'palette'|'create'|'recovery'|'actions'|'workspaceTrash'|'agentRequests'|'createProject'}|{type:'confirmWorkspaceTrash';impact:TrashImpact}|{type:'searchPreview';result:SearchResult}|{type:'capture';geometry:Geometry;kind?:'image'|'link';workspaceId?:string}|{type:'pull';geometry:Geometry;initialSource?:Placement}|{type:'rename';workspace:W}|{type:'reference';insert:(w:W|null)=>void}|{type:'preview';reference:Reference}
const defaultCamera:Camera={x:0,y:0,scale:1}
const api=()=>window.ll3nn
export function Shell(){
 const [workspaces,setWorkspaces]=useState(()=>api().execute({type:'list'}))
 const [trashed,setTrashed]=useState(()=>api().execute({type:'listTrashedWorkspaces'}))
 const [notice,setNotice]=useState<W|null>(null)
 const [prefs]=useState(()=>api().execute({type:'getPreferences'}))
 const [nav,setNav]=useState(()=>api().execute({type:'navigation'}))
 const [ui,setUI]=useState(()=>{const stored=api().execute({type:'uiSettings'});return stored.general.startupPanel==='remember'?stored:updateUISettings(stored,{canvasPanel:stored.general.startupPanel})})
 const [activeId,setActiveId]=useState<string|null>(()=>resolveStartup(ui.general,workspaces,nav,prefs.activeWorkspace))
 const [view,setView]=useState<WorkspaceView|null>(()=>activeId?api().execute({type:'read',id:activeId}):null)
 const [theme,setTheme]=useState<Theme>(prefs.theme),[systemDark,setSystemDark]=useState(()=>matchMedia('(prefers-color-scheme: dark)').matches)
 const [cameras,setCameras]=useState<Record<string,Camera>>(()=>ui.general.restoreCamera?api().execute({type:'cameraState'}):{}),[selections,setSelections]=useState<Record<string,string[]>>({})
 const [editTarget,setEditTarget]=useState<string|null>(null),[placementRequest,setPlacementRequest]=useState<{mode:'text'|'image'|'link';seq:number}|null>(null)
 const [detailsWidth,setDetailsWidth]=useState(ui.detailsWidth)
 const detailsResize=useRef<{start:number;width:number}|null>(null)
 const [sidebarWidth,setSidebarWidth]=useState(ui.sidebarWidth)
 const [modal,setModal]=useState<Modal|null>(null),[name,setName]=useState(''),[kind,setKind]=useState<WorkspaceKind>('Universe'),[projectId,setProjectId]=useState<string|null>(null)
 const [paletteReturn,setPaletteReturn]=useState<Modal|null>(null)
 const paletteReturnFocus=useRef<HTMLElement|null>(null)
 const requestsModal=modal?.type==='agentRequests'||modal?.type==='reviews'?modal:modal?.type==='palette'&&(paletteReturn?.type==='agentRequests'||paletteReturn?.type==='reviews')?paletteReturn:null
 const requestsOpen=!!requestsModal
 const panelsAvailable=!!view&&!requestsOpen
 const effectivePanel=effectiveCanvasPanel(ui.canvasPanel,panelsAvailable)
 const collapsed=effectivePanel!=='sidebar',detailsOpen=effectivePanel==='details'
 const sidebarToggle=useRef<HTMLButtonElement>(null),detailsToggle=useRef<HTMLButtonElement>(null)
 const [agentPending,setAgentPending]=useState(()=>api().execute({type:'agentPendingCount'}))
 const [requestTick,setRequestTick]=useState(0)
 useEffect(()=>{const update=()=>{try{setAgentPending(api().execute({type:'agentPendingCount'}));setRequestTick(v=>v+1)}catch{}};update();const t=setInterval(update,2500);return()=>clearInterval(t)},[])
 const [reviewEpoch,setReviewEpoch]=useState(0)
 const [error,setError]=useState<{message:string;retry:()=>void;unsaved:boolean;save?:boolean}|null>(null)
 const [saving,setSaving]=useState(false),[dropSaves,setDropSaves]=useState(0)
 const [saveError,setSaveError]=useState<string|null>(null),[layoutWarning,setLayoutWarning]=useState<string|null>(null)
 const edits=useRef(new Map<string,{content:Document;expectedRevisionId:string;measuredWidth?:number;measurement?:ReflowMeasurement}>())
 const revisions=useRef(new Map<string,string>())
 const [initialSession]=useState(()=>api().execute({type:'librarySession'}))
 const current=useRef({activeId,session:initialSession})
 current.current.activeId=activeId
 const cameraWrites=useRef(new CameraPersistence())
 const [back,setBack]=useState<string[]>([]),[forward,setForward]=useState<string[]>([])
 const [backupNeeded,setBackupNeeded]=useState(false),[syncPending,setSyncPending]=useState(false)
 useEffect(()=>{if(!ui.syncReminders){setSyncPending(false);return}const update=()=>{void api().knowledgeStatus().then(s=>setSyncPending(s.pending&&!s.busy)).catch(()=>{})};update();const t=setInterval(update,60000);return()=>clearInterval(t)},[ui.syncReminders,modal,reviewEpoch])
 useEffect(()=>{window.ll3nn.recoveryStatus().then(s=>setBackupNeeded(!s.backupFolder)).catch(()=>{})},[modal,reviewEpoch])
 const writeCamera=(id:string,c:Camera)=>{api().execute({type:'setCamera',id,camera:c,session:current.current.session})}
 const flushCamera=()=>cameraWrites.current.flush(writeCamera)
 const changeCamera=(id:string,c:Camera)=>{setCameras(old=>({...old,[id]:c}));cameraWrites.current.enqueue(id,c,writeCamera)}
 useEffect(()=>{if(view)for(const p of view.placements)if(!edits.current.has(p.id))revisions.current.set(p.id,p.revisionId)},[view])
 const previousFocus=useRef<HTMLElement|null>(null),resize=useRef<{start:number;width:number}|null>(null)
 const camera=activeId?cameras[activeId]??defaultCamera:defaultCamera
 const selected=activeId?selections[activeId]??[]:[]
 const [sectionIds,setSectionIds]=useState<string[]>([])
 useEffect(()=>setSectionIds([]),[activeId])
 useEffect(()=>{if(selected.length)setSectionIds([])},[selected.length])
 const proposals=useMemo(()=>Array.from(new Map(workspaces.flatMap(w=>api().execute({type:'proposals',workspaceId:w.id,direction:'all'})).map(p=>[p.id,p])).values()),[activeId,reviewEpoch,workspaces,trashed])
 const agentRequests=useMemo(()=>api().execute({type:'agentRequests'}),[reviewEpoch,requestTick])
 const pending=proposals.filter(p=>p.status==='pending'&&!p.paused).length
 const statuses=Object.fromEntries(workspaces.map(w=>[w.id,workspaceStatus(w,activeId,nav.settled,nav.visitedAt??{},proposals,agentRequests,nav.snoozedUntil)]))
 const updateUI=(patch:Partial<UISettings>)=>attempt(()=>{const {layoutWarning:warning,...next}=api().execute({type:'setUISettings',patch});setUI(next);if(patch.canvasFontSize!==undefined||patch.codeFontSize!==undefined){refresh();setLayoutWarning(warning??null)}if(patch.sidebarWidth!==undefined)setSidebarWidth(next.sidebarWidth);if(patch.detailsWidth!==undefined)setDetailsWidth(next.detailsWidth);return next})
 const updateTypographyProfile=(patch:TypographyPatch)=>attempt(()=>{const result=api().execute({type:'setTypography',patch});setUI(result.ui);refresh();setLayoutWarning(result.blocked.length?'Spacing blocked by protected or neighbouring material':null)})
 useEffect(()=>{if(activeId&&activeId!==prefs.activeWorkspace){attempt(()=>{api().execute({type:'activeWorkspace',id:activeId});setNav(api().execute({type:'navigation'}))})}const stored=api().execute({type:'uiSettings'});if(stored.canvasPanel!==ui.canvasPanel){setUI(stored);updateUI({canvasPanel:ui.canvasPanel})}},[])
 const activatePanel=(target:Exclude<CanvasPanel,'neither'>,origin:PanelOrigin)=>{
  if(!panelsAvailable)return
  const next=activateCanvasPanel(ui.canvasPanel,target,origin,true)
  const focused=document.activeElement,closed=effectivePanel==='sidebar'&&next!=='sidebar'&&!!focused?.closest('[aria-label=Sidebar]')?'sidebar':effectivePanel==='details'&&next!=='details'&&!!focused?.closest('[data-thread-details-panel]')?'details':null
  if(updateUI({canvasPanel:next})&&closed)requestAnimationFrame(()=>{(closed==='sidebar'?sidebarToggle.current:detailsToggle.current)?.focus()})
 }
 useEffect(()=>{const root=document.documentElement;root.style.setProperty('--interface-size',ui.fontSize+'px');root.style.setProperty('--canvas-font-size',ui.canvasFontSize+'px');root.style.setProperty('--code-font-size',ui.codeFontSize+'px');root.style.setProperty('--app-zoom',String(ui.appZoom/100));root.style.setProperty('--native-titlebar-inset',nativeTitlebarControlsInset(ui.appZoom)+'px');root.style.setProperty('--grid-intensity',String(ui.grid));root.dataset.justify=String(ui.justify);root.dataset.reducedMotion=String(ui.reducedMotion);root.dataset.developerEnabled=String(ui.developerEnabled);applyAppearance(root,ui.appearanceContrast,ui.glassOpacity)},[ui])
 useEffect(()=>{window.dispatchEvent(new Event('ll3nn:workspaces-changed'))},[workspaces,trashed])
 const actualTheme=theme==='system'?(systemDark?'dark':'light'):theme
 useEffect(()=>{document.documentElement.dataset.theme=actualTheme;document.documentElement.classList.toggle('dark',actualTheme==='dark');document.documentElement.style.colorScheme=actualTheme},[actualTheme])
 useEffect(()=>{const query=matchMedia('(prefers-color-scheme: dark)');const change=()=>setSystemDark(query.matches);query.addEventListener('change',change);return ()=>query.removeEventListener('change',change)},[])
 useEffect(()=>{const fn=(e:BeforeUnloadEvent)=>{flushCamera();if(edits.current.size){e.preventDefault();e.returnValue=''}};window.addEventListener('beforeunload',fn);return ()=>window.removeEventListener('beforeunload',fn)},[error])
 const attempt=<T,>(fn:()=>T,unsaved=false):T|undefined=>{
  try{const result=fn();setError(old=>old?.unsaved&&!unsaved?old:null);return result}
  catch(e){const session=current.current.session;setError({message:e instanceof Error?e.message:String(e),retry:()=>{if(current.current.session===session&&!edits.current.size)attempt(fn,unsaved);else setError({message:'Library changed or text is unsaved; repeat the operation explicitly.',retry:()=>setError(null),unsaved:false})},unsaved});return undefined}
 }
 const refresh=(id=current.current.activeId)=>{const live=api().execute({type:'list'});setWorkspaces(live);setTrashed(api().execute({type:'listTrashedWorkspaces'}));const next=live.some(w=>w.id===id)?id:live.at(-1)?.id??null;current.current.activeId=next;setActiveId(next);setView(next?api().execute({type:'read',id:next}):null)}
 const open=(m:Modal)=>{
  closeOpenPopups()
   if(edits.current.size)return
   if(m.type==='agentRequests'||m.type==='reviews')flushCamera()
   if(!modal)previousFocus.current=document.activeElement as HTMLElement
   if(m.type==='palette'&&requestsModal){if(modal?.type!=='palette')paletteReturnFocus.current=document.activeElement as HTMLElement;setPaletteReturn(requestsModal)}else if(m.type!=='palette'){setPaletteReturn(null);paletteReturnFocus.current=null}
   if(m.type==='capture'){const destination=resolveCaptureDestination(ui.general,workspaces,activeId,m.workspaceId);if(!destination)return;m={...m,workspaceId:destination}}
   setModal(m)
   if(m.type==='create'){const defaults=resolveCreationDefaults(ui.general,nav,activeId);setName(defaults.name);setKind(defaults.kind);setProjectId(defaults.projectId)}
   if(m.type==='createProject'){setName('')}
   if(m.type==='rename')setName(m.workspace.name)
 }
 const close=()=>{const destination=modal?.type==='palette'?paletteReturn:null;const previous=destination?paletteReturnFocus.current:previousFocus.current;setModal(destination);setPaletteReturn(null);paletteReturnFocus.current=null;if(!destination)previousFocus.current=null;requestAnimationFrame(()=>{if(previous?.isConnected)previous.focus();else if(previous)document.querySelector<HTMLElement>(destination?'.requests-view button:not([disabled])':'.canvas-viewport')?.focus()})}
 const switchWorkspace=(id:string,record=true)=>{
  if(edits.current.size){return}
  attempt(()=>{flushCamera();const v=api().execute({type:'read',id});api().execute({type:'activeWorkspace',id});if(record&&activeId&&activeId!==id){setBack(old=>[...old,activeId]);setForward([])}setNav(api().execute({type:'navigation'}));setActiveId(id);current.current.activeId=id;setView(v);setModal(null)})
 }
 const stepNavigation=(direction:'back'|'forward')=>{
  if(edits.current.size)return
  const stack=(direction==='back'?back:forward).filter(id=>workspaces.some(w=>w.id===id)),next=stack.at(-1);if(!next)return
  if(direction==='back'){setBack(stack.slice(0,-1));if(activeId)setForward(old=>[...old,activeId])}else{setForward(stack.slice(0,-1));if(activeId)setBack(old=>[...old,activeId])}
  switchWorkspace(next,false)
 }
 const requestTrash=(w:W)=>{if(edits.current.size)return;attempt(()=>open({type:'confirmWorkspaceTrash',impact:api().execute({type:'workspaceTrashImpact',id:w.id})}))}
 const confirmTrash=()=>{
  if(modal?.type!=='confirmWorkspaceTrash'||edits.current.size)return
  const {impact}=modal
  try{
   const latest=api().execute({type:'workspaceTrashImpact',id:impact.workspace.id})
   if(latest.token!==impact.token){setModal({type:'confirmWorkspaceTrash',impact:latest});return}
   const w=api().execute({type:'trashWorkspace',id:impact.workspace.id,token:impact.token})
   const next=activeId===w.id?api().execute({type:'getPreferences'}).activeWorkspace:activeId
   setSelections(old=>{const copy={...old};delete copy[w.id];return copy});flushCamera()
   refresh(next);setNotice(w);close()
  }catch(e){setError({message:String(e),retry:confirmTrash,unsaved:false})}
 }
 const restoreWorkspace=(id:string,shouldOpen=false)=>{
  if(edits.current.size)return
  attempt(()=>{const w=api().execute({type:'restoreWorkspace',id});refresh(activeId??w.id);setNotice(null);if(shouldOpen)switchWorkspace(w.id)})
 }
 const create=()=>{
  if(!name.trim())return
  attempt(()=>{
    if(modal?.type==='createProject'){setNav(api().execute({type:'createProject',name}));close();return}
    const w=modal?.type==='rename'?api().execute({type:'rename',id:modal.workspace.id,name}):api().execute({type:'create',kind,name,projectId})
    setWorkspaces(api().execute({type:'list'}))
    if(modal?.type==='rename'){refresh();close()}else switchWorkspace(w.id)
  })
 }
 const undo=(redo=false)=>{if(activeId&&!edits.current.size)attempt(()=>{api().execute({type:redo?'redo':'undo',workspaceId:activeId});const next=api().execute({type:'read',id:activeId});setSelections(old=>({...old,[activeId]:(old[activeId]??[]).filter(id=>next.placements.some(p=>p.id===id))}));setSectionIds(old=>old.filter(id=>next.sections?.some(s=>s.id===id)));refresh()})}
 const patchPlacement=(p:WorkspaceView['placements'][number])=>{revisions.current.set(p.id,p.revisionId);setView(v=>v&&v.id===p.workspaceId?{...v,placements:v.placements.some(x=>x.id===p.id)?v.placements.map(x=>x.id===p.id?p:x):[...v.placements,p]}:v)}
 const add=(g:Geometry,content:Document,auto=false)=>activeId&&!edits.current.size?attempt(()=>{const p=auto?api().execute({type:'addAutoText',workspaceId:activeId,point:{x:g.x,y:g.y},content}):api().execute({type:'add',workspaceId:activeId,geometry:g,content});patchPlacement(p);return p}):undefined
 const discardEmpty=(id:string)=>{
  if(edits.current.has(id))return
  const revision=revisions.current.get(id);if(!revision)return
  try{if(api().execute({type:'discardEmptyText',id,expectedRevisionId:revision})){
   revisions.current.delete(id);setView(v=>v?{...v,placements:v.placements.filter(p=>p.id!==id)}:v)
   setSelections(old=>Object.fromEntries(Object.entries(old).map(([key,ids])=>[key,ids.filter(p=>p!==id)])))
  }}catch{} // Never discard on ambiguous state or a failed save.
 }
 const savePending=()=>{
  setSaving(true)
  try{for(const [id,e] of edits.current){const p=api().execute({type:'edit',id,content:e.content,groupTyping:readStructured(e.content)?.kind!=='table',expectedRevisionId:e.expectedRevisionId,measuredWidth:e.measuredWidth,measurement:e.measurement});edits.current.delete(id);refresh(p.workspaceId);revisions.current.set(p.id,p.revisionId);setLayoutWarning(p.layoutWarning??null)}setSaveError(null)}
  catch(e){setSaveError(String(e))}finally{setSaving(false)}
 }
 const edit=(id:string,content:Document,measuredWidth?:number,measurement?:ReflowMeasurement)=>{
  const expectedRevisionId=edits.current.get(id)?.expectedRevisionId??revisions.current.get(id)??view?.placements.find(p=>p.id===id)?.revisionId
  if(!expectedRevisionId){setSaveError('Cannot identify saved revision');return}
  edits.current.set(id,{content,expectedRevisionId,measuredWidth,measurement});savePending()
 }
 const pull=(source:Placement,g:Geometry)=>{if(activeId)attempt(()=>{const p=api().execute({type:'pull',sourceId:source.id,destination:activeId,geometry:g,expectedRevisionId:source.revisionId});patchPlacement(p);setSelections(old=>({...old,[activeId]:[p.id]}));close()})}
 const push=(destinations:string[],sourceIds:string[],options:PushOptions)=>{if(view)attempt(()=>{api().execute({type:'push',sourceIds,destinations,options});setReviewEpoch(v=>v+1);close()})}
 const captured=(p:Placement)=>{patchPlacement(p);setSelections(old=>({...old,[p.workspaceId]:[p.id]}));close()}
 const drop=(data:DataTransfer,geometry:Geometry)=>{
  if(!activeId||edits.current.size)return
  const origin=activeId,session=current.current.session,job=prepareDrop(data,origin,geometry)
  const run=async()=>{setDropSaves(n=>n+1);try{
    const ps=await job();if(current.current.session!==session)return
    if(current.current.activeId===origin){for(const p of ps)patchPlacement(p);setSelections(old=>({...old,[origin]:ps.map(p=>p.id)}))}
    setError(null)
  }catch(e){if(current.current.session===session)setError({message:String(e),retry:()=>void run(),unsaved:false,save:true})}finally{setDropSaves(n=>Math.max(0,n-1))}}
  void run()
 }
 const command=(c:Command)=>{if(edits.current.size)return false
  return attempt(()=>{
   if(c.type==='tidy'){
    const measured:Record<string,number>={}
    for(const el of document.querySelectorAll<HTMLElement>('.text-box[data-box-id]')){const id=el.dataset.boxId;if(id)measured[id]=el.getBoundingClientRect().height/camera.scale}
    c={...c,measured,exact:true}
   }
   if(c.type==='duplicateTargets'){
    const heights:Record<string,number>={}
    for(const el of document.querySelectorAll<HTMLElement>('.text-box[data-box-id]')){const h=el.getBoundingClientRect().height/camera.scale;if(el.dataset.boxId&&Number.isFinite(h)&&h>0&&h<=100000)heights[el.dataset.boxId]=h}
    const result=api().execute({...c,heights:{...heights,...c.heights}})
    refresh();setEditTarget(null);setSelections(old=>({...old,[activeId!]:result.sectionIds.length?[]:result.placements.map(p=>p.id)}));setSectionIds(result.sectionIds);close();return true
   }
   if(c.type==='groupSections'){const section=api().execute(c);refresh();setSectionIds([section.id]);close();return true}
   if(c.type==='setTextRole'){const result=api().execute(c);setLayoutWarning(result.find(p=>(p as Placement&{layoutWarning?:string}).layoutWarning)?'Spacing blocked by protected or neighbouring material':null)}else api().execute(c);refresh();if(c.type==='deleteSection')setSectionIds([]);if(c.type==='trash')setSelections(old=>({...old,[activeId!]:[]}));close();return true})===true}
 const navigate=(p:Placement)=>{if(edits.current.size)return;switchWorkspace(p.workspaceId);const el=document.querySelector('.canvas-viewport')?.getBoundingClientRect();changeCamera(p.workspaceId,{x:(el?.width??800)/2-p.x-p.width/2,y:(el?.height??600)/2-p.y-50,scale:1});setSelections(old=>({...old,[p.workspaceId]:[p.id]}))}
 const searchItems=(query:string):PaletteItem[]=>api().execute({type:'search',query}).map(r=>({id:r.id,label:documentText(r.content).replace(/\s+/g,' ').slice(0,100)||r.locations[0].url||'Image',detail:r.kind==='draft'?'Draft · '+workspaces.find(w=>w.id===r.locations[0].workspaceId)?.name:r.locations.length+' location(s)',icon:'search',category:r.kind==='draft'?'Drafts':'Shared material',workspaceIds:r.locations.map(p=>p.workspaceId),action:()=>open({type:'searchPreview',result:r})}))
 const updateTheme=(value:Theme)=>{attempt(()=>{api().execute({type:'theme',value});setTheme(value)})}
 const requestPlacement=(mode:'text'|'image'|'link')=>{if(!activeId||edits.current.size)return;previousFocus.current=null;close();setPlacementRequest(old=>({mode,seq:(old?.seq??0)+1}))}
 const createMaterial=(kind:'text'|'table'|'checklist'|'code',size?:[number,number])=>{
   if(kind==='text'){requestPlacement('text');return}
   if(kind==='table'&&!size){open({type:'tableSize'});return}
   if(!activeId)return
   const el=document.querySelector('.canvas-viewport')?.getBoundingClientRect(),width=kind==='table'?440:360
   const p=add({x:((el?.width??800)/2-camera.x)/camera.scale-width/2,y:((el?.height??600)/2-camera.y)/camera.scale-24,width},initialStructured(kind,size))
   if(p){if(size)previousFocus.current=null;setSelections(old=>({...old,[p.workspaceId]:[p.id]}));setEditTarget(p.id);close()}
 }
 const selectValid=()=>view?.placements.filter(p=>selected.includes(p.id))??[]
 const structuralAction=(kind:'group'|'ungroup')=>{
  if(!view)return
  const state=sectionIds.length?sectionStructuralSelection(view,sectionIds):structuralSelection(view,selected)
  if(state.disabled||state.kind!==kind)return
  if(sectionIds.length)command(kind==='group'?{type:'groupSections',ids:sectionIds}:{type:'deleteSection',id:sectionIds[0]})
  else command(kind==='group'?{type:'group',ids:selected,exact:true}:{type:'ungroup',ids:selected})
 }
 const duplicateSelected=()=>{if(sectionIds.length)command({type:'duplicateTargets',targets:sectionIds.map(id=>({kind:'section',id}))});else if(selected.length)command({type:'duplicateTargets',exact:true,targets:selected.map(id=>({kind:'placement',id}))})}
 const shortcutAction:Record<ShortcutId,()=>void>={
  search:()=>open({type:'palette'}),settings:()=>open({type:'settings'}),undo:()=>undo(),redo:()=>undo(true),
  newWorkspace:()=>open({type:'create'}),newText:()=>createMaterial('text'),newTable:()=>createMaterial('table'),newChecklist:()=>createMaterial('checklist'),newCode:()=>createMaterial('code'),
  ungroup:()=>structuralAction('ungroup'),group:()=>structuralAction('group'),duplicate:duplicateSelected,
  connect:()=>{if(view&&selected.length===2){const [a,b]=projected(createConnectionGraph(view),{kind:'placement',id:selected[0]},{kind:'placement',id:selected[1]});command({type:'connect',fromId:a.id,toId:b.id,fromKind:a.kind,toKind:b.kind})}},lock:()=>{const p=selectValid();if(p.length)command({type:'flags',ids:p.map(x=>x.id),patch:{locked:!p.every(x=>x.locked||groupLocked(x))}})},
  sidebar:()=>activatePanel('sidebar','keyboard'),details:()=>activatePanel('details','keyboard'),review:()=>open({type:'agentRequests'}),pull:()=>open({type:'pull',geometry:{x:120,y:120,width:260}}),push:()=>open({type:'push'}),focus:()=>{const p=selectValid()[0];if(p)navigate(p)},trash:()=>{if(selected.length)command({type:'trash',ids:selected})},recovery:()=>open({type:'recovery'})
 }
 const keyboard=useRef<(e:KeyboardEvent)=>void>(()=>{})
 keyboard.current=e=>{
   if(document.querySelector("dialog.developer[open]"))return
   if((e.target as HTMLElement)?.closest?.("[data-keybinding-capture]"))return
   if(e.key==='Tab'&&modal&&modal.type!=='palette'&&!document.querySelector('[data-slot=dialog-popup]')){const dialog=document.querySelector('[aria-modal=true]');if(dialog){const focusable=[...dialog.querySelectorAll<HTMLElement>('button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex="0"]')].filter(el=>el.getClientRects().length);const first=focusable[0],last=focusable.at(-1);if(e.shiftKey&&document.activeElement===first&&last){e.preventDefault();last.focus()}else if(!e.shiftKey&&document.activeElement===last&&first){e.preventDefault();first.focus()}}}
   if(e.key==='Escape'&&modal){if(modal.type==='palette'||document.querySelector('[data-slot=dialog-popup]')||document.querySelector('[data-open]:is([data-slot=select-popup],[data-slot=menu-popup],[data-slot=popover-popup])'))return;e.preventDefault();close();return}
   if(!modal&&selected.length&&['Backspace','Delete'].includes(e.key)&&(e.target as HTMLElement)?.closest('.canvas-viewport')&&!(e.target as HTMLElement)?.closest('input,textarea,select,[contenteditable=true]')){e.preventDefault();command({type:'trash',ids:selected});return}
   if(!(e.metaKey||e.ctrlKey)||e.isComposing)return
   const id=(Object.keys(ui.shortcuts) as ShortcutId[]).find(k=>matchShortcut(e,ui.shortcuts[k]))
   if(!id)return
   if((id==='sidebar'||id==='details')&&(!panelsAvailable||e.repeat||e.isComposing||edits.current.size||document.querySelector('[data-open]:is([data-slot=select-popup],[data-slot=menu-popup],[data-slot=popover-popup])')))return
   const target=e.target as HTMLElement,plain=target.closest?.('input,textarea,select'),rich=target.closest?.('[contenteditable=true]')
   if(modal&&id!=='search'&&id!=='settings')return
   if((plain||rich)&&!((id==='undo'||id==='redo')&&target.closest('.table-scroll textarea'))&&id!=='search'&&id!=='settings'&&!(rich&&!modal&&(id==='undo'||id==='redo')))return
   e.preventDefault();e.stopPropagation();shortcutAction[id]()
 }
 useEffect(()=>{const listener=(e:KeyboardEvent)=>keyboard.current(e);window.addEventListener('keydown',listener,true);return ()=>window.removeEventListener('keydown',listener,true)},[])
 useEffect(()=>{
  const paste=(e:ClipboardEvent)=>{
   if(document.querySelector('dialog.developer[open]'))return
   const target=e.target as HTMLElement,data=e.clipboardData
   if(modal||edits.current.size||!activeId||!data||target.closest('input,textarea,select'))return
   const canvas=document.querySelector<HTMLElement>('.canvas-viewport')
   if(!canvas)return
   if(Array.from(data.files).some(f=>f.type.startsWith('image/'))){
    e.preventDefault();e.stopPropagation()
    const b=canvas.getBoundingClientRect()
    drop(data,{x:(b.width/2-camera.x)/camera.scale-160,y:(b.height/2-camera.y)/camera.scale-100,width:320})
    return
   }
   if(!canvas.contains(target)||target.closest('[contenteditable=true]'))return
   const source=data.getData('text/plain')
   if(source){e.preventDefault();open({type:'import',source})}
  }
  window.addEventListener('paste',paste,true)
  return()=>window.removeEventListener('paste',paste,true)
 },[modal,activeId,camera])
 const onResize=(e:PointerEvent)=>{e.preventDefault();resize.current={start:e.clientX,width:sidebarWidth};e.currentTarget.setPointerCapture(e.pointerId)}
 const onDetailsResize=(e:PointerEvent)=>{e.preventDefault();detailsResize.current={start:e.clientX,width:detailsWidth};e.currentTarget.setPointerCapture(e.pointerId)}
 const onResizeMove=(e:PointerEvent)=>{if(detailsResize.current)setDetailsWidth(Math.max(240,Math.min(480,detailsResize.current.width-(e.clientX-detailsResize.current.start)/(ui.appZoom/100))));if(resize.current)setSidebarWidth(Math.max(208,Math.min(420,resize.current.width+(e.clientX-resize.current.start)/(ui.appZoom/100))))}
 const items:PaletteItem[]=[
  {id:'agent-requests',label:'Requests — agents and Push reviews',icon:'inbox',action:()=>open({type:'agentRequests'})},
  {id:'import',label:'Import material',icon:'file',action:()=>open({type:'import'})},
  {id:'export',label:'Export material',icon:'file',action:()=>open({type:'export'})},
  {id:'workspace-trash',label:'Trash — workspaces and elements',icon:'trash',action:()=>open({type:'workspaceTrash'})},
  ...workspaces.map(w=>({id:'delete:'+w.id,label:'Delete / Move '+w.kind+' '+w.name+' to Trash',icon:'trash',action:()=>requestTrash(w)})),
  ...(activeId?[{id:'pin-current',label:nav.pinned.includes(activeId)?'Unpin current workspace':'Pin current workspace',icon:'bookmark',action:()=>{setNav(api().execute({type:'pinWorkspace',id:activeId}));close()}}]:[]),
  {id:'new-project',label:'New project',icon:'plus',action:()=>open({type:'createProject'})},
  {id:'new',label:'New workspace',detail:shortcutDisplay(ui.shortcuts.newWorkspace),icon:'plus',action:()=>shortcutAction.newWorkspace()},
  {id:'settings',label:'Settings',detail:shortcutDisplay(ui.shortcuts.settings),icon:'settings',action:()=>open({type:'settings'})},
  {id:'details',label:'Toggle thread details',detail:shortcutDisplay(ui.shortcuts.details),icon:'sidebar',disabled:!panelsAvailable,disabledReason:'Thread details requires an open canvas',action:origin=>{close();activatePanel('details',origin??'keyboard')}},
  {id:'sidebar',label:collapsed?'Expand sidebar':'Collapse sidebar',detail:shortcutDisplay(ui.shortcuts.sidebar),icon:'sidebar',disabled:!panelsAvailable,disabledReason:'Sidebar is required for navigation',action:origin=>{close();activatePanel('sidebar',origin??'keyboard')}},
  {id:'open-trash',label:'Open Trash',icon:'trash',action:()=>open({type:'workspaceTrash'})},
  {id:'recovery',label:'Commits, forks and recycle bin',icon:'inbox',action:()=>open({type:'recovery'})},
  ...(['text','table','checklist','code'] as const).map(kind=>({id:'new-'+kind,label:'Add '+kind,detail:shortcutDisplay(ui.shortcuts[('new'+kind[0].toUpperCase()+kind.slice(1)) as ShortcutId]),icon:'text',action:()=>createMaterial(kind)})),
  {id:'capture-image',label:'Add image',icon:'plus',action:()=>requestPlacement('image')},
  {id:'capture-link',label:'Add hyperlink',icon:'link',action:()=>requestPlacement('link')},
  {id:'capture',label:'Capture image or link',icon:'plus',action:()=>open({type:'capture',geometry:{x:120,y:120,width:260}})},
  ...(selected.length===2?[{id:'connect-selected',label:'Connect selected elements',detail:'C',icon:'link',action:()=>command({type:'connect',fromId:selected[0],toId:selected[1]})} as PaletteItem]:[]),
  ...((selected.length||sectionIds.length)?[{id:'duplicate-selected',label:sectionIds.length?'Duplicate selected sections':'Duplicate selected elements',icon:'plus',action:duplicateSelected} as PaletteItem]:[]),
  ...(selected.length?[{id:'actions',label:'Selected material actions',icon:'settings',action:()=>open({type:'actions'})} as PaletteItem]:[]),
  ...(selected.length?[{id:'group-selected',label:'Group selected',icon:'plus',action:()=>shortcutAction.group()},{id:'ungroup-selected',label:'Ungroup selected',icon:'plus',action:()=>shortcutAction.ungroup()},{id:'tidy-selected',label:'Tidy selection',icon:'plus',action:()=>command({type:'tidy',ids:selected})},{id:'delete-selected',label:'Delete selected to Trash',icon:'trash',action:()=>shortcutAction.trash()},{id:'lock-selected',label:'Lock or unlock selection',icon:'lock',action:()=>shortcutAction.lock()},{id:'focus-selected',label:'Focus selected',icon:'search',action:()=>shortcutAction.focus()}] as PaletteItem[]:[]),
  {id:'branch',label:'Branch workspace',icon:'plus',action:()=>open({type:'recovery'})},
  {id:'pull',label:'Pull material',icon:'link',action:()=>open({type:'pull',geometry:{x:120,y:120,width:260}})},
  {id:'push',label:'Push material or connections',icon:'arrow',action:()=>open({type:'push'})},
  {id:'undo',label:'Undo',detail:shortcutDisplay(ui.shortcuts.undo),icon:'undo',action:()=>{undo();close()}},
  {id:'redo',label:'Redo',detail:'⇧⌘Z',icon:'redo',action:()=>{undo(true);close()}},
  ...workspaces.map(w=>({id:w.id,label:w.name,detail:w.kind,icon:w.kind.toLowerCase(),category:'Workspaces',workspaceIds:[w.id],action:()=>switchWorkspace(w.id)}))
 ]
 const phases=[
  ['new','new-project','new-text','new-table','new-checklist','new-code','capture-image','capture-link','capture','import'],
  ['duplicate-selected','connect-selected','actions','delete-selected','lock-selected','undo','redo'],
  ['group-selected','ungroup-selected','tidy-selected'],
  ['focus-selected','pin-current','sidebar'],
  ['branch','pull','push','export'],
  ['agent-requests','recovery','workspace-trash','open-trash'],
  ['settings']
 ]
 const rank=(item:PaletteItem)=>{const phase=phases.findIndex(p=>p.includes(item.id));return phase<0?item.id.startsWith('delete:')?1:3:phase}
 items.sort((a,b)=>rank(a)-rank(b))
 const referenceItems=modal?.type==='reference'?[...workspaces.map(w=>({id:w.id,label:w.name,detail:w.kind,icon:w.kind.toLowerCase(),action:()=>{const insert=modal.insert;close();insert(w)}})),{id:'literal-at',label:'Insert @ as text',icon:'text',action:()=>{const insert=modal.insert;close();insert(null)}}]:[]
 const activeProject=activeId?nav.projects.find(p=>p.id===nav.membership[activeId]):undefined
 const saveFailed=!!saveError||!!error?.unsaved||!!error?.save
 const saveBusy=saving||dropSaves>0
 const saveLabel=saveFailed?'Not saved':saveBusy?'Saving locally':'Saved locally'
 const SaveIcon=saveFailed?AlertCircleIcon:saveBusy?LoaderCircleIcon:CheckCircle2Icon
 const target=modal?.type==='preview'?workspaces.find(w=>w.id===modal.reference.targetId&&w.kind===modal.reference.targetKind):null
 const trashTarget=modal?.type==='preview'?trashed.find(w=>w.id===modal.reference.targetId):null
 const targetView=target?api().execute({type:'read',id:target.id}):null
 return <TypographyContext.Provider value={{ui,membership:nav.membership}}><div className="app-shell" onPointerMove={onResizeMove} onPointerUp={()=>{if(detailsResize.current)updateUI({detailsWidth});detailsResize.current=null;if(resize.current)updateUI({sidebarWidth});resize.current=null}} onPointerCancel={()=>{if(detailsResize.current)updateUI({detailsWidth});detailsResize.current=null;if(resize.current)updateUI({sidebarWidth});resize.current=null}}>
  <header className="titlebar">
   <div data-app-sidebar data-collapsed={collapsed} className="ll3nn-sidebar-titlebar relative flex h-full shrink-0 items-center gap-1" style={{paddingLeft:nativeTitlebarControlsInset(ui.appZoom),paddingRight:collapsed?0:12,width:collapsed?undefined:sidebarWidth}}>
   {!collapsed&&<SidebarStageBackdrop variant="nightly"/>}
   <ChromeButton ref={sidebarToggle} variant="ghost" size="icon-sm" className="titlebar-sidebar-toggle no-drag relative z-10" title={!panelsAvailable?"Sidebar is required for navigation":"Toggle main sidebar"+(ui.shortcuts.sidebar?" ("+shortcutDisplay(ui.shortcuts.sidebar)+")":"")} disabled={!panelsAvailable} aria-pressed={!collapsed} aria-label={collapsed?'Expand sidebar':'Collapse sidebar'} onClick={e=>activatePanel('sidebar',clickPanelOrigin(e.detail))}><PanelLeftIcon className="size-4"/></ChromeButton>
   {!collapsed&&<><span className="relative z-10 min-w-0 truncate text-sm font-semibold tracking-tight text-white">ll3nn</span><div className="relative z-10 flex items-center"><ChromeButton variant="ghost" size="icon-sm" aria-label="Go back" disabled={!back.some(id=>workspaces.some(w=>w.id===id))} onClick={()=>stepNavigation('back')}><Icon name="back"/></ChromeButton><ChromeButton variant="ghost" size="icon-sm" aria-label="Go forward" disabled={!forward.some(id=>workspaces.some(w=>w.id===id))} onClick={()=>stepNavigation('forward')}><Icon name="forward"/></ChromeButton></div></>}
   </div>
   <div className="breadcrumb">{requestsOpen?<span className="breadcrumb-workspace">Requests</span>:view&&<><span className="breadcrumb-project"><ProjectIdentity name={activeProject?.name}/><span>{activeProject?.name??"No project"}</span></span><span aria-hidden="true" className="breadcrumb-separator">/</span><span className="breadcrumb-workspace" title={view.kind+" · "+view.name}>{view.name}</span></>}</div>
   <div className="titlebar-right"><ChromeButton ref={detailsToggle} className="icon-button no-drag" title={!panelsAvailable?"Thread details requires an open canvas":"Thread details"+(ui.shortcuts.details?" ("+shortcutDisplay(ui.shortcuts.details)+")":"")} disabled={!panelsAvailable} aria-label={detailsOpen?'Hide details':'Show details'} aria-pressed={detailsOpen} onClick={e=>activatePanel('details',clickPanelOrigin(e.detail))}><SquareMenuIcon className="size-4"/></ChromeButton>{collapsed&&<ChromeButton className="icon-button no-drag review-button" aria-label="Requests" title="Requests" onClick={()=>open({type:'agentRequests'})}><Icon name="inbox"/>{pending+agentPending>0&&<span className="notification-count">{pending+agentPending}</span>}</ChromeButton>}{syncPending&&<ChromeButton variant="ghost-muted" size="sm" className="backup-cue" title="Knowledge changes pending" aria-label="Knowledge changes pending" onClick={()=>open({type:'settings',tab:'GitHub synchronisation'})}><GitBranchIcon className="size-4"/><span>Knowledge changes pending</span></ChromeButton>}{backupNeeded&&<ChromeButton variant="ghost-muted" size="sm" className="backup-cue" title="Set up backup" aria-label="Set up backup" onClick={()=>open({type:'settings',tab:'Storage and recovery'})}><HardDriveIcon className="size-4"/><span>Set up backup</span></ChromeButton>}<span className="save-state" role="status" aria-label={saveLabel} title={saveLabel}><SaveIcon aria-hidden className={saveBusy&&!saveFailed?"size-4 animate-spin":"size-4"}/></span></div>
  </header>
  <div className="shell-content relative">
   <Sidebar statuses={statuses} snoozedUntil={nav.snoozedUntil} onSnooze={(id,until)=>attempt(()=>setNav(api().execute({type:'snoozeWorkspace',id,until})))} projects={nav.projects} membership={nav.membership} settled={nav.settled} onSettle={(id,settled)=>attempt(()=>setNav(api().execute({type:"settleWorkspace",id,settled})))} onMove={(id,projectId)=>attempt(()=>setNav(api().execute({type:"moveWorkspaceProject",id,projectId})))} onNewProject={()=>open({type:"createProject"})} requestCount={pending+agentPending} newThreadShortcutLabel={shortcutDisplay(ui.shortcuts.newWorkspace)} pinned={nav.pinned} recent={nav.recent} onPin={id=>setNav(api().execute({type:'pinWorkspace',id}))} workspaces={workspaces} activeId={activeId} width={sidebarWidth} collapsed={collapsed} folded={ui.folded} onFold={folded=>updateUI({folded})} onOpen={switchWorkspace} onNew={()=>open({type:'create'})} onSearch={()=>open({type:'palette'})} onSettings={()=>open({type:'settings'})} onResize={onResize} onRename={w=>open({type:'rename',workspace:w})} onTrash={requestTrash} onOpenTrash={()=>open({type:'workspaceTrash'})} onReviews={()=>open({type:'reviews'})} onRequests={()=>open({type:'agentRequests'})}/>
   {requestsModal?<AgentRequests listFirst={requestsModal.type==="agentRequests"} canResolve={()=>!edits.current.size} workspaceId={requestsModal.type==='reviews'?requestsModal.workspaceId??activeId??undefined:undefined} initialProposalId={requestsModal.type==='reviews'?requestsModal.proposalId:undefined} onClose={close} onResolved={()=>{if(!edits.current.size){refresh();setAgentPending(api().execute({type:'agentPendingCount'}));setReviewEpoch(v=>v+1)}}} onJump={(id,ids)=>{attempt(()=>{const items=api().execute({type:'read',id}).placements.filter(p=>ids.includes(p.id));if(items.length&&!edits.current.size){navigate(items[0]);setSelections(old=>({...old,[id]:items.map(p=>p.id)}))}})}}/>:view?<Workspace projectId={nav.membership[view.id]??null} renderDetails={detailsOpen?tools=><DetailsPanel tools={tools} view={view} selected={selected} width={detailsWidth} onResize={onDetailsResize} onClose={()=>activatePanel('details','pointer')} onCommand={command} onActions={()=>open({type:'actions'})} onRecovery={()=>open({type:'recovery'})} onSection={id=>open({type:'section',id})} onFocus={navigate} onReviews={()=>open({type:'reviews'})}/>:undefined} key={view.id} sectionIds={sectionIds} onSectionSelect={setSectionIds} placementRequest={placementRequest} onPlacementConsumed={()=>setPlacementRequest(null)} editTarget={editTarget} onDiscard={discardEmpty} ui={ui} view={view} workspaces={[...workspaces,...trashed]} camera={camera} onCamera={c=>changeCamera(view.id,c)} onAdd={add} onPull={geometry=>open({type:'pull',geometry})} onPush={()=>open({type:'push',selectionOnly:true})} onActions={()=>open({type:'actions'})} onCapture={(geometry,kind)=>open({type:'capture',geometry,kind,workspaceId:activeId??undefined})} onBranch={()=>open({type:'recovery'})} onOwnership={(id,originId)=>{const source=workspaces.find(w=>w.id===id);if(!source)return;const p=api().execute({type:'read',id}).placements.find(p=>p.id===originId);if(p)navigate(p);else switchWorkspace(id)}} onDropMaterial={drop} onRefresh={()=>refresh()} onEdit={edit} onSection={c=>command(c)} onCreateTable={()=>createMaterial('table')} onSectionActions={(id,deleteIntent)=>open({type:'section',id,deleteIntent})} onTransform={(ids,anchor,delta,scale,sectionId,heights,scaledHeights,bypassSpacing,membershipTarget)=>{if(!edits.current.size){const request={type:'transformSelection' as const,exact:true,heights,scaledHeights,bypassSpacing,ids,anchor,delta,scale,sectionId,membershipTarget};if(membershipTarget!==undefined||sectionId!==undefined&&view.placements.some(p=>ids.includes(p.id)&&p.sectionId!==sectionId))command(request);else attempt(()=>{api().execute(request);refresh()})}}} onConnect={(from,to)=>{if(!edits.current.size)attempt(()=>{api().execute({type:'connect',fromId:from.id,toId:to.id,fromKind:from.kind,toKind:to.kind});refresh()})}} onPreview={r=>open({type:'preview',reference:r})} onMention={insert=>open({type:'reference',insert})} selected={selected} onSelect={ids=>setSelections(old=>({...old,[view.id]:ids}))}/>:<main className="empty-library"><h2>Your local library</h2><button className="primary-button" onClick={()=>open({type:'create'})}>New workspace</button><button className="secondary-button" onClick={()=>open({type:'workspaceTrash'})}>Open Trash</button></main>}

  </div>
  {notice&&<div className="trash-toast" role="status"><span>{notice.name} moved to Trash</span><button onClick={()=>restoreWorkspace(notice.id)}>Undo</button><button className="icon-button" aria-label="Dismiss notification" onClick={()=>setNotice(null)}><Icon name="x"/></button></div>}
  {(modal?.type==='import'||modal?.type==='export')&&<PortableDialog mode={modal.type} source={modal.type==='import'?modal.source:undefined} view={view} selected={selected} onClose={close} onImported={(id,ids)=>{refresh(id);setSelections(old=>({...old,[id]:ids}));api().execute({type:'activeWorkspace',id})}}/>}
  {modal?.type==='workspaceTrash'&&<WorkspaceTrash active={workspaces} onClose={close} onRestore={restoreWorkspace} onRefresh={()=>refresh()}/>}
  {modal?.type==='confirmWorkspaceTrash'&&<ConfirmWorkspaceTrash impact={modal.impact} onCancel={close} onConfirm={confirmTrash}/>}
  {layoutWarning&&<div role="status" className="error-toast"><span>{layoutWarning}</span><button aria-label="Dismiss spacing warning" onClick={()=>setLayoutWarning(null)}>Dismiss</button></div>}
  {saveError&&<div role="alert" className="error-toast save-error"><span>Unsaved text: {saveError}. Save or retry unsaved edits before arranging, leaving the canvas or resolving requests.</span><button onClick={savePending}>Retry save</button></div>}
  {error&&<div role="alert" className="error-toast"><span>{error.unsaved?'Save failed: ':''}{error.message}</span><button onClick={error.retry}>Retry</button>{!error.unsaved&&<button className="icon-button" aria-label="Dismiss error" onClick={()=>setError(null)}><Icon name="x"/></button>}</div>}
  {modal?.type==='pull'&&activeId&&<PullDialog workspaces={workspaces} destination={activeId} geometry={modal.geometry} initialSource={modal.initialSource} onConfirm={pull} onClose={close}/>}
  {modal?.type==='push'&&view&&<PushDialog workspaces={workspaces} view={view} selected={selected} selectionOnly={modal.selectionOnly} onConfirm={push} onClose={close}/>}
  {modal?.type==='recovery'&&view&&<Recovery view={view} workspaces={workspaces} onClose={close} onRefresh={()=>refresh()} onFork={switchWorkspace}/>}
  {modal?.type==='section'&&view&&view.sections?.some(s=>s.id===modal.id)&&<SectionActions deleteIntent={modal.deleteIntent} section={view.sections.find(s=>s.id===modal.id)!} view={view} onClose={close} onCommand={command}/>}
  {modal?.type==='actions'&&view&&selected.length>0&&<MaterialActions view={view} selected={selected} onClose={close} onCommand={command}/>}
  {modal?.type==='capture'&&modal.workspaceId&&<Capture workspaceId={modal.workspaceId} workspaces={workspaces} geometry={modal.geometry} kind={modal.kind} onClose={close} onCaptured={captured}/>}
  {modal?.type==='searchPreview'&&<SearchPreview result={modal.result} workspaces={workspaces} activeId={activeId} onClose={close} onNavigate={navigate} onPull={p=>open({type:'pull',initialSource:p,geometry:{x:120,y:120,width:p.width}})}/>}
  {modal?.type==='settings'&&<Settings activeWorkspaceId={activeId} membership={nav.membership} workspaces={workspaces} projects={nav.projects} initialTab={modal.tab} theme={theme} ui={ui} onUI={updateUI} onTypography={updateTypographyProfile} onTheme={updateTheme} onClose={close} onSwitch={()=>{const list=api().execute({type:'list'}),p=api().execute({type:'getPreferences'}),stored=api().execute({type:'uiSettings'}),nextNav=api().execute({type:'navigation'}),id=resolveStartup(stored.general,list,nextNav,p.activeWorkspace);if(id&&id!==p.activeWorkspace)api().execute({type:'activeWorkspace',id});setWorkspaces(list);setTrashed(api().execute({type:'listTrashedWorkspaces'}));setActiveId(id);setView(id?api().execute({type:'read',id}):null);setTheme(p.theme);const nextUI=stored.general.startupPanel==='remember'||stored.general.startupPanel===stored.canvasPanel?stored:api().execute({type:'setUISettings',patch:{canvasPanel:stored.general.startupPanel}});setUI(nextUI);setSidebarWidth(nextUI.sidebarWidth);setDetailsWidth(nextUI.detailsWidth);cameraWrites.current.clear();current.current.session=api().execute({type:'librarySession'});current.current.activeId=id;setError(null);setNotice(null);setCameras(nextUI.general.restoreCamera?api().execute({type:'cameraState'}):{});setNav(api().execute({type:'navigation'}));setBack([]);setForward([]);setSelections({});revisions.current.clear();close()}}/>}
  {modal?.type==='tableSize'&&<TableSize close={close} choose={(r,c)=>createMaterial('table',[r,c])}/>}
  {modal?.type==='palette'&&<CommandPalette key="palette" items={items} onClose={close} searchItems={searchItems} workspaces={workspaces}/>}
  {modal?.type==='reference'&&<CommandPalette key="reference" items={referenceItems} onClose={close} placeholder="Reference a workspace…"/>}
  {(modal?.type==='create'||modal?.type==='rename'||modal?.type==='createProject')&&<div className="overlay" onMouseDown={e=>{if(e.target===e.currentTarget)close()}}><form className="small-dialog" role="dialog" aria-modal="true" aria-label={modal.type==='rename'?'Rename workspace':modal.type==='createProject'?'New project':'New workspace'} onSubmit={e=>{e.preventDefault();create()}}><header className="modal-header"><strong>{modal.type==='rename'?'Rename workspace':modal.type==='createProject'?'New project':'New workspace'}</strong><button className="icon-button" type="button" aria-label="Close" onClick={close}><Icon name="x"/></button></header><div className="dialog-content">{modal.type==='create'&&<div className="segmented">{(['Universe','Canvas'] as const).map(k=><button type="button" key={k} className={kind===k?'active':''} onClick={()=>setKind(k)}><Icon name={k.toLowerCase()}/>{k}</button>)}</div>}{modal.type==="create"&&<label>Project<select value={projectId??""} onChange={e=>setProjectId(e.target.value||null)}><option value="">No project</option>{nav.projects.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label>}<label>Name<input autoFocus value={name} onChange={e=>setName(e.target.value)} placeholder={modal.type==='createProject'?'e.g. Research':kind==='Universe'?'e.g. Philosophy':'e.g. Video research'}/></label></div><footer className="dialog-footer"><button type="button" className="secondary-button" onClick={close}>Cancel</button><button type="submit" disabled={!name.trim()} className="primary-button">{modal.type==='rename'?'Save':'Create'}</button></footer></form></div>}
  {modal?.type==='preview'&&<div className="overlay" onMouseDown={e=>{if(e.target===e.currentTarget)close()}}><section className="small-dialog" role="dialog" aria-modal="true" aria-label="Workspace preview"><header className="modal-header"><strong>{target?.name??trashTarget?.name??modal.reference.fallback}</strong><button className="icon-button" autoFocus aria-label="Close preview" onClick={close}><Icon name="x"/></button></header><div className="dialog-content preview-content">{targetView?<><small>{targetView.kind} · {targetView.placements.length} elements</small>{targetView.placements.slice(0,6).map(p=><div className="preview-card" key={p.id}><MaterialView placement={p} workspaces={workspaces} onPreview={r=>open({type:'preview',reference:r})} readonly/></div>)}</>:<p>{trashTarget? "This workspace is in Trash. Restore it to open it again.":"This workspace is unavailable. The saved reference is retained."}</p>}</div><footer className="dialog-footer"><button className="secondary-button" onClick={close}>Close</button>{trashTarget&&<button className="secondary-button" onClick={()=>open({type:'workspaceTrash'})}>Open Trash</button>}{target&&<button className="primary-button" onClick={()=>switchWorkspace(target.id)}>Open workspace</button>}</footer></section></div>}
 </div></TypographyContext.Provider>
}

function TableSize({choose,close}:{choose:(rows:number,columns:number)=>void;close:()=>void}){
 const [[rows,columns],setSize]=useState([2,2])
 return <div className="overlay"><section className="small-dialog" role="dialog" aria-modal="true" aria-label="Add table" style={{width:320}}>
  <header className="modal-header"><strong>{rows} rows × {columns} columns</strong><button onClick={close}>Cancel</button></header>
  <div className="table-picker">{Array.from({length:64},(_,i)=>{
   const r=Math.floor(i/8)+1,c=i%8+1
   return <button key={i} autoFocus={i===9} aria-label={r+' rows by '+c+' columns'} data-selected={r<=rows&&c<=columns}
    onFocus={()=>setSize([r,c])} onMouseEnter={()=>setSize([r,c])} onClick={()=>choose(r,c)}/>
  })}</div>
 </section></div>
}
