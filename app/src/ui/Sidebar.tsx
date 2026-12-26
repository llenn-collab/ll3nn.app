import {ProjectIdentity} from './t3/ProjectMonogram'
import {useEffect,useRef,useState,type PointerEvent,type KeyboardEvent,type ReactNode} from 'react'
import type {Project} from '../core/commands'
import type {Workspace,WorkspaceKind} from '../core/types'
import {SidebarThreadHeader} from './t3/SidebarThreadHeader'
import {SidebarContent,SidebarGroup,SidebarFooter,SidebarMenu,SidebarMenuItem} from './t3/sidebar-layout'
import {SidebarMenuButton} from './t3/sidebar-menu-button'
import type {WorkspaceStatus} from './workspaceStatus'
import {SidebarThreadRow} from './t3/SidebarThreadRow'
import {TooltipProvider} from './t3/tooltip'
import {Menu,MenuTrigger,MenuPopup,MenuItem,MenuSeparator,MenuRadioGroup,MenuRadioItem,MenuRadioItemIndicator} from './t3/menu'
import {CollapsibleSectionHeader} from './t3/CollapsibleSectionHeader'
import {useSearchQueryHistoryStore} from './t3/searchQueryHistoryStore'
import {SettingsIcon,GitPullRequestArrowIcon,InboxIcon,ListFilterIcon,Trash2Icon,CheckIcon} from 'lucide-react'
type Props={statuses?:Record<string,WorkspaceStatus>;projects?:Project[];membership?:Record<string,string>;settled?:string[];onSettle?:(id:string,settled:boolean)=>void;onSnooze?:(id:string,until:number|null)=>void;snoozedUntil?:Record<string,number>;onMove?:(id:string,projectId:string|null)=>void;onNewProject?:()=>void;newThreadShortcutLabel?:string;pinned:string[];recent:string[];onPin:(id:string)=>void;workspaces:Workspace[];activeId:string|null;width:number;collapsed:boolean;folded:Record<WorkspaceKind,boolean>;onFold:(folded:Record<WorkspaceKind,boolean>)=>void;onOpen:(id:string)=>void;onNew:()=>void;onSearch:()=>void;onSettings:()=>void;onResize:(e:PointerEvent)=>void;onRename:(w:Workspace)=>void;onTrash:(w:Workspace)=>void;onOpenTrash:()=>void;onReviews?:()=>void;onRequests?:()=>void;requestCount?:number}
export function Sidebar(p:Props){
 const [query,setQuery]=useState(''),[scope,setScope]=useState('All projects'),[highlight,setHighlight]=useState(0),[pinnedOpen,setPinnedOpen]=useState(true),[settledOpen,setSettledOpen]=useState(false),[workingOpen,setWorkingOpen]=useState(true)
 const search=useRef<HTMLInputElement>(null),history=useSearchQueryHistoryStore(),searching=!!query.trim()
 const ordered=[...p.workspaces].sort((a,b)=>Number(p.pinned.includes(b.id))-Number(p.pinned.includes(a.id))||(p.recent.includes(a.id)?p.recent.indexOf(a.id):Infinity)-(p.recent.includes(b.id)?p.recent.indexOf(b.id):Infinity)||b.createdAt-a.createdAt)
 const projects=p.projects??[],membership=p.membership??{},settled=p.settled??[]
 const rows=ordered.filter(w=>(scope==='All projects'||scope===(membership[w.id]??'No project'))&&w.name.toLowerCase().includes(query.trim().toLowerCase()))
 const activeIndex=Math.min(highlight,Math.max(0,rows.length-1))
 const activate=(w:Workspace)=>{history.remember(query);p.onOpen(w.id);setQuery('');setHighlight(0)}
 useEffect(()=>{
  if(searching&&!p.collapsed)document.getElementById('sidebar-thread-search-result-'+activeIndex)?.scrollIntoView?.({block:'nearest'})
 },[searching,activeIndex,p.collapsed,query,scope])
 const onSearchKeyDown=(e:KeyboardEvent<HTMLInputElement>)=>{
  if(e.nativeEvent.isComposing)return
  if(e.key==='Escape'){
   e.preventDefault()
   e.stopPropagation()
   if(searching){setQuery('');setHighlight(0)}
   else search.current?.blur()
   return
  }
  if(!searching||!rows.length)return
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){
   e.preventDefault()
   setHighlight(Math.max(0,Math.min(rows.length-1,activeIndex+(e.key==='ArrowDown'?1:-1))))
  }else if(e.key==='Enter'){e.preventDefault();activate(rows[activeIndex])}
 }
 if(p.collapsed)return null
 const utility=(label:string,icon:ReactNode,onClick?:()=>void)=>onClick?<SidebarMenuItem className="shrink-0"><SidebarMenuButton size="icon" aria-label={label} title={label} onClick={onClick}>{icon}</SidebarMenuButton></SidebarMenuItem>:null
 const renderRow=(w:Workspace,i?:number)=><SidebarThreadRow searchIndex={i} highlighted={i!==undefined&&activeIndex===i} key={w.id} workspace={w} status={p.statuses?.[w.id]} snoozed={!!p.snoozedUntil?.[w.id]} onSnooze={p.onSnooze?until=>p.onSnooze!(w.id,until):undefined} active={p.activeId===w.id} pinned={p.pinned.includes(w.id)} onOpen={()=>activate(w)} onRename={()=>p.onRename(w)} onPin={()=>p.onPin(w.id)} onTrash={()=>p.onTrash(w)} project={projects.find(project=>project.id===membership[w.id])} projects={projects} settled={settled.includes(w.id)} onSettle={p.onSettle?()=>p.onSettle!(w.id,!settled.includes(w.id)):undefined} onMove={p.onMove?id=>p.onMove!(w.id,id):undefined} working={!settled.includes(w.id)&&w.id===p.activeId&&w.kind==="Canvas"}/>
 const pinnedRows=rows.filter(w=>p.pinned.includes(w.id)&&!settled.includes(w.id))
 const working=rows.filter(w=>w.id===p.activeId&&w.kind==="Canvas"&&!settled.includes(w.id)&&!p.pinned.includes(w.id))
 const remaining=rows.filter(w=>!p.pinned.includes(w.id)&&!settled.includes(w.id)&&!working.some(x=>x.id===w.id))
 const settledRows=rows.filter(w=>settled.includes(w.id))
 return <TooltipProvider><aside data-app-sidebar data-slot="sidebar" data-state="expanded" aria-label="Sidebar" className="ll3nn-t3-sidebar relative flex h-full shrink-0 flex-col border-r border-sidebar-border bg-sidebar surface-grain text-sidebar-foreground" style={{width:p.width}}>
 <SidebarContent fixedHeader={<SidebarGroup className="z-[1]"><SidebarThreadHeader history={history} hasProjects projectScope={<Menu><MenuTrigger render={<SidebarMenuButton size="icon" className="size-7 shrink-0" aria-label="Filter projects" title="Filter projects"/>}><ListFilterIcon/></MenuTrigger><MenuPopup align="end"><MenuRadioGroup value={scope} onValueChange={v=>{setScope(v as typeof scope);setHighlight(0)}}>{[{id:'All projects',name:'All projects'},{id:'No project',name:'No project'},...projects].map(v=><MenuRadioItem key={v.id} value={v.id}><span className="flex items-center justify-between gap-2"><span className="flex min-w-0 items-center gap-2">{v.id!=='All projects'&&<ProjectIdentity name={projects.find(project=>project.id===v.id)?.name}/>}<span className="truncate">{v.name}</span></span><MenuRadioItemIndicator/></span></MenuRadioItem>)}</MenuRadioGroup><MenuSeparator/>{p.onNewProject&&<MenuItem onClick={p.onNewProject}>Add project</MenuItem>}</MenuPopup></Menu>} onNewThread={p.onNew} newThreadDisabled={false} newThreadShortcutLabel={p.newThreadShortcutLabel??'⌘⇧N'} newThreadInProjectShortcutLabel={null} showNewThreadInProjectHint={false} searchInputRef={search} searchQuery={query} onSearchQueryChange={v=>{setQuery(v);setHighlight(0)}} onSearchKeyDown={onSearchKeyDown} isSearching={searching} searchResultCount={rows.length} activeSearchResultIndex={activeIndex} onClearSearch={()=>{setQuery('');setHighlight(0)}}/></SidebarGroup>}>
 <SidebarGroup className="flex-1" role="presentation">
 {scope!=='All projects'&&<button type="button" className="flex h-7 items-center gap-2 rounded-md bg-sidebar-row-active px-2 text-xs text-sidebar-foreground hover:bg-sidebar-row-hover" onClick={()=>{setScope('All projects');setHighlight(0)}} aria-label="Clear project filter">
  <ProjectIdentity name={projects.find(project=>project.id===scope)?.name}/><span className="min-w-0 flex-1 truncate text-left">{projects.find(project=>project.id===scope)?.name??scope}</span><span aria-hidden>×</span>
 </button>}
 {searching?<ul role="listbox" aria-label="Thread search results" id="sidebar-thread-search-results" className="flex flex-col gap-px">{rows.map((w,i)=>renderRow(w,i))}</ul>:<>
 {pinnedRows.length>0&&<><CollapsibleSectionHeader expanded={pinnedOpen} accessory={<span className="tabular-nums font-normal">{pinnedRows.length}</span>} onClick={()=>setPinnedOpen(v=>!v)}>Pinned</CollapsibleSectionHeader>{pinnedOpen&&<ul aria-label="Pinned" className="flex flex-col gap-px">{pinnedRows.map(w=>renderRow(w))}</ul>}</>}
 {remaining.length>0&&<ul aria-label="Recent" className="flex flex-col gap-px">{remaining.map(w=>renderRow(w))}</ul>}

 </>}
 {rows.length===0&&<p className="px-2 py-6 text-center text-xs text-sidebar-muted-foreground">{query?'No threads found':'No threads yet'}</p>}
 </SidebarGroup>
 </SidebarContent>
 {!searching&&working.length>0&&<div className="px-2 pb-1"><CollapsibleSectionHeader expanded={workingOpen} accessory={<span className="tabular-nums font-normal">{working.length}</span>} onClick={()=>setWorkingOpen(v=>!v)}>Working</CollapsibleSectionHeader>{workingOpen&&<ul aria-label="Working" className="flex flex-col gap-px">{working.map(w=>renderRow(w))}</ul>}</div>}
 {!searching&&p.settled!==undefined&&<div className="px-2 pb-1"><CollapsibleSectionHeader expanded={settledOpen} accessory={<span className="tabular-nums font-normal">{settledRows.length}</span>} onClick={()=>setSettledOpen(v=>!v)}>Settled</CollapsibleSectionHeader>{settledOpen&&<ul aria-label="Settled" className="max-h-[35vh] overflow-y-auto flex flex-col gap-px">{settledRows.map(w=>renderRow(w))}</ul>}</div>}
 <SidebarFooter className="@container"><SidebarMenu className="flex-row items-center">{utility('Settings',<SettingsIcon/>,p.onSettings)}{utility('Requests',<><InboxIcon/>{!!p.requestCount&&<span className="notification-count" aria-hidden>{p.requestCount}</span>}</>,p.onRequests)}{utility('Trash',<Trash2Icon/>,p.onOpenTrash)}</SidebarMenu></SidebarFooter>
 <div className="sidebar-resizer" role="separator" aria-label="Resize sidebar" aria-orientation="vertical" onPointerDown={p.onResize}/>
 </aside></TooltipProvider>
}
