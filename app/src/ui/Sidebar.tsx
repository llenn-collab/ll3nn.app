import {useState,type PointerEvent} from 'react'
import type {Workspace,WorkspaceKind} from '../core/types'
import {Icon} from './Icon'
export function Sidebar({workspaces,activeId,width,collapsed,onOpen,onNew,onSearch,onSettings,onResize,onRename}:{workspaces:Workspace[];activeId:string|null;width:number;collapsed:boolean;onOpen:(id:string)=>void;onNew:()=>void;onSearch:()=>void;onSettings:()=>void;onResize:(e:PointerEvent)=>void;onRename:(w:Workspace)=>void}){
 const [filter,setFilter]=useState(''),[folded,setFolded]=useState<Record<WorkspaceKind,boolean>>({Universe:false,Canvas:false})
 return <aside className={'sidebar'+(collapsed?' collapsed':'')} style={{width:collapsed?48:width}}>
  <div className="sidebar-actions"><button className="side-action" onClick={onNew} title="New workspace"><Icon name="plus"/>{!collapsed&&<span>New workspace</span>}</button><button className="side-action" onClick={onSearch} title="Search (⌘K)"><Icon name="search"/>{!collapsed&&<><span>Search</span><kbd>⌘K</kbd></>}</button></div>
  {!collapsed&&<div className="sidebar-filter"><input value={filter} onChange={e=>setFilter(e.target.value)} placeholder="Filter workspaces" aria-label="Filter workspaces"/></div>}
  <nav className="workspace-list" aria-label="Workspaces">
   {(['Universe','Canvas'] as const).map(kind=><section key={kind}>
    {!collapsed&&<button className="section-label" onClick={()=>setFolded({...folded,[kind]:!folded[kind]})} aria-expanded={!folded[kind]}><span>{kind==='Universe'?'Universes':'Canvases'}</span><Icon name={folded[kind]?'chevron':'down'} size={13}/></button>}
    {(!folded[kind]||collapsed)&&workspaces.filter(w=>w.kind===kind&&w.name.toLowerCase().includes(filter.toLowerCase())).map(w=><div key={w.id} className={'workspace-row'+(w.id===activeId?' active':'')}>
      <button onClick={()=>onOpen(w.id)} title={w.name} aria-current={w.id===activeId?'page':undefined}><Icon name={kind==='Universe'?'universe':'canvas'}/>{!collapsed&&<span>{w.name}</span>}</button>
      {!collapsed&&<button className="row-action" title={'Rename '+w.name} aria-label={'Rename '+w.name} onClick={()=>onRename(w)}><Icon name="more" size={15}/></button>}
    </div>)}
   </section>)}
  </nav>
  <div className="sidebar-footer"><button className="side-action" onClick={onSettings} title="Settings (⌘,)"><Icon name="settings"/>{!collapsed&&<span>Settings</span>}</button>{!collapsed&&<span className="local-label"><i/> Local library</span>}</div>
  {!collapsed&&<div className="sidebar-resizer" role="separator" aria-label="Resize sidebar" aria-orientation="vertical" onPointerDown={onResize}/>}
 </aside>
}
