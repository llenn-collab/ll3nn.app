// The catalogue contains resolver output from the pinned T3 revision. Preserve
// its ordering/labels; only the explicit local callback map may perform writes.
import {Fragment} from 'react'
import {TextSearchIcon,SquareArrowOutUpRightIcon,SquareArrowDownLeftIcon,MessageSquarePlusIcon,PinIcon,PinOffIcon,CircleCheckIcon,ClockIcon,ListTreeIcon,PencilIcon,RefreshCwIcon,MailOpenIcon,UserPlusIcon,FolderIcon,MonitorUpIcon,FolderPlusIcon,TimerIcon,MessageSquareIcon,CopyIcon,HashIcon,GitBranchIcon,SettingsIcon,ArchiveIcon,TrashIcon,CheckIcon} from 'lucide-react'
import {fixtureById,type CatalogueFixture} from './catalogue'
import {ContextMenuItem,ContextMenuSeparator,ContextMenuSub,ContextMenuSubTrigger,ContextMenuSubPopup} from './ContextMenu'
import {ProjectIdentity} from './ProjectMonogram'
import type {Project} from '../../core/commands'
export type SourceMenuItem={id:string;label:string;disabled?:boolean;destructive?:boolean;separatorBefore?:boolean;detail?:string;icon?:string;checked?:boolean;children?:SourceMenuItem[]}
function validItem(v:unknown):v is SourceMenuItem {
 if(!v||typeof v!=='object')return false
 const i=v as SourceMenuItem
 return typeof i.id==='string'&&typeof i.label==='string'&&(!i.children||Array.isArray(i.children)&&i.children.every(validItem))
}
export function sourceMenu(f:CatalogueFixture|undefined):SourceMenuItem[]{
 const items=f?.expected
 return Array.isArray(items)&&items.length>0&&items.every(validItem)?items:[]
}
const prefix='menu.buildSidebarThreadMenuItems-'
function menuVariant(variant:string){return sourceMenu(fixtureById(prefix+variant))}
export function threadMenuSource(pinned:boolean,settled:boolean,snoozed:boolean):SourceMenuItem[]{
 const items=menuVariant('isSettled-'+Number(settled)+'-isSnoozed-'+Number(snoozed))
 return items.map(i=>i.id==='pin'&&pinned?menuVariant('isPinned').find(x=>x.id==='unpin')!:i)
}
type Props={pinned:boolean;settled:boolean;snoozed:boolean;active:boolean;projects:Project[];onPin:()=>void;onRename:()=>void;onTrash:()=>void;onSettle?:()=>void;onSnooze?:(until:number|null)=>void;onMove?:(id:string|null)=>void}
export function ThreadActionMenu(p:Props){
 const actions:Record<string,(()=>void)|undefined>={pin:p.onPin,unpin:p.onPin,rename:p.onRename,settle:p.onSettle,unsettle:p.onSettle,delete:p.onTrash,unsnooze:p.onSnooze?()=>p.onSnooze!(null):undefined,'snooze:15m':p.onSnooze&&!p.active&&!p.settled?()=>p.onSnooze!(Date.now()+900000):undefined}
 const renderItem=(i:SourceMenuItem)=>{
  const action=actions[i.id]
  const children=i.id==='snooze'?[{id:'snooze:15m',label:'15 minutes'},{id:'snooze:custom',label:'Custom…',separatorBefore:true}]:i.children
  return <Fragment key={i.id}>{i.separatorBefore&&<ContextMenuSeparator/>}
   {i.id==='move-workspace'&&p.onMove?<ContextMenuSub><ContextMenuSubTrigger data-thread-action={i.id}>{i.label}</ContextMenuSubTrigger><ContextMenuSubPopup><ContextMenuItem onClick={()=>p.onMove!(null)}><ProjectIdentity/>No project</ContextMenuItem>{p.projects.map(project=><ContextMenuItem key={project.id} onClick={()=>p.onMove!(project.id)}><ProjectIdentity name={project.name}/>{project.name}</ContextMenuItem>)}</ContextMenuSubPopup></ContextMenuSub>:
    children?.length?<ContextMenuSub><ContextMenuSubTrigger disabled={i.disabled} data-thread-action={i.id}>{i.label}</ContextMenuSubTrigger><ContextMenuSubPopup>{children.map(renderItem)}</ContextMenuSubPopup></ContextMenuSub>:
    <ContextMenuItem data-thread-action={i.id} data-mapping={action?'functional':'prototype-only'} disabled={!action||i.disabled} destructive={i.destructive} onClick={action}>{i.id==='delete'?'Move to Trash…':i.label}{!action&&<span className="ml-auto text-xs text-muted-foreground">Prototype only</span>}</ContextMenuItem>}
  </Fragment>
 }
 return <>{threadMenuSource(p.pinned,p.settled,p.snoozed).map(renderItem)}</>
}
// No action callbacks, focusable controls, or live workspace data enter this specimen.
export function SourceMenuSpecimen({items}:{items:SourceMenuItem[]}){
 const rows=(values:SourceMenuItem[])=><ul className="list-none space-y-0.5 pl-0">{values.map(i=><li key={i.id} className={i.separatorBefore?'mt-1 border-t border-border pt-1':undefined}><div className={'flex min-h-7 items-center gap-2 rounded-sm px-2 py-1 text-sm '+(i.destructive?'text-destructive-foreground':'text-foreground')+(i.disabled?' opacity-60':'')} data-source-action={i.id}><span>{i.label}</span>{i.detail&&<span className="ml-auto text-xs text-muted-foreground">{i.detail}</span>}</div>{i.children&&<div className="ml-3 border-l border-border pl-1">{rows(i.children)}</div>}</li>)}</ul>
 return <section aria-label="Rendered source menu specimen" className="dropdown-glass max-w-sm rounded-lg p-1"><p className="px-2 text-xs text-muted-foreground">Prototype only · no actions</p>{rows(items)}</section>
}

const menuIcons={'text-search':TextSearchIcon,'square-arrow-out-up-right':SquareArrowOutUpRightIcon,'square-arrow-down-left':SquareArrowDownLeftIcon,'message-square-plus':MessageSquarePlusIcon,pin:PinIcon,'pin-off':PinOffIcon,'circle-check':CircleCheckIcon,clock:ClockIcon,'list-tree':ListTreeIcon,pencil:PencilIcon,'refresh-cw':RefreshCwIcon,'mail-open':MailOpenIcon,'user-plus':UserPlusIcon,folder:FolderIcon,'monitor-up':MonitorUpIcon,'folder-plus':FolderPlusIcon,timer:TimerIcon,'message-square':MessageSquareIcon,copy:CopyIcon,hash:HashIcon,'git-branch':GitBranchIcon,settings:SettingsIcon,archive:ArchiveIcon,trash:TrashIcon}
export function SourceMenuTree({items,onAction}:{items:SourceMenuItem[];onAction:(id:string)=>void}){
 const content=(i:SourceMenuItem)=>{const Icon=i.icon?menuIcons[i.icon as keyof typeof menuIcons]:undefined;return <><span className="flex min-w-0 items-center gap-2">{Icon&&<Icon className="size-4 shrink-0"/>}{i.checked&&<CheckIcon className="size-4 shrink-0"/>}<span>{i.label}</span></span>{i.detail&&<span className="ml-auto text-xs text-muted-foreground">{i.detail}</span>}</>}
 const render=(i:SourceMenuItem)=><Fragment key={i.id}>{i.separatorBefore&&<ContextMenuSeparator/>}{i.children?.length?<ContextMenuSub><ContextMenuSubTrigger disabled={i.disabled} data-source-action={i.id}>{content(i)}</ContextMenuSubTrigger><ContextMenuSubPopup>{i.children.map(render)}</ContextMenuSubPopup></ContextMenuSub>:<ContextMenuItem data-source-action={i.id} disabled={i.disabled} destructive={i.destructive} role={i.checked!==undefined?'menuitemcheckbox':undefined} aria-checked={i.checked} onClick={()=>onAction(i.id)}>{content(i)}</ContextMenuItem>}</Fragment>
 return <>{items.map(render)}</>
}
