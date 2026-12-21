import {useState} from 'react'
import type {Workspace} from '../core/types'
import type {Library} from '../core/library'
import {Icon} from './Icon'
export type TrashImpact=ReturnType<Library['workspaceTrashImpact']>
export function ConfirmWorkspaceTrash({impact,onCancel,onConfirm}:{impact:TrashImpact;onCancel:()=>void;onConfirm:()=>void}){
 return <div className="overlay" onMouseDown={e=>{if(e.target===e.currentTarget)onCancel()}}><section className="small-dialog" role="alertdialog" aria-modal="true" aria-label="Move workspace to Trash">
 <header className="modal-header"><strong>Move {impact.workspace.kind} to Trash?</strong><button className="icon-button" aria-label="Close" onClick={onCancel}><Icon name="x"/></button></header>
 <div className="dialog-content"><p>Move <strong>{impact.workspace.name}</strong> to Trash? Its {impact.placements} live item(s), item bin and history stay recoverable. {impact.pendingReviews} pending review(s) will pause. Copies in other workspaces remain available.</p><p className="muted">Restore it at any time from Workspace Trash. Nothing is permanently deleted.</p></div>
 <footer className="dialog-footer"><button autoFocus className="secondary-button" onClick={onCancel}>Cancel</button><button className="destructive-button" onClick={onConfirm}>Move to Trash</button></footer>
 </section></div>
}
export function WorkspaceTrash({entries,active,onClose,onRestore}:{entries:Workspace[];active:Workspace[];onClose:()=>void;onRestore:(id:string,open:boolean)=>void}){
 const [query,setQuery]=useState('')
 const shown=entries.filter(w=>(w.name+' '+w.kind).toLowerCase().includes(query.toLowerCase()))
 return <div className="overlay" onMouseDown={e=>{if(e.target===e.currentTarget)onClose()}}><section className="reuse-dialog" role="dialog" aria-modal="true" aria-label="Workspace Trash"><header className="modal-header"><strong>Workspace Trash</strong><button className="icon-button" aria-label="Close Workspace Trash" onClick={onClose}><Icon name="x"/></button></header>
 <main className="reuse-main"><input autoFocus aria-label="Search Trash" placeholder="Search deleted workspaces" value={query} onChange={e=>setQuery(e.target.value)}/><p className="muted">Workspaces are retained until restored. This is separate from each workspace’s item bin.</p>
 {shown.map(w=><div className="trash-entry" key={w.id}><Icon name={w.kind.toLowerCase()}/><div><strong>{w.name}</strong><small>{w.kind} · {new Date(w.trashedAt!).toLocaleString()}{active.some(a=>a.name===w.name&&a.kind===w.kind)?' · Matching name exists':''} · {w.id.slice(0,8)}</small></div><button className="secondary-button" onClick={()=>onRestore(w.id,false)}>Restore</button><button className="primary-button" onClick={()=>onRestore(w.id,true)}>Restore & Open</button></div>)}
 {!shown.length&&<p className="muted">{entries.length?'No matching workspaces.':'Workspace Trash is empty.'}</p>}</main>
 <footer className="dialog-footer"><button className="secondary-button" onClick={onClose}>Close</button></footer></section></div>
}
