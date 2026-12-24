import {cn} from './cn'
import {Button} from './button'
import {EllipsisIcon,PinIcon,FolderIcon,LaptopIcon} from 'lucide-react'
import type {Workspace} from '../../core/types'
import type {MouseEvent,KeyboardEvent} from 'react'
export function SidebarThreadRow({workspace,active,pinned,onOpen,onMenu,searchIndex,highlighted}:{workspace:Workspace;searchIndex?:number;highlighted?:boolean;active:boolean;pinned:boolean;onOpen:()=>void;onMenu:(e:MouseEvent<HTMLElement>)=>void}){
 const rowSurfaceClassName=cn("group/sidebar-row relative w-full cursor-pointer overflow-hidden rounded-md text-left outline-none select-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",active||highlighted?"bg-sidebar-row-active text-sidebar-foreground light:ring-1 light:ring-inset light:ring-sidebar-border/70 forced-colors:outline-2 forced-colors:outline-solid forced-colors:-outline-offset-2":"bg-transparent text-sidebar-foreground hover:bg-sidebar-row-hover")
 return <li className="list-none py-0.5" data-thread-item={workspace.id}><div className={rowSurfaceClassName} data-sidebar-row={workspace.id} data-testid="sidebar-row-card" aria-current={active?'page':undefined}>
 <button id={searchIndex===undefined?undefined:`sidebar-thread-search-result-${searchIndex}`} data-slot="thread-card" className="relative z-10 flex w-full flex-col items-stretch px-(--sidebar-row-content-inset) py-(--sidebar-content-inset) text-left" title={workspace.name} aria-label={workspace.kind+' '+workspace.name} onClick={onOpen} onContextMenu={onMenu} onKeyDown={(e:KeyboardEvent<HTMLButtonElement>)=>{if(e.key==='ContextMenu'||e.shiftKey&&e.key==='F10'){e.preventDefault();e.currentTarget.dispatchEvent(new window.MouseEvent('contextmenu',{bubbles:true,clientX:e.currentTarget.getBoundingClientRect().right,clientY:e.currentTarget.getBoundingClientRect().bottom}))}}}>
 <span className="flex h-5 min-w-0 items-center gap-1.5 text-xs text-secondary-label"><FolderIcon className="size-4 shrink-0"/><span className="min-w-0 truncate">{workspace.kind}</span>{pinned&&<PinIcon className="size-3 shrink-0"/>}</span>
 <span className="flex h-5 min-w-0 items-center gap-1.5"><span className="min-w-0 flex-1 truncate text-sm font-medium text-sidebar-foreground/75">{workspace.name}</span></span>
 <span className="mt-0.5 flex min-h-4 min-w-0 items-center gap-1.5 overflow-x-clip text-xs text-secondary-label"><LaptopIcon className="size-3.5 shrink-0"/>ll3nn</span>
 </button><Button variant="ghost-muted" size="icon-xs" title={'Actions for '+workspace.name} aria-label={'Actions for '+workspace.name} onClick={onMenu} className="absolute right-1.5 top-1.5 z-20 opacity-0 group-hover/sidebar-row:opacity-100 group-focus-within/sidebar-row:opacity-100"><EllipsisIcon/></Button></div></li>
}
