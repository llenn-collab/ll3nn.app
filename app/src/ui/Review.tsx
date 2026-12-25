import {useLayoutEffect,useState} from 'react'
import type {ProposalReview,Proposal,Resolutions,Resolution} from '../core/review'
import type {Document,Workspace} from '../core/types'
import {documentText,textDocument} from '../core/types'
import {DocumentView} from './DocumentView'
import {Icon} from './Icon'
import {WordDiff} from './WordDiff'
export type PushReviewDraft={review:ProposalReview|null;choices:Resolutions;ack:boolean;message:string}
export function ReviewDialog({workspaceId,initialProposalId,workspaces,onClose,onResolved,onError,embedded=false,initialDirection='incoming',canResolve=()=>true,onAccepted,initialDraft,onDraftChange}:{workspaceId:string;initialProposalId?:string;workspaces:Workspace[];onClose:()=>void;onResolved:()=>void;onError:(message:string)=>void;embedded?:boolean;initialDirection?:'incoming'|'outgoing';canResolve?:()=>boolean;onAccepted?:(ids:string[])=>void;initialDraft?:PushReviewDraft;onDraftChange?:(draft:PushReviewDraft)=>void}){
 const [direction,setDirection]=useState<'incoming'|'outgoing'>(initialDirection)
 const [proposals,setProposals]=useState(()=>window.ll3nn.execute({type:'proposals',workspaceId,direction:'all'}))
 const [review,setReview]=useState<ProposalReview|null>(()=>initialDraft?initialDraft.review:initialProposalId?window.ll3nn.execute({type:'review',id:initialProposalId}):null)
 const [choices,setChoices]=useState<Resolutions>(()=>initialDraft?.choices??{})
 const [message,setMessage]=useState(initialDraft?.message??''),[ack,setAck]=useState(initialDraft?.ack??false)
 useLayoutEffect(()=>{onDraftChange?.({review,choices,ack,message})},[review,choices,ack,message,onDraftChange])
 const name=(id:string)=>workspaces.find(w=>w.id===id)?.name??'Missing workspace'
 const shown=proposals.filter(p=>direction==='incoming'?p.toWorkspaceId===workspaceId:p.fromWorkspaceId===workspaceId)
 const load=(id:string)=>{try{setReview(window.ll3nn.execute({type:'review',id}));setChoices({});setMessage('');setAck(false)}catch(e){setMessage(String(e))}}
 const update=()=>{setProposals(window.ll3nn.execute({type:'proposals',workspaceId,direction:'all'}));onResolved()}
 const decide=(mode:'accept'|'reject')=>{
  if(!review)return
  try{
   if(!canResolve())throw new Error('Save or retry unsaved edits before resolving requests')
   const cmd=mode==='accept'?{type:'accept' as const,id:review.proposal.id,token:review.token,choices,acknowledgeDependencies:ack}:{type:'reject' as const,id:review.proposal.id,token:review.token}
   const result=window.ll3nn.execute(cmd)
   if(result.acceptedIds?.length)onAccepted?.(result.acceptedIds)
   update();load(review.proposal.id)
  }catch(e){setMessage(e instanceof Error?e.message:String(e))}
 }
 const choose=(id:string,choice:Resolution)=>setChoices(old=>({...old,[id]:choice}))
 const preview=(label:string,doc:Document|null,variant='')=><div className={'review-card '+variant}><small>{label}</small>{doc?<DocumentView content={doc} workspaces={workspaces} onPreview={()=>{}}/>:<p className="muted">No placement</p>}</div>
 const stale=review?.proposal.status==='pending'&&window.ll3nn.execute({type:'review',id:review.proposal.id}).token!==review.token
 const actionable=!stale&&review?.proposal.status==='pending'&&!review.proposal.paused&&direction==='incoming'
 const outgoing=!stale&&review?.proposal.status==='pending'&&!review.proposal.paused&&direction==='outgoing'
 const outgoingAction=(all:boolean,withdraw=false)=>{
  if(!review)return
  try{
   if(!canResolve())throw new Error('Save or retry unsaved edits before resolving requests')
   const p=review.proposal
   if(withdraw)window.ll3nn.execute({type:'withdraw',id:p.id,version:p.version})
   else{
    const signature=(x:Proposal)=>JSON.stringify(x.changes.map(c=>[c.operation,c.source.id]).sort())
    const batches=all?proposals.filter(x=>x.fromWorkspaceId===workspaceId&&x.status==='pending'&&!x.paused&&signature(x)===signature(p)):[p]
    window.ll3nn.execute({type:'updatePush',ids:batches.map(x=>x.id),versions:Object.fromEntries(batches.map(x=>[x.id,x.version]))})
   }
   update();load(p.id)
  }catch(e){setMessage(String(e))}
 }
 return <div className={embedded?"embedded-review":"overlay"} onMouseDown={e=>{if(!embedded&&e.target===e.currentTarget)onClose()}}><section className={embedded?"embedded-review-inner":"review-dialog"} role={embedded?"region":"dialog"} aria-modal={embedded?undefined:true} aria-label="Workspace Push review">
  {!embedded&&<header className="modal-header"><strong>Reviews</strong><button className="icon-button" aria-label="Close reviews" onClick={onClose}><Icon name="x"/></button></header>}
  <div className="reuse-body">
   {!embedded&&<nav className="reuse-nav review-nav"><div className="segmented"><button className={direction==='incoming'?'active':''} onClick={()=>{setDirection('incoming');setReview(null)}}>Incoming ({proposals.filter(p=>p.toWorkspaceId===workspaceId&&p.status==='pending').length})</button><button className={direction==='outgoing'?'active':''} onClick={()=>{setDirection('outgoing');setReview(null)}}>Outgoing ({proposals.filter(p=>p.fromWorkspaceId===workspaceId&&p.status==='pending').length})</button></div>
    {shown.map(p=><button className={'review-request'+(review?.proposal.id===p.id?' active':'')} key={p.id} onClick={()=>load(p.id)}><span>{direction==='incoming'?name(p.fromWorkspaceId):name(p.toWorkspaceId)}</span><small>{p.changes.length} change{p.changes.length===1?'':'s'} · {(p.paused?'paused · In Trash':p.status)}</small></button>)}
    {!shown.length&&<p className="muted">No {direction} requests.</p>}
   </nav>}
   <main className="reuse-main review-main">
    {review?<><div className="review-heading"><div><h2>{name(review.proposal.fromWorkspaceId)} → {name(review.proposal.toWorkspaceId)}</h2><small>Revision {review.proposal.version} · {review.proposal.status}</small></div>{stale&&<button className="secondary-button" onClick={()=>load(review.proposal.id)}>Review changed batch</button>}</div>
    {review.blocked.length>0&&<div role="alert" className="warning">{review.blocked.join(' · ')}</div>}
    {review.dependencyChanged&&<div className="warning">A prerequisite changed. Compare this request against the revised prerequisite. {actionable&&<label className="check-row"><input type="checkbox" checked={ack} onChange={e=>setAck(e.target.checked)}/> I have reviewed the revised prerequisite</label>}</div>}
    {review.changes.map(c=><section className="review-change" key={c.id}><h3>{c.label}</h3>
      {(c.sourceChanged||c.targetChanged)&&<div className="warning">{c.sourceChanged?'The sender changed after submission. Only the fixed submitted version is reviewed. ':''}{c.targetChanged?'The destination changed. Compare the current version with the submission.':''}</div>}
      <div className="review-comparison">{preview('Common original',c.original)}{preview('Submitted',c.submitted,'submitted')}{preview('Current destination',c.current,'current')}</div>
      {c.submitted&&c.current&&<WordDiff before={documentText(c.current)} after={documentText(c.submitted)}/>}
      {actionable&&c.conflict&&<div className="resolution"><span>Choose a resolution · combined wording returns to the sender for approval</span><div className="segmented"><button className={choices[c.id]?.mode==='submitted'?'active':''} onClick={()=>choose(c.id,{mode:'submitted'})}>Submitted</button><button className={choices[c.id]?.mode==='current'?'active':''} onClick={()=>choose(c.id,{mode:'current'})}>Keep current</button>{c.operation==='upsert'&&<button className={choices[c.id]?.mode==='combined'?'active':''} onClick={()=>choose(c.id,{mode:'combined',content:textDocument(documentText(c.current??c.submitted??textDocument('')))})}>Combine</button>}</div>{choices[c.id]?.mode==='combined'&&<textarea aria-label="Combined wording" value={documentText((choices[c.id] as {mode:'combined';content:Document}).content)} onChange={e=>choose(c.id,{mode:'combined',content:textDocument(e.target.value)})}/>}</div>}
    </section>)}
    </>:<div className="review-empty"><Icon name="inbox" size={30}/><span>Select a request to compare its fixed changes.</span></div>}
    {message&&<div className="warning" role="alert">{message}</div>}
   </main>
  </div>
  <footer className="dialog-footer">{!embedded&&<button className="secondary-button" onClick={onClose}>Close</button>}{outgoing&&review&&<><button className="secondary-button" onClick={()=>outgoingAction(false,true)}>Withdraw</button><button className="secondary-button" onClick={()=>outgoingAction(false)}>Update this pending request</button><button className="primary-button" onClick={()=>outgoingAction(true)}>Update matching pending requests</button></>}{actionable&&review&&<><button className="secondary-button" onClick={()=>decide('reject')}>Reject</button><button className="primary-button" disabled={review.blocked.length>0||review.dependencyChanged&&!ack||review.changes.some(c=>c.conflict&&!choices[c.id])} onClick={()=>decide('accept')}>Accept reviewed revision</button></>}</footer>
 </section></div>
}
