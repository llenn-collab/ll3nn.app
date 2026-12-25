import {useState,useMemo} from 'react'
import type {Geometry,Placement,Reference,Workspace,WorkspaceView} from '../core/types'
import {documentText} from '../core/types'
import {DocumentView} from './DocumentView'
import {MaterialView} from './MaterialView'
import type {PushOptions} from '../core/review'
import {Icon} from './Icon'
export function PullDialog({workspaces,destination,geometry,initialSource,onClose,onConfirm}:{workspaces:Workspace[];destination:string;geometry:Geometry;initialSource?:Placement;onClose:()=>void;onConfirm:(source:Placement,g:Geometry,wholeGroup:boolean)=>void}){
 const [wholeGroup,setWholeGroup]=useState(false)
 const choices=workspaces.filter(w=>w.id!==destination)
 const [sourceId,setSourceId]=useState(initialSource?.workspaceId??choices[0]?.id??'')
 const [version,setVersion]=useState(0)
 const source=useMemo(()=>sourceId?window.ll3nn.execute({type:'read',id:sourceId}):null,[sourceId,version])
 const [picked,setPicked]=useState(initialSource?.id??'')
 const p=source?.placements.find(p=>p.id===picked)
 return <div className="overlay" onMouseDown={e=>{if(e.target===e.currentTarget)onClose()}}><section className="reuse-dialog" role="dialog" aria-modal="true" aria-label="Pull material">
  <header className="modal-header"><strong>Pull material</strong><button className="icon-button" aria-label="Close pull" onClick={onClose}><Icon name="x"/></button></header>
  <div className="reuse-body"><nav className="reuse-nav"><span className="section-label">Source workspace</span>{choices.map(w=><button key={w.id} className={w.id===sourceId?'active':''} onClick={()=>{setSourceId(w.id);setPicked('')}}><Icon name={w.kind.toLowerCase()}/><span>{w.name}</span></button>)}</nav>
  <main className="reuse-main"><div className="review-heading"><div><h2>{source?.name??'No other workspaces'}</h2><small>{source?.kind} · Select an element to preview</small></div><button className="secondary-button" onClick={()=>setVersion(v=>v+1)}>Refresh</button></div>
  {source?.placements.length?source.placements.map(box=><button key={box.id} className={'pull-option'+(picked===box.id?' active':'')} onClick={()=>{setPicked(box.id);setWholeGroup(false)}} aria-pressed={picked===box.id}><Icon name={box.kind==='text'?'text':box.kind}/><span>{documentText(box.content)||box.url||'Empty text box'}</span>{box.revisionId!==box.sharedRevisionId&&<small>Draft</small>}</button>):<p className="muted">This workspace has no material to pull.</p>}
  {p?.groupId&&<label><input type="checkbox" checked={wholeGroup} onChange={e=>setWholeGroup(e.target.checked)}/> Pull entire group ({source?.placements.filter(q=>q.groupId===p.groupId).length} elements)</label>}
  {p&&<div className="review-card"><small>Selected preview · original position ({Math.round(p.x)}, {Math.round(p.y)})</small><MaterialView placement={p} workspaces={workspaces} onPreview={()=>{}} readonly/><small>Proposed placement: ({Math.round(geometry.x)}, {Math.round(geometry.y)}) · width {Math.round(p.width)}</small></div>}
  </main></div>
  <footer className="dialog-footer"><span className="muted footer-hint">The source stays unchanged.</span><button className="secondary-button" onClick={onClose}>Cancel</button><button className="primary-button" disabled={!p} onClick={()=>p&&onConfirm(p,{...geometry,width:p.width},wholeGroup)}>Confirm Pull</button></footer>
 </section></div>
}
export function PushDialog({workspaces,view,selected,selectionOnly,onClose,onConfirm}:{workspaces:Workspace[];view:WorkspaceView;selected:string[];selectionOnly?:boolean;onClose:()=>void;onConfirm:(destinations:string[],sourceIds:string[],options:PushOptions)=>void}){
 const [destinations,setDestinations]=useState<string[]>([]),[sourceIds,setSourceIds]=useState(selected),[removeIds,setRemoveIds]=useState<string[]>([]),[connectionIds,setConnectionIds]=useState<string[]>([]),[disconnectIds,setDisconnectIds]=useState<string[]>([]),[dependencies,setDependencies]=useState<Record<string,string[]>>({})
 const source=view.placements.filter(p=>sourceIds.includes(p.id)),bin=window.ll3nn.execute({type:'bin',id:view.id}),removed=window.ll3nn.execute({type:'removedConnections',id:view.id})
 const origins=new Set(source.map(p=>p.originWorkspaceId)),targets=workspaces.filter(w=>w.id!==view.id)
 const outgoing=window.ll3nn.execute({type:'proposals',workspaceId:view.id,direction:'outgoing'})
 const toggle=(id:string,list:string[],set:(v:string[])=>void)=>set(list.includes(id)?list.filter(v=>v!==id):[...list,id])
 const check=(id:string,label:string,list:string[],set:(v:string[])=>void)=><label className="check-row" key={id}><input type="checkbox" checked={list.includes(id)} onChange={()=>toggle(id,list,set)}/><span>{label}</span></label>
 return <div className="overlay" onMouseDown={e=>{if(e.target===e.currentTarget)onClose()}}><section className="small-dialog push-dialog" role="dialog" aria-modal="true" aria-label="Push material">
  <header className="modal-header"><strong>Push material for review</strong><button className="icon-button" aria-label="Close push" onClick={onClose}><Icon name="x"/></button></header>
  <div className="dialog-content"><p className="muted">Each destination reviews one fixed, atomic bundle. Local edits after sending stay unsent.</p>
   <div className="review-card"><small>{source.length} selected element(s)</small>{source.map(p=><div key={p.id}><MaterialView placement={p} workspaces={workspaces} onPreview={()=>{}} readonly/></div>)}</div>
   <div className="review-card"><strong>Bundle preview</strong><small>{sourceIds.filter(id=>!removeIds.includes(id)).length} material · {removeIds.length} removals · {connectionIds.length} connections added · {disconnectIds.length} connections removed</small>{view.connections.filter(c=>connectionIds.includes(c.id)||disconnectIds.includes(c.id)).map(c=><p key={c.id}>{connectionIds.includes(c.id)?'Add':'Remove'}: {c.explanation||c.id.slice(0,8)}</p>)}</div><span className="section-label">Destinations</span>
   {targets.map(w=><label className="check-row" key={w.id}><input type="checkbox" checked={destinations.includes(w.id)} onChange={()=>toggle(w.id,destinations,setDestinations)}/><Icon name={w.kind.toLowerCase()}/><span>{w.name}</span>{origins.has(w.id)&&<small>Origin</small>}</label>)}
   {!targets.length&&<p className="muted">Create another workspace before pushing.</p>}
   {!selectionOnly&&<details><summary>Select changes in the bundle</summary><small>New material or revisions</small>{view.placements.map(p=>check(p.id,documentText(p.content)||p.url||p.kind,sourceIds,setSourceIds))}
    <small>Propose removals from the destination</small>{[...view.placements,...bin].map(p=><label className="check-row" key={'remove:'+p.id}><input type="checkbox" checked={removeIds.includes(p.id)} onChange={()=>{toggle(p.id,removeIds,setRemoveIds);setSourceIds(sourceIds.filter(id=>id!==p.id))}}/><span>{documentText(p.content)||p.url||p.kind}{p.deleted?' (in bin)':''}</span></label>)}
    <small>Connections to add</small>{view.connections.map(c=>check(c.id,c.explanation||'Connection '+c.id.slice(0,8),connectionIds,setConnectionIds))}
    <small>Connections to remove</small>{[...view.connections,...removed].map(c=>check(c.id,c.explanation||'Connection '+c.id.slice(0,8),disconnectIds,setDisconnectIds))}
   </details>}
   {destinations.some(id=>outgoing.some(p=>p.toWorkspaceId===id&&p.status!=='withdrawn'))&&<details><summary>Prerequisite proposals</summary>{destinations.map(id=><div key={id}><small>{targets.find(w=>w.id===id)?.name}</small>{outgoing.filter(p=>p.toWorkspaceId===id&&p.status!=='withdrawn').map(p=>check(p.id,p.status+' · '+p.changes.length+' changes · v'+p.version,dependencies[id]??[],v=>setDependencies(old=>({...old,[id]:v}))))}</div>)}</details>}
  </div><footer className="dialog-footer"><button className="secondary-button" onClick={onClose}>Cancel</button><button className="primary-button" disabled={!destinations.length||!sourceIds.length&&!removeIds.length&&!connectionIds.length&&!disconnectIds.length} onClick={()=>onConfirm(destinations,sourceIds.filter(id=>!removeIds.includes(id)),{removeIds,connectionIds,disconnectIds,dependencies})}>Send for review</button></footer>
 </section></div>
}
