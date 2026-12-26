import {useState} from 'react'
import type {Placement,Workspace,WorkspaceView} from '../core/types'
import {documentText} from '../core/types'
import {Icon} from './Icon'
import {MaterialView} from './MaterialView'
type Props={view:WorkspaceView;workspaces:Workspace[];onClose:()=>void;onRefresh:()=>void;onFork:(id:string)=>void}
export function Recovery({view,workspaces,onClose,onRefresh,onFork}:Props){
 const [tab,setTab]=useState<'commits'|'bin'>('commits'),[name,setName]=useState(''),[forkName,setForkName]=useState(view.name+' — fork'),[picked,setPicked]=useState<string|null>(null),[target,setTarget]=useState(view.id),[error,setError]=useState(''),[epoch,setEpoch]=useState(0),[clear,setClear]=useState(false)
 const execute=window.ll3nn.execute,commits=execute({type:'listCommits',id:view.id}),bin=execute({type:'bin',id:view.id})
 const snapshot=picked?execute({type:'readCommit',id:picked}):null
 const act=(f:()=>void)=>{try{f();setEpoch(e=>e+1);onRefresh();setError('')}catch(e){setError(String(e))}}
 const display=(p:Placement)=><MaterialView placement={p} workspaces={workspaces} onPreview={()=>{}} readonly/>
 return <div className="overlay"><section className="reuse-dialog" role="dialog" aria-label="Workspace recovery">
 <header className="modal-header"><strong>{view.name} · Recovery</strong><button className="icon-button" aria-label="Close recovery" onClick={onClose}><Icon name="x"/></button></header>
 <div className="reuse-body"><nav className="reuse-nav"><button className={tab==='commits'?'active':''} onClick={()=>setTab('commits')}>Commits ({commits.length})</button><button className={tab==='bin'?'active':''} onClick={()=>setTab('bin')}>Recycle bin ({bin.length})</button></nav>
 <main className="reuse-main" key={tab}>
 {error&&<p role="alert" className="muted">{error}</p>}
 {tab==='bin'?<><h2>Recycle bin</h2><p className="muted">Deleted material remains here until explicitly cleared. Historical uses remain intact.</p>{bin.map(p=><div key={p.id} className="review-card">{display(p)}<button className="secondary-button" onClick={()=>act(()=>{execute({type:'restoreBin',ids:[p.id]})})}>Restore</button></div>)}{bin.length===0?<p>No deleted material.</p>:clear?<div className="review-card"><p>Permanently clear this workspace's bin? Commits and other workspaces are not changed.</p><button className="secondary-button" onClick={()=>act(()=>{execute({type:'clearBin',id:view.id});setClear(false)})}>Confirm clear bin</button><button className="secondary-button" onClick={()=>setClear(false)}>Cancel</button></div>:<button className="secondary-button" onClick={()=>setClear(true)}>Clear bin…</button>}</>:
 <><h2>Commits and forks</h2><form className="inline-form" onSubmit={e=>{e.preventDefault();act(()=>{const c=execute({type:'commit',id:view.id,label:name});setPicked(c.id);setName('')})}}><input value={name} onChange={e=>setName(e.target.value)} placeholder="Commit message" aria-label="Commit message"/><button className="primary-button" disabled={!name.trim()}>Commit</button></form>
 {commits.map(c=><button key={c.id} className={'pull-option'+(picked===c.id?' active':'')} onClick={()=>setPicked(picked===c.id?null:c.id)}><span>{c.label}</span><small>{new Date(c.createdAt).toLocaleString()}</small></button>)}
 <div className="review-card"><strong>Fork {snapshot?'selected commit':'current state'}</strong><form className="inline-form" onSubmit={e=>{e.preventDefault();act(()=>{const w=execute({type:'fork',id:view.id,name:forkName,commitId:picked??undefined});onFork(w.id)})}}><input value={forkName} onChange={e=>setForkName(e.target.value)} aria-label="Fork name"/><button className="secondary-button" disabled={!forkName.trim()}>Fork</button></form></div>
 {snapshot&&<><div className="review-heading"><div><h3>Historical material</h3><small>{snapshot.placements.length} elements · {snapshot.connections.length} connections</small></div><select value={target} onChange={e=>setTarget(e.target.value)} aria-label="Pull destination">{workspaces.map(w=><option key={w.id} value={w.id}>{w.name}</option>)}</select></div>{snapshot.placements.map(p=><div className="review-card" key={p.id}>{display(p)}<button className="secondary-button" onClick={()=>act(()=>{execute({type:'pullFromCommit',commitId:picked!,placementId:p.id,destination:target,geometry:{x:p.x+40,y:p.y+40,width:p.width}})})}>Pull into {workspaces.find(w=>w.id===target)?.name}</button>{p.groupId&&<button className="secondary-button" onClick={()=>act(()=>{execute({type:'pullFromCommit',commitId:picked!,placementId:p.id,destination:target,geometry:{x:p.x+40,y:p.y+40,width:p.width},wholeGroup:true})})}>Pull whole historical group</button>}</div>)}</>}
 </>}
 </main></div><footer className="dialog-footer"><button className="secondary-button" onClick={onClose}>Close</button></footer></section></div>
}
