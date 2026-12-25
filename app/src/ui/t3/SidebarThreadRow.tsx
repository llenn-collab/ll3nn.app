import {cn} from './cn'
import {PinIcon,LaptopIcon,CheckCircle2Icon,CircleDashedIcon,CircleHelpIcon,AlarmClockIcon,CircleDotDashedIcon,ClockIcon} from 'lucide-react'
import {elapsedLabel,type WorkspaceStatus} from '../workspaceStatus'
import {ContextMenu,ContextMenuTrigger,ContextMenuPopup} from './ContextMenu'
import {ThreadActionMenu} from './ThreadActionMenu'
import {ProjectIdentity} from './ProjectMonogram'
import type {Project} from '../../core/commands'
import type {Workspace} from '../../core/types'

export function SidebarThreadRow({workspace,active,pinned,onOpen,onRename,onPin,onTrash,searchIndex,highlighted,project,projects=[],settled=false,onSettle,onMove,working=false,status,snoozed,onSnooze}:{workspace:Workspace;status?:WorkspaceStatus;snoozed?:boolean;onSnooze?:(until:number|null)=>void;searchIndex?:number;highlighted?:boolean;active:boolean;pinned:boolean;onOpen:()=>void;onRename:()=>void;onPin:()=>void;onTrash:()=>void;project?:Project;projects?:Project[];settled?:boolean;working?:boolean;onSettle?:()=>void;onMove?:(id:string|null)=>void}){
 const searching=searchIndex!==undefined
 const state:WorkspaceStatus=status??{kind:working?'working':settled?'done':'idle'}
 const StateIcon=state.kind==='input'?CircleHelpIcon:state.kind==='done'?CheckCircle2Icon:state.kind==='woke'?AlarmClockIcon:state.kind==='waiting'?CircleDotDashedIcon:state.kind==='snoozed'?ClockIcon:CircleDashedIcon
 const label=state.kind==='idle'?'':state.kind[0].toUpperCase()+state.kind.slice(1)
 const elapsed=elapsedLabel(state.since)
 const rowSurfaceClassName=cn("group/sidebar-row relative w-full cursor-pointer overflow-hidden rounded-md text-left outline-none select-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",active||highlighted?"bg-sidebar-row-active text-sidebar-foreground light:ring-1 light:ring-inset light:ring-sidebar-border/70 forced-colors:outline-2 forced-colors:outline-solid forced-colors:-outline-offset-2":"bg-transparent text-sidebar-foreground hover:bg-sidebar-row-hover")
 const card=<button id={searchIndex===undefined?undefined:`sidebar-thread-search-result-${searchIndex}`} data-slot="thread-card" role={searching?"option":undefined} aria-selected={searching?!!highlighted:undefined} className="relative z-10 flex w-full flex-col items-stretch px-(--sidebar-row-content-inset) py-(--sidebar-content-inset) text-left" title={workspace.name} aria-label={workspace.kind+' '+workspace.name} onClick={onOpen} onKeyDown={e=>{if(!searching&&(e.key==='ContextMenu'||e.shiftKey&&e.key==='F10')){e.preventDefault();const r=e.currentTarget.getBoundingClientRect();e.currentTarget.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true,button:2,clientX:r.left,clientY:r.bottom}))}}}>
 <span className="flex h-5 min-w-0 items-center gap-1.5 text-xs text-secondary-label"><ProjectIdentity name={project?.name}/><span className="min-w-0 truncate">{project?.name??"No project"}</span>{pinned&&<PinIcon className="size-3 shrink-0"/>}{label?<span className={"workspace-status "+state.kind}><StateIcon className="size-3.5"/><span>{label}</span>{(state.kind==="working"||state.kind==="waiting")&&elapsed&&<span>{elapsed}</span>}</span>:elapsed&&<span className="workspace-status idle">{elapsed}</span>}</span>
 <span className="flex h-5 min-w-0 items-center gap-1.5"><span className="min-w-0 flex-1 truncate text-sm font-normal text-sidebar-foreground/90">{workspace.name}</span></span>
 <span className="mt-0.5 flex min-h-4 min-w-0 items-center gap-1.5 overflow-x-clip text-xs text-secondary-label"><LaptopIcon className="size-3.5 shrink-0"/>ll3nn<span className="ml-auto truncate">{workspace.kind}</span>{!!state.count&&<span className="workspace-request-count" title={state.count+" pending requests"}>{state.count}</span>}</span>
 </button>
 return <li role={searching?"presentation":undefined} className="list-none py-0.5" data-thread-item={workspace.id}><div className={rowSurfaceClassName} data-sidebar-row={workspace.id} data-testid="sidebar-row-card" aria-current={active?'page':undefined}>
 {searching?card:<ContextMenu><ContextMenuTrigger render={card}/><ContextMenuPopup><ThreadActionMenu pinned={pinned} settled={settled} snoozed={!!snoozed} active={active} projects={projects} onPin={onPin} onRename={onRename} onTrash={onTrash} onSettle={onSettle} onMove={onMove} onSnooze={onSnooze}/></ContextMenuPopup></ContextMenu>}</div></li>
}
