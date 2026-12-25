import {SearchIcon,ArrowDownUpIcon,ListFilterIcon,RefreshCwIcon,CircleDotIcon,CheckCircle2Icon,PauseCircleIcon,ArrowLeftIcon,CircleXIcon,BookmarkIcon,ChevronDownIcon} from 'lucide-react'
import {Menu,MenuTrigger,MenuPopup,MenuRadioGroup,MenuRadioItem,MenuRadioItemIndicator} from './t3/menu'
import {elapsedLabel} from './workspaceStatus'
import {Checkbox} from './t3/checkbox'
import {SettingsSection} from './t3/SettingsSection'
import {SettingsFields} from './t3/SettingsFields'
import {Button} from './t3/button'
import {Input} from './t3/input'
import {Switch} from './t3/switch'
import {SettingSelect} from './t3/SettingSelect'
import {useEffect,useLayoutEffect,useRef,useState} from 'react'
import {ReviewDialog,type PushReviewDraft} from './Review'
import type {Level,AgentRequest} from '../core/agents'
import {documentText,textDocument} from '../core/types'
import {Icon} from './Icon'
import {WordDiff} from './WordDiff'
import {DocumentView} from './DocumentView'
import type {Workspace,WorkspaceView,Geometry} from '../core/types'
import type {Proposal} from '../core/review'
const api=()=>window.ll3nn
export function AgentSettings(){
 const [grants,setGrants]=useState(()=>api().execute({type:'agentGrants'})),[host,setHost]=useState<{path:string|null;active:boolean}>({path:null,active:false}),[name,setName]=useState(''),[level,setLevel]=useState<Level>('Read'),[scope,setScope]=useState<string[]>([]),[token,setToken]=useState(''),[error,setError]=useState('')
 const workspaces=api().execute({type:'list'})
 useEffect(()=>{void api().agentHostStatus().then(setHost,e=>setError(String(e)))},[])
 const run=(fn:()=>void)=>{try{fn();setError('')}catch(e){setError(String(e))}}
 return <SettingsSection title="Agent access" className="[&_[data-slot=settings-group]>label]:block [&_[data-slot=settings-group]>label]:p-3 [&_[data-slot=settings-group]>p]:p-3 [&_fieldset]:p-3"><p>Agents can read permitted workspaces and submit frozen requests. Only the owner approves integration. No hosted service is required.</p><SettingsFields className=""><div><strong>Local agent host</strong><p>{host.active?host.path:'Stopped'}</p></div><Button variant="outline" onClick={()=>{void (host.active?api().stopAgentHost():api().startAgentHost()).then(setHost,e=>setError(String(e)))}}>{host.active?'Stop host':'Start host'}</Button></SettingsFields>
 <label>Agent name<Input nativeInput value={name} onChange={e=>setName(e.target.value)}/></label><label>Capability<SettingSelect label="Capability" value={level} options={['Read','Create','Edit','Manage','Full'].map(l=>({value:l,label:l}))} onChange={v=>setLevel(v as Level)}/></label>
 <fieldset><legend>Allowed workspaces</legend>{workspaces.map(w=><label key={w.id}><Checkbox aria-label={w.name} checked={scope.includes(w.id)} onCheckedChange={checked=>setScope(s=>checked?[...s,w.id]:s.filter(id=>id!==w.id))}/>{w.name}</label>)}</fieldset><Button variant="outline" disabled={!name.trim()} onClick={()=>run(()=>{const r=api().execute({type:'agentGrant',name,workspaceIds:scope,level});setToken(r.token);setGrants(api().execute({type:'agentGrants'}));setName('')})}>Create capability</Button>
 {token&&<div role="status"><p>Copy this secret once to the authorized agent's environment. It is not stored in plaintext.</p><Input nativeInput readOnly aria-label="New agent token" value={token}/><Button variant="outline" onClick={()=>setToken('')}>Hide token</Button></div>}
 {grants.map(g=><SettingsFields key={g.id} className=""><div><strong>{g.name} · {g.level}</strong><p>{g.workspaceIds.length} workspace(s) · {g.revoked?'Revoked':'Active'}</p></div><Button variant="outline" disabled={g.revoked} onClick={()=>run(()=>{api().execute({type:'agentRevoke',id:g.id});setGrants(api().execute({type:'agentGrants'}));setToken('')})}>Revoke</Button></SettingsFields>)}{error&&<p role="alert">{error}</p>}</SettingsSection>
}
function RequestPreview({request,view}:{request:AgentRequest;view:WorkspaceView|null}){
 const changes=request.changes.filter(c=>c.status==='pending')
 const shapes:{id:string;geometry:Geometry;color:string;label:string}[]=[]
 for(const p of view?.placements??[])if(!p.deleted)shapes.push({id:p.id,geometry:p,color:'var(--muted)',label:documentText(p.content).slice(0,42)})
 for(const c of changes){
  const before=c.placementId?view?.placements.find(p=>p.id===c.placementId):undefined
  if(c.operation==='trash'&&before)shapes.push({id:c.id,geometry:before,color:'#d04d4d',label:'Remove '+documentText(before.content).slice(0,30)})
  else if(c.geometry||before){const geometry=c.geometry??before!;shapes.push({id:c.id,geometry,color:c.operation==='add'?'#2f9e62':'#bd8d34',label:(c.operation==='add'?'Add ':'Change ')+documentText(c.content??before?.content??textDocument(c.id)).slice(0,32)})}
 }
 if(!shapes.length)return null
 const minX=Math.min(...shapes.map(s=>s.geometry.x))-30,minY=Math.min(...shapes.map(s=>s.geometry.y))-30,maxX=Math.max(...shapes.map(s=>s.geometry.x+s.geometry.width))+30,maxY=Math.max(...shapes.map(s=>s.geometry.y+60))+30
 return <div className="preview-card"><strong>Submitted positions before automatic batch layout</strong><p>Green additions · red removals · amber changes · muted existing placements. Estimated heights; live canvas remains unchanged.</p><svg role="img" aria-label="Proposed placement positions" viewBox={[minX,minY,Math.max(1,maxX-minX),Math.max(1,maxY-minY)].join(' ')} style={{width:'100%',height:180}}>{shapes.map(s=><g key={s.id}><rect x={s.geometry.x} y={s.geometry.y} width={s.geometry.width} height={60} fill={s.color} fillOpacity=".13" stroke={s.color} strokeWidth="2" rx="5"/><title>{s.label}</title><text x={s.geometry.x+8} y={s.geometry.y+24} fill="currentColor" fontSize="12">{s.label}</text></g>)}</svg></div>
}
const loadPushes=(ws:Workspace[])=>Array.from(new Map(ws.flatMap(w=>{try{return api().execute({type:'proposals',workspaceId:w.id,direction:'all'})}catch{return []}}).map(p=>[p.id,p])).values())
const materialSummary=(c:NonNullable<AgentRequest['changes'][number]['command']>)=>JSON.stringify(c,(k,v)=>k==='bytes'?'[offline asset bytes]':v,2)
type Decision='accept'|'reject'|'pending'
type Draft={version:number;decisions:Record<string,Decision>;edits:Record<string,string>;rebased:Record<string,string>;create:boolean}
type Tab='incoming'|'outgoing'|'history'
const pendingChanges=(r:AgentRequest)=>r.changes.filter(c=>c.status==='pending')
const ordinary=(r:AgentRequest)=>r.workspaceId!==null&&pendingChanges(r).length>0&&pendingChanges(r).every(c=>c.operation==='add'&&!c.dependencies.length)
const initialDraft=(r:AgentRequest):Draft=>({version:r.version,decisions:ordinary(r)?Object.fromEntries(pendingChanges(r).map(c=>[c.id,'accept' as const])):{},edits:{},rebased:{},create:false})
const ordered=(rs:AgentRequest[])=>[...rs].sort((a,b)=>b.createdAt-a.createdAt||a.id.localeCompare(b.id))
const snapshot=()=>{const ws=api().execute({type:'list'});return {ws,requests:ordered(api().execute({type:'agentRequests'})),pushes:loadPushes(ws)}}
type Row={key:string;time:number;request?:AgentRequest;proposal?:Proposal}
const paused=(row:Row,ws:Workspace[])=>row.proposal?.paused||!!row.request?.workspaceId&&!ws.some(w=>w.id===row.request?.workspaceId)
function rows(data:ReturnType<typeof snapshot>,tab:Tab,scope?:string):Row[]{
 const agents=tab==='outgoing'?[]:data.requests.filter(r=>(!scope||r.workspaceId===scope)&&(tab==='history'?r.status==='resolved':r.status==='pending')).map(r=>({key:'agent:'+r.id,time:r.createdAt,request:r}))
 const pushes=data.pushes.filter(p=>(!scope||(tab==='outgoing'?p.fromWorkspaceId===scope:tab==='history'?p.fromWorkspaceId===scope||p.toWorkspaceId===scope:p.toWorkspaceId===scope))&&(tab==='history'?p.status!=='pending':p.status==='pending')).map(p=>({key:'push:'+p.id,time:p.createdAt,proposal:p}))
 return [...agents,...pushes].sort((a,b)=>b.time-a.time||a.key.localeCompare(b.key))
}
export function AgentRequests({onClose,onResolved,canResolve,onJump,workspaceId,initialProposalId,listFirst=false}:{listFirst?:boolean;canResolve:()=>boolean;onClose:()=>void;onResolved:()=>void;onExisting?:(workspaceId:string,proposalId:string)=>void;onJump?:(workspaceId:string,ids:string[])=>void;workspaceId?:string;initialProposalId?:string}){
 const [data,setData]=useState(snapshot)
 const [tab,setTab]=useState<Tab>(()=>initialProposalId&&data.pushes.some(p=>p.id===initialProposalId&&p.status!=='pending')?'history':'incoming')
 const [key,setKey]=useState(()=>initialProposalId?'push:'+initialProposalId:rows(data,tab,workspaceId).find(row=>!paused(row,data.ws))?.key??'')
 const [query,setQuery]=useState(''),[sort,setSort]=useState<'newest'|'oldest'>('newest'),[filter,setFilter]=useState<'all'|'agent'|'push'|'paused'>('all'),[listOnly,setListOnly]=useState(listFirst&&!initialProposalId)
 const [drafts,setDrafts]=useState<Record<string,Draft>>({})
 const [error,setError]=useState('')
 const [jump,setJump]=useState<{workspaceId:string;ids:string[]}|null>(null)
 const pushDrafts=useRef(new Map<string,PushReviewDraft>())
 const skipped=useRef(new Set<string>()),scrolls=useRef(new Map<string,number>()),detail=useRef<HTMLDivElement>(null)
 const allRows=rows(data,tab,workspaceId),active=allRows.find(row=>row.key===key)
 const visible=allRows.filter(row=>{const a=row.request,b=row.proposal;const matchesType=filter==='all'||filter==='agent'&&!!a||filter==='push'&&!!b||filter==='paused'&&paused(row,data.ws);const terms=a?[a.title,a.summary,a.agentName,data.ws.find(w=>w.id===a.workspaceId)?.name??'']:[data.ws.find(w=>w.id===b?.fromWorkspaceId)?.name??'',data.ws.find(w=>w.id===b?.toWorkspaceId)?.name??'','Workspace Push'];return matchesType&&terms.join(' ').toLowerCase().includes(query.trim().toLowerCase())}).sort((a,b)=>sort==='oldest'?a.time-b.time||a.key.localeCompare(b.key):b.time-a.time||a.key.localeCompare(b.key))
 const r=active?.request,p=active?.proposal
 const draft=r?(drafts[r.id]??initialDraft(r)):null
 const stale=r?.status==='pending'&&!!draft&&r.version!==draft.version
 const update=(patch:Partial<Draft>)=>{if(r&&draft)setDrafts(old=>({...old,[r.id]:{...draft,...patch}}))}
 const choose=(row:Row|undefined)=>{if(tab==='incoming'&&key&&key!==row?.key)skipped.current.add(key);setKey(row?.key??'');setListOnly(false);setError('');if(row?.request)setDrafts(old=>old[row.request!.id]?old:{...old,[row.request!.id]:initialDraft(row.request!)})}
 useEffect(()=>{const timer=setInterval(()=>{try{setData(snapshot())}catch(e){setError(String(e))}},2500);return()=>clearInterval(timer)},[])
 useEffect(()=>{if(r)setDrafts(old=>old[r.id]?old:{...old,[r.id]:initialDraft(r)})},[r?.id])
 useLayoutEffect(()=>{if(detail.current)detail.current.scrollTop=scrolls.current.get(tab+':'+key)??0},[key,tab])
 const changeTab=(next:Tab)=>{
  if(next===tab)return
  setTab(next)
  choose(rows(data,next,workspaceId).find(row=>next!=='incoming'||!paused(row,data.ws)&&!skipped.current.has(row.key)))
  if(listOnly)setListOnly(true)
 }
 const advance=(updated:ReturnType<typeof snapshot>,completed:string)=>{skipped.current.add(completed);choose(rows(updated,'incoming',workspaceId).find(row=>!paused(row,updated.ws)&&!skipped.current.has(row.key)))}
 const name=(id:string)=>data.ws.find(w=>w.id===id)?.name??'Unavailable workspace'
 let currentView:WorkspaceView|null=null
 try{if(r?.workspaceId)currentView=api().execute({type:'read',id:r.workspaceId})}catch{}
 const selected=r&&draft?pendingChanges(r).filter(c=>draft.decisions[c.id]==='accept').map(c=>c.id):[]
 const submit=(mode:'apply'|'reject-selected')=>{
  if(!r||!draft||stale)return
  try{
   if(!canResolve())throw new Error('Save or retry unsaved edits before resolving requests')
   const accept=mode==='apply'?selected:[],reject=mode==='reject-selected'?selected:pendingChanges(r).filter(c=>draft.decisions[c.id]==='reject').map(c=>c.id)
   const result=api().execute({type:'agentResolve',id:r.id,version:draft.version,accept,reject,feedback:'',create:draft.create,edits:Object.fromEntries(Object.entries(draft.edits).filter(([id])=>accept.includes(id)).map(([id,t])=>[id,textDocument(t)])),rebased:draft.rebased})
   const ids=result.changes.filter(c=>c.operation==='add'&&accept.includes(c.id)&&c.status==='accepted'&&c.resultId).map(c=>c.resultId!)
   if(result.workspaceId&&ids.length)setJump({workspaceId:result.workspaceId,ids})
   const remaining=new Set(pendingChanges(result).map(c=>c.id))
   const keep=<T,>(values:Record<string,T>)=>Object.fromEntries(Object.entries(values).filter(([id])=>remaining.has(id)))
   setDrafts(old=>({...old,[r.id]:{...initialDraft(result),decisions:keep(draft.decisions),edits:keep(draft.edits),rebased:keep(draft.rebased)}}))
   const updated=snapshot();setData(updated);onResolved();advance(updated,'agent:'+r.id)
  }catch(e){setError(String(e))}
 }
 return <section className="requests-view" aria-label="Requests" data-list-only={listOnly||!active}>
  <header className="requests-header">{!listFirst&&<strong>Requests</strong>}<Button variant="ghost" size="sm" onClick={onClose}><ArrowLeftIcon/>Return to canvas</Button></header>
  <div className="requests-toolbar"><div className="requests-search"><SearchIcon className="size-4"/><input type="search" aria-label="Search requests" placeholder="Search requests" value={query} onChange={e=>setQuery(e.target.value)}/></div><Menu><MenuTrigger render={<Button variant="outline" size="sm" aria-label="Sort requests"/>}><ArrowDownUpIcon/>Sort</MenuTrigger><MenuPopup align="end"><MenuRadioGroup value={sort} onValueChange={v=>setSort(v as typeof sort)}>{([{id:"newest",label:"Newest first"},{id:"oldest",label:"Oldest first"}] as const).map(v=><MenuRadioItem key={v.id} value={v.id}>{v.label}<MenuRadioItemIndicator/></MenuRadioItem>)}</MenuRadioGroup></MenuPopup></Menu><Menu><MenuTrigger render={<Button variant="outline" size="sm" aria-label="Filter requests"/>}><ListFilterIcon/>Filters{filter!=="all"&&<span className="filter-active-dot"/>}</MenuTrigger><MenuPopup align="end"><MenuRadioGroup value={filter} onValueChange={v=>setFilter(v as typeof filter)}>{([{id:"all",label:"All requests"},{id:"agent",label:"Agent requests"},{id:"push",label:"Workspace Push"},{id:"paused",label:"Paused"}] as const).map(v=><MenuRadioItem key={v.id} value={v.id}>{v.label}<MenuRadioItemIndicator/></MenuRadioItem>)}</MenuRadioGroup></MenuPopup></Menu><Menu><MenuTrigger render={<Button variant="outline" size="sm" aria-label="Views"/>}><BookmarkIcon/>Views<ChevronDownIcon className="size-3"/></MenuTrigger><MenuPopup align="end"><MenuRadioGroup value={listOnly?"list":"review"} onValueChange={v=>setListOnly(v==="list")}><MenuRadioItem value="list">List view<MenuRadioItemIndicator/></MenuRadioItem><MenuRadioItem value="review" disabled={!active}>Review view<MenuRadioItemIndicator/></MenuRadioItem></MenuRadioGroup></MenuPopup></Menu><Button variant="outline" size="icon-sm" aria-label="Refresh requests" title="Refresh requests" onClick={()=>{try{setData(snapshot());setError("")}catch(e){setError(String(e))}}}><RefreshCwIcon/></Button></div>
  <div className="requests-tabs">{(['incoming','outgoing','history'] as const).map(t=><Button key={t} variant={tab===t?'secondary':'ghost'} size="sm" aria-pressed={tab===t} onClick={()=>changeTab(t)}>{t[0].toUpperCase()+t.slice(1)}{t==='incoming'?' ('+rows(data,t,workspaceId).filter(row=>!paused(row,data.ws)).length+')':''}</Button>)}</div>
  {listOnly&&error&&<p role="alert" className="muted">{error}</p>}
  <div className="reuse-body requests-body">
   <nav className="reuse-nav review-nav" aria-label="Request batches">
    <div className="request-list-source">Local library · {visible.length} {visible.length===1?"request":"requests"}</div>
    {visible.map(row=>{const a=row.request,b=row.proposal,title=a?a.title:name(b!.fromWorkspaceId)+' → '+name(b!.toWorkspaceId),count=a?(a.status==='pending'?pendingChanges(a).length+' pending':a.changes.filter(c=>c.status==='accepted').length+' accepted · '+a.changes.filter(c=>c.status==='rejected').length+' rejected'):(b!.rejectedCount??b!.changes.length)+' changes · '+(b!.paused?'paused':b!.status);return <button key={row.key} className={'review-request'+(key===row.key&&!listOnly?' active':'')} aria-pressed={key===row.key&&!listOnly} onClick={()=>choose(row)}><span className="request-state-icon" aria-hidden>{paused(row,data.ws)?<PauseCircleIcon/>:tab==="history"?(b?.status==="rejected"||b?.status==="withdrawn"||a?.changes.every(c=>c.status==="rejected")?<CircleXIcon/>:<CheckCircle2Icon/>):<CircleDotIcon/>}</span><span className="request-row-content"><span className="request-title" title={a?.summary||title}>{title}</span><small>{a?(a.workspaceId?name(a.workspaceId):a.newWorkspace?.name??"New workspace")+" · "+a.agentName:"Workspace Push"} · {count}{a&&a.status==="pending"&&paused(row,data.ws)?" · paused":""}</small></span><small className="request-date" title={new Date(row.time).toLocaleString()}>{elapsedLabel(row.time)==="now"?"now":elapsedLabel(row.time)+" ago"}</small></button>})}
    {!visible.length&&<p className="muted">{query||filter!=="all"?"No matching requests.":"No "+tab+" requests."}</p>}
   </nav>
   <div ref={detail} onScroll={e=>scrolls.current.set(tab+':'+key,e.currentTarget.scrollTop)} className="reuse-main review-main requests-detail" hidden={listOnly}>
    {p?<ReviewDialog key={tab+':'+p.id} embedded onAccepted={ids=>setJump({workspaceId:p.toWorkspaceId,ids})} canResolve={canResolve} initialDraft={pushDrafts.current.get(tab+':'+p.id)} onDraftChange={draft=>pushDrafts.current.set(tab+':'+p.id,draft)} initialDirection={tab==='outgoing'?'outgoing':'incoming'} workspaceId={tab==='outgoing'?p.fromWorkspaceId:p.toWorkspaceId} initialProposalId={p.id} workspaces={data.ws} onClose={onClose} onResolved={()=>{const updated=snapshot();setData(updated);onResolved();if(tab==='incoming'&&!updated.pushes.some(x=>x.id===p.id&&x.status==='pending'))advance(updated,'push:'+p.id)}} onError={setError}/>:r&&draft?<><div className="review-heading"><div><h2>{r.title}</h2><small>{r.workspaceId?name(r.workspaceId):r.newWorkspace?.name??'Unavailable destination'} · {r.agentName} · version {r.version}</small></div></div><p>{r.summary}</p>
    {active&&paused(active,data.ws)&&<p role="alert">Review paused. Restore the destination to continue.</p>}
    {stale&&<div role="alert" className="warning">This batch changed. Review the new revision before accepting.<Button onClick={()=>setDrafts(old=>({...old,[r.id]:initialDraft(r)}))}>Review new revision</Button></div>}
    {r.workspaceId===null&&r.status==='pending'&&<label className="check-row"><input type="checkbox" checked={draft.create} onChange={e=>update({create:e.target.checked})}/>Approve proposed new workspace</label>}
    <RequestPreview request={r} view={currentView}/>
    {r.changes.some(c=>c.status==='rejected')&&<p className="muted">{r.changes.filter(c=>c.status==='rejected').length} rejected</p>}
    {r.changes.filter(c=>c.status!=='rejected').map(c=>{const current=c.placementId?currentView?.placements.find(p=>p.id===c.placementId):undefined,changed=!!current&&c.baseRevisionId!==current.revisionId;return <article className="preview-card" key={c.id}>
      {ordinary(r)&&c.status==='pending'?<label className="check-row"><input type="checkbox" aria-label={'Select capture '+c.id} checked={draft.decisions[c.id]==='accept'} onChange={e=>update({decisions:{...draft.decisions,[c.id]:e.target.checked?'accept':'pending'}})}/><strong>Capture</strong></label>:<strong>{c.command?.type??c.operation} · {c.status}</strong>}
      {c.dependencies.length>0&&<p>Requires {c.dependencies.join(', ')}</p>}
      {c.command&&<details><summary>Proposed material operation</summary><pre style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{materialSummary(c.command)}</pre></details>}
      {(c.original||c.content)&&<div className="review-comparison">{c.original&&<div className="review-card"><small>Original</small><DocumentView content={c.original} workspaces={data.ws} onPreview={()=>{}}/></div>}{c.original&&<div className="review-card current"><small>Current</small>{current?<DocumentView content={current.content} workspaces={data.ws} onPreview={()=>{}}/>:<p>Unavailable</p>}</div>}{c.content&&<div className="review-card submitted"><small>Proposed</small><DocumentView content={c.content} workspaces={data.ws} onPreview={()=>{}}/></div>}</div>}
      {current&&c.content&&<WordDiff before={documentText(current.content)} after={documentText(c.content)}/>}
      {c.status==='pending'&&<>{changed&&<div role="alert" className="warning">The destination changed. {c.operation==='edit'?<label><input type="checkbox" checked={draft.rebased[c.id]===current!.revisionId} onChange={e=>update({rebased:{...draft.rebased,[c.id]:e.target.checked?current!.revisionId:''}})}/>I reviewed this exact current revision.</label>:'Request a revised proposal before accepting.'}</div>}
      {!ordinary(r)&&<label>Decision<select value={draft.decisions[c.id]??'pending'} onChange={e=>update({decisions:{...draft.decisions,[c.id]:e.target.value as Decision}})}><option value="pending">Leave pending</option><option value="accept" disabled={changed&&(c.operation!=='edit'||draft.rebased[c.id]!==current?.revisionId)}>Accept</option><option value="reject">Reject / keep current</option></select></label>}
      {c.content&&<label>Optional owner wording<textarea value={draft.edits[c.id]??documentText(c.content)} onChange={e=>update({edits:{...draft.edits,[c.id]:e.target.value}})}/></label>}</>}
     </article>})}
    </>:<div className="review-empty"><Icon name="inbox" size={30}/><span>{tab==='incoming'?'No further batches to review.':'Select a request to review.'}</span>{jump&&onJump&&<Button disabled={!data.ws.some(w=>w.id===jump.workspaceId)} onClick={()=>onJump(jump.workspaceId,jump.ids)}>Jump to accepted material</Button>}</div>}
    {error&&<p role="alert" className="warning">{error}</p>}
   </div>
  </div>
  {!listOnly&&r&&draft&&r.status==='pending'&&active&&!paused(active,data.ws)&&<footer className="dialog-footer">{ordinary(r)?<><Button variant="outline" disabled={stale||!selected.length} onClick={()=>submit('reject-selected')}>Reject selected ({selected.length})</Button><Button disabled={stale||!selected.length} onClick={()=>submit('apply')}>Accept selected ({selected.length})</Button></>:<Button disabled={stale||!selected.length&&!pendingChanges(r).some(c=>draft.decisions[c.id]==='reject')&&!draft.create} onClick={()=>submit('apply')}>Apply decisions</Button>}</footer>}
 </section>
}
