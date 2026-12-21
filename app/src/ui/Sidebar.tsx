import {useEffect,useRef,useState,type PointerEvent} from 'react'
import type {Workspace,WorkspaceKind} from '../core/types'
import {Icon} from './Icon'
export function Sidebar({workspaces,activeId,width,collapsed,folded,onFold,onOpen,onNew,onSearch,onSettings,onResize,onRename,onTrash,onOpenTrash}:{workspaces:Workspace[];activeId:string|null;width:number;collapsed:boolean;folded:Record<WorkspaceKind,boolean>;onFold:(folded:Record<WorkspaceKind,boolean>)=>void;onOpen:(id:string)=>void;onNew:()=>void;onSearch:()=>void;onSettings:()=>void;onResize:(e:PointerEvent)=>void;onRename:(w:Workspace)=>void;onTrash:(w:Workspace)=>void;onOpenTrash:()=>void}){
 const [filter,setFilter]=useState('')
 const [menu,setMenu]=useState<{w:Workspace;x:number;y:number}|null>(null)
 const trigger=useRef<HTMLElement|null>(null),menuRef=useRef<HTMLDivElement>(null)
 const dismiss=(focus=true)=>{setMenu(null);if(focus)trigger.current?.focus()}
 const show=(w:Workspace,el:HTMLElement,x?:number,y?:number)=>{trigger.current=el;const r=el.getBoundingClientRect();setMenu({w,x:Math.min(x??r.right-190,innerWidth-208),y:Math.min(y??r.bottom,innerHeight-112)})}
 useEffect(()=>{if(!menu)return;menuRef.current?.querySelector('button')?.focus();const outside=(e:MouseEvent)=>{if(!menuRef.current?.contains(e.target as Node))dismiss(false)};const key=(e:KeyboardEvent)=>{if(e.key==='Escape'){e.stopImmediatePropagation();e.preventDefault();dismiss()}else if(['ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();const buttons=[...menuRef.current!.querySelectorAll('button')];buttons[(buttons.indexOf(document.activeElement as HTMLButtonElement)+1)%buttons.length]?.focus()}};document.addEventListener('mousedown',outside);window.addEventListener('keydown',key,true);return()=>{document.removeEventListener('mousedown',outside);window.removeEventListener('keydown',key,true)}},[menu])
 return <aside className={'sidebar'+(collapsed?' collapsed':'')} style={{width:collapsed?48:width}}>
  <div className="sidebar-actions"><button className="side-action search-action" onClick={onSearch} title="Search (⌘K)" aria-label="Search (⌘K)"><Icon name="search"/>{!collapsed&&<><span>Search</span><kbd>⌘K</kbd></>}</button><button className="icon-button new-workspace-action" onClick={onNew} title="New workspace" aria-label="New workspace"><Icon name="edit"/></button></div>
  {!collapsed&&<div className="sidebar-filter"><input value={filter} onChange={e=>setFilter(e.target.value)} placeholder="Filter workspaces" aria-label="Filter workspaces"/></div>}
  <nav className="workspace-list" aria-label="Workspaces">
   {(['Universe','Canvas'] as const).map(kind=><section key={kind}>
    {!collapsed&&<button className="section-label" onClick={()=>onFold({...folded,[kind]:!folded[kind]})} aria-expanded={!folded[kind]}><Icon name={folded[kind]?'chevron':'down'} size={13}/><span>{kind==='Universe'?'Universes':'Canvases'}</span><small>{workspaces.filter(w=>w.kind===kind).length}</small></button>}
    {(!folded[kind]||collapsed)&&workspaces.filter(w=>w.kind===kind&&w.name.toLowerCase().includes(filter.toLowerCase())).map(w=><div key={w.id} className={'workspace-row'+(w.id===activeId?' active':'')} onContextMenu={e=>{e.preventDefault();show(w,e.currentTarget.querySelector('button')!,e.clientX,e.clientY)}}>
      <button onClick={()=>onOpen(w.id)} onKeyDown={e=>{if(e.key==='ContextMenu'||e.shiftKey&&e.key==='F10'){e.preventDefault();show(w,e.currentTarget)}}} title={w.name} aria-label={w.kind+' '+w.name} aria-current={w.id===activeId?'page':undefined}><Icon name={kind==='Universe'?'universe':'canvas'}/>{!collapsed&&<span>{w.name}</span>}</button>
      {!collapsed&&<button className="row-action" title={'Actions for '+w.name} aria-label={'Actions for '+w.name} aria-haspopup="menu" aria-expanded={menu?.w.id===w.id} onClick={e=>show(w,e.currentTarget)}><Icon name="more" size={15}/></button>}
    </div>)}
   </section>)}
  </nav>
  <div className="sidebar-footer"><button className="side-action" title="Workspace Trash" aria-label="Workspace Trash" onClick={onOpenTrash}><Icon name="trash"/>{!collapsed&&<span>Workspace Trash</span>}</button><button className="side-action" onClick={onSettings} title="Settings (⌘,)"><Icon name="settings"/>{!collapsed&&<span>Settings</span>}</button>{!collapsed&&<span className="local-label"><i/> Local library</span>}</div>
  {!collapsed&&<div className="sidebar-resizer" role="separator" aria-label="Resize sidebar" aria-orientation="vertical" onPointerDown={onResize}/>}
  {menu&&<div ref={menuRef} role="menu" className="workspace-menu" style={{left:Math.max(8,menu.x),top:Math.max(52,menu.y)}}><button role="menuitem" onClick={()=>{dismiss();onRename(menu.w)}}>Rename</button><div className="menu-separator"/><button role="menuitem" className="destructive-text" onClick={()=>{dismiss();onTrash(menu.w)}}><Icon name="trash" size={14}/>Move to Trash…</button></div>}
 </aside>
}
