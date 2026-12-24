import {cn} from './cn'
import {Button} from './button'
import {EllipsisIcon,PinIcon,LaptopIcon,PencilIcon,PinOffIcon,Trash2Icon} from 'lucide-react'
import {useState} from 'react'
import {Menu,MenuTrigger,MenuPopup,MenuItem,MenuSeparator} from './menu'
import {ProjectMonogram} from './ProjectMonogram'
import type {Workspace} from '../../core/types'

export function SidebarThreadRow({workspace,active,pinned,onOpen,onRename,onPin,onTrash,searchIndex,highlighted}:{workspace:Workspace;searchIndex?:number;highlighted?:boolean;active:boolean;pinned:boolean;onOpen:()=>void;onRename:()=>void;onPin:()=>void;onTrash:()=>void}){
 const [menuOpen,setMenuOpen]=useState(false)
 const searching=searchIndex!==undefined
 const rowSurfaceClassName=cn("group/sidebar-row relative w-full cursor-pointer overflow-hidden rounded-md text-left outline-none select-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",active||highlighted?"bg-sidebar-row-active text-sidebar-foreground light:ring-1 light:ring-inset light:ring-sidebar-border/70 forced-colors:outline-2 forced-colors:outline-solid forced-colors:-outline-offset-2":"bg-transparent text-sidebar-foreground hover:bg-sidebar-row-hover")
 return <li role={searching?"presentation":undefined} className="list-none py-0.5" data-thread-item={workspace.id}><div className={rowSurfaceClassName} data-sidebar-row={workspace.id} data-testid="sidebar-row-card" aria-current={active?'page':undefined}>
 <button id={searchIndex===undefined?undefined:`sidebar-thread-search-result-${searchIndex}`} data-slot="thread-card" role={searching?"option":undefined} aria-selected={searching?!!highlighted:undefined} className="relative z-10 flex w-full flex-col items-stretch px-(--sidebar-row-content-inset) py-(--sidebar-content-inset) text-left" title={workspace.name} aria-label={workspace.kind+' '+workspace.name} onClick={onOpen} onContextMenu={e=>{e.preventDefault();if(!searching)setMenuOpen(true)}} onKeyDown={e=>{if(!searching&&(e.key==='ContextMenu'||e.shiftKey&&e.key==='F10')){e.preventDefault();setMenuOpen(true)}}}>
 <span className="flex h-5 min-w-0 items-center gap-1.5 text-xs text-secondary-label"><ProjectMonogram text={workspace.kind==="Universe"?"U":"C"} color="neutral"/><span className="min-w-0 truncate">{workspace.kind}</span>{pinned&&<PinIcon className="size-3 shrink-0"/>}</span>
 <span className="flex h-5 min-w-0 items-center gap-1.5"><span className="min-w-0 flex-1 truncate text-sm font-medium text-sidebar-foreground/75">{workspace.name}</span></span>
 <span className="mt-0.5 flex min-h-4 min-w-0 items-center gap-1.5 overflow-x-clip text-xs text-secondary-label"><LaptopIcon className="size-3.5 shrink-0"/>ll3nn</span>
 </button>{!searching&&<Menu open={menuOpen} onOpenChange={setMenuOpen}><MenuTrigger render={<Button variant="ghost-muted" size="icon-xs" title={'Actions for '+workspace.name} aria-label={'Actions for '+workspace.name} className="absolute right-1.5 top-1.5 z-20 opacity-0 group-hover/sidebar-row:opacity-100 group-focus-within/sidebar-row:opacity-100 data-popup-open:opacity-100"/>}><EllipsisIcon/></MenuTrigger><MenuPopup align="end" sideOffset={4}><MenuItem onClick={onRename}><PencilIcon/>Rename</MenuItem><MenuItem onClick={onPin}>{pinned?<PinOffIcon/>:<PinIcon/>}{pinned?'Unpin':'Pin thread'}</MenuItem><MenuSeparator/><MenuItem variant="destructive" onClick={onTrash}><Trash2Icon/>Move to Trash…</MenuItem></MenuPopup></Menu>}</div></li>
}
