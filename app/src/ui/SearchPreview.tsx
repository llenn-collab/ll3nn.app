import {useState} from 'react'
import type {SearchResult} from '../core/search'
import type {Placement,Workspace} from '../core/types'
import {MaterialView} from './MaterialView'
import {Icon} from './Icon'
export function SearchPreview({result,workspaces,activeId,onNavigate,onPull,onClose}:{result:SearchResult;workspaces:Workspace[];activeId:string|null;onNavigate:(p:Placement)=>void;onPull:(p:Placement)=>void;onClose:()=>void}){
 const [loc,setLoc]=useState(result.locations[0].id)
 const placement=result.locations.find(p=>p.id===loc)??result.locations[0]
 const displayed={...placement,content:result.content}
 const view=window.ll3nn.execute({type:'read',id:placement.workspaceId})
 const neighbors=view.placements.filter(p=>p.id!==placement.id).sort((a,b)=>Math.hypot(a.x-placement.x,a.y-placement.y)-Math.hypot(b.x-placement.x,b.y-placement.y)).slice(0,4)
 return <div className="overlay"><section className="reuse-dialog" role="dialog" aria-modal="true" aria-label="Search preview"><header className="modal-header"><strong>{result.kind==='draft'?'Local draft':'Shared revision'} · {result.locations.length} location(s)</strong><button className="icon-button" aria-label="Close search preview" onClick={onClose}><Icon name="x"/></button></header>
 <div className="reuse-body"><nav className="reuse-nav">{result.locations.map(p=><button key={p.id} className={p.id===loc?'active':''} onClick={()=>setLoc(p.id)}>{workspaces.find(w=>w.id===p.workspaceId)?.name} · {Math.round(p.x)}, {Math.round(p.y)}</button>)}</nav><main className="reuse-main"><div className="review-card"><MaterialView placement={displayed} workspaces={workspaces} onPreview={()=>{}} readonly/></div><h3>Nearby material</h3>{neighbors.map(p=><div className="review-card" key={p.id}><MaterialView placement={p} workspaces={workspaces} onPreview={()=>{}} readonly/></div>)}</main></div>
 <footer className="dialog-footer"><button className="secondary-button" onClick={onNavigate.bind(null,placement)}>Open location</button><button className="primary-button" disabled={!activeId||activeId===placement.workspaceId} onClick={()=>onPull(placement)}>Preview Pull</button></footer>
 </section></div>
}
