import {useState} from 'react'
import {mergeFields,connectionFingerprint,createConnectionGraph,edgeEndpoints,endpointKey} from '../core/connectionGraph'
import type {ConnectionMergeDecision} from '../core/connectionGraph'
import {defaultConnectionStyle,documentText,type Connection,type ConnectEndpoint,type WorkspaceView} from '../core/types'
import {ActionDialog} from './t3/ActionDialog'
import {Button} from './t3/button'

export function endpointLabel(view:WorkspaceView,e:ConnectEndpoint){
 if(e.kind==='section')return 'Section: '+(view.sections?.find(s=>s.id===e.id)?.title??e.id)
 if(e.kind==='placement'){const p=view.placements.find(p=>p.id===e.id);return p?(documentText(p.content).slice(0,80)||'Untitled element'):e.id}
 const owner=createConnectionGraph(view).get(e)
 return 'Group: '+(owner?.members.map(p=>{const item=view.placements.find(x=>x.id===p.id);return item?documentText(item.content).slice(0,30)||'Untitled':p.id}).join(', ')??e.id)
}
function EdgeDescription({edge,view}:{edge:Connection;view:WorkspaceView}){
 const [a,b]=edgeEndpoints(edge)
 return <><strong>{endpointLabel(view,a)} → {endpointLabel(view,b)}</strong><p>{edge.explanation||'No explanation'}</p><p>Label: {edge.label||'None'} · {edge.direction??'default'} · {edge.route??'default'} · {edge.fromAnchor??'auto'} → {edge.toAnchor??'auto'}</p></>
}
export function InheritanceChoices({view,edges,candidates,choices,onChange}:{view:WorkspaceView;edges:Connection[];candidates:ConnectEndpoint[];choices:Record<string,ConnectEndpoint>;onChange:(next:Record<string,ConnectEndpoint>)=>void}){
 return <>{edges.map(edge=><fieldset key={edge.id}><legend>Choose inheritor</legend><EdgeDescription edge={edge} view={view}/><select aria-label={'Inheritor for '+edge.id} value={choices[edge.id]?endpointKey(choices[edge.id]):''} onChange={e=>{const next={...choices},candidate=candidates.find(c=>endpointKey(c)===e.target.value);if(candidate)next[edge.id]=candidate;else delete next[edge.id];onChange(next)}}><option value="">Choose a direct member…</option>{candidates.map(c=><option key={endpointKey(c)} value={endpointKey(c)}>{endpointLabel(view,c)}</option>)}</select></fieldset>)}</>
}
export function ConnectionInheritanceDialog({view,edges,candidates,onClose,onConfirm}:{view:WorkspaceView;edges:Connection[];candidates:ConnectEndpoint[];onClose:()=>void;onConfirm:(choices:Record<string,ConnectEndpoint>)=>void}){
 const [choices,setChoices]=useState<Record<string,ConnectEndpoint>>({})
 return <ActionDialog label="Choose connection inheritors" title="Keep group connections" closeLabel="Cancel" onClose={onClose}><p>Choose one direct successor for each connection. Cancel to leave the group unchanged.</p><InheritanceChoices view={view} edges={edges} candidates={candidates} choices={choices} onChange={setChoices}/><Button disabled={!edges.every(e=>choices[e.id])} onClick={()=>onConfirm(choices)}>Confirm ungroup</Button><Button variant="outline" onClick={onClose}>Cancel</Button></ActionDialog>
}
export function ConnectionMergeDialog({view,conflicts,onClose,onConfirm}:{view:WorkspaceView;conflicts:Connection[][];onClose:()=>void;onConfirm:(choices:ConnectionMergeDecision[])=>void}){
 const [choices,setChoices]=useState<Record<number,string>>({})
 const [sources,setSources]=useState<Record<number,ConnectionMergeDecision['sources']>>({})
 const value=(edge:Connection,key:typeof mergeFields[number])=>({...defaultConnectionStyle,...edge})[key]
 const names:Record<typeof mergeFields[number],string>={explanation:'Explanation',label:'Label',direction:'Direction',route:'Route',fromAnchor:'Start anchor',toAnchor:'End anchor'}
 return <ActionDialog label="Review connection conflicts" title="Review connection conflicts" closeLabel="Cancel" onClose={onClose}><p>These connections would have the same endpoints. Choose the surviving connection and the fields to keep. Other connections will be archived.</p>{conflicts.map((bucket,i)=><fieldset key={bucket.map(e=>e.id).join(':')}><legend>Connection set {i+1}</legend>{bucket.map(edge=><label key={edge.id}><input type="radio" name={'connection-set-'+i} checked={choices[i]===edge.id} onChange={()=>setChoices(old=>({...old,[i]:edge.id}))}/><EdgeDescription edge={edge} view={view}/></label>)}
 {mergeFields.filter(key=>new Set(bucket.map(e=>value(e,key))).size>1).map(key=><label key={key}>{names[key]}
  <select aria-label={names[key]+' for connection set '+(i+1)} value={sources[i]?.[key]??''} onChange={event=>{
   const id=event.target.value
   setSources(old=>({...old,[i]:{...old[i],[key]:id||undefined}}))
  }}>
   <option value="">Use surviving connection</option>
   {bucket.map((edge,index)=><option key={edge.id} value={edge.id}>{index+1}. {value(edge,key)||'(empty)'}</option>)}
  </select>
 </label>)}</fieldset>)}<Button disabled={!conflicts.every((b,i)=>b.some(e=>e.id===choices[i]))} onClick={()=>onConfirm(conflicts.map((b,i)=>({survivorId:choices[i],sources:Object.fromEntries(Object.entries(sources[i]??{}).filter(([,v])=>v)),expected:Object.fromEntries(b.map(e=>[e.id,connectionFingerprint(e)]))})))}>Confirm and archive alternatives</Button><Button variant="outline" onClick={onClose}>Cancel</Button></ActionDialog>
}
