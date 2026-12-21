import {useState,useMemo} from 'react'
import type {Geometry,Placement,Reference,Workspace,WorkspaceView} from '../core/types'
import {documentText} from '../core/types'
import {DocumentView} from './DocumentView'
import {Icon} from './Icon'
export function PullDialog({workspaces,destination,geometry,initialSource,onClose,onConfirm}:{workspaces:Workspace[];destination:string;geometry:Geometry;initialSource?:Placement;onClose:()=>void;onConfirm:(source:Placement,g:Geometry)=>void}){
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
  {source?.placements.length?source.placements.map(box=><button key={box.id} className={'pull-option'+(picked===box.id?' active':'')} onClick={()=>setPicked(box.id)} aria-pressed={picked===box.id}><Icon name={box.kind==='text'?'text':box.kind}/><span>{documentText(box.content)||box.url||'Empty text box'}</span>{box.revisionId!==box.sharedRevisionId&&<small>Draft</small>}</button>):<p className="muted">This workspace has no material to pull.</p>}
  {p&&<div className="review-card"><small>Selected preview · original position ({Math.round(p.x)}, {Math.round(p.y)})</small><DocumentView content={p.content} workspaces={workspaces} onPreview={()=>{}}/></div>}
  </main></div>
  <footer className="dialog-footer"><span className="muted footer-hint">The source stays unchanged.</span><button className="secondary-button" onClick={onClose}>Cancel</button><button className="primary-button" disabled={!p} onClick={()=>p&&onConfirm(p,{...geometry,width:p.width})}>Confirm Pull</button></footer>
 </section></div>
}
export function PushDialog({workspaces,view,selected,onClose,onConfirm}:{workspaces:Workspace[];view:WorkspaceView;selected:string[];onClose:()=>void;onConfirm:(destinations:string[])=>void}){
 const [destinations,setDestinations]=useState<string[]>([])
 const source=view.placements.filter(p=>selected.includes(p.id))
 const origins=new Set(source.map(p=>p.originWorkspaceId))
 const targets=workspaces.filter(w=>w.id!==view.id)
 return <div className="overlay" onMouseDown={e=>{if(e.target===e.currentTarget)onClose()}}><section className="small-dialog" role="dialog" aria-modal="true" aria-label="Push material">
  <header className="modal-header"><strong>Push material for review</strong><button className="icon-button" aria-label="Close push" onClick={onClose}><Icon name="x"/></button></header>
  <div className="dialog-content"><p className="muted">Each destination reviews a fixed revision. Local edits after sending stay unsent.</p>
   <div className="review-card"><small>{source.length} selected element{source.length===1?'':'s'}</small>{source.map(p=><div key={p.id}><DocumentView content={p.content} workspaces={workspaces} onPreview={()=>{}}/></div>)}</div>
   <span className="section-label">Destinations</span>
   {targets.map(w=><label className="check-row" key={w.id}><input type="checkbox" checked={destinations.includes(w.id)} onChange={e=>setDestinations(d=>e.target.checked?[...d,w.id]:d.filter(id=>id!==w.id))}/><Icon name={w.kind.toLowerCase()}/><span>{w.name}</span>{origins.has(w.id)&&<small>Origin</small>}</label>)}
   {!targets.length&&<p className="muted">Create another workspace before pushing.</p>}
  </div><footer className="dialog-footer"><button className="secondary-button" onClick={onClose}>Cancel</button><button className="primary-button" disabled={!destinations.length||!source.length} onClick={()=>onConfirm(destinations)}>Send for review</button></footer>
 </section></div>
}
