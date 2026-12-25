// @vitest-environment jsdom
import {render,fireEvent,cleanup,within} from '@testing-library/react'
import {test,expect,afterEach,vi} from 'vitest'
import {AgentRequests} from '../src/ui/AgentPanel'
import {openLibrary} from '../src/core/library'
import {AgentService,type AgentRequest} from '../src/core/agents'
import {execute,type Command} from '../src/core/commands'
import {textDocument} from '../src/core/types'
afterEach(()=>{cleanup();vi.unstubAllGlobals()})
test('ordinary capture batches default to accepting all, skip deselected captures and advance without cycling',()=>{
 const l=openLibrary(':memory:')
 try{
  const w=l.createWorkspace('Canvas','Destination'),svc=new AgentService(l),g=svc.grant('Writer',[w.id],'Create')
  const submit=(n:number,title:string,createdAt:number)=>{
   const r=svc.dispatch(g.token,{type:'submit',requestId:title,title,workspaceId:w.id,changes:Array.from({length:n},(_,i)=>({id:'c'+i,operation:'add' as const,geometry:{x:i*300,y:0,width:200},content:textDocument(title+' '+i),dependencies:[]}))}) as AgentRequest
   l.db.prepare('UPDATE agent_requests SET body=?,updatedAt=? WHERE id=?').run(JSON.stringify({...r,createdAt,updatedAt:createdAt}),createdAt,r.id)
   return r
  }
  const oldest=submit(4,'Oldest',100),middle=submit(7,'Middle',200),newest=submit(20,'Newest',300)
  vi.stubGlobal('ll3nn',{execute:(c:Command)=>execute(l,c)})
  const r=render(<AgentRequests canResolve={()=>true} onClose={()=>{}} onResolved={()=>{}} onExisting={()=>{}}/>)
  expect(r.getByRole('region',{name:'Requests'})).toBeTruthy()
  expect(r.getByRole('heading',{name:'Newest'})).toBeTruthy()
  expect(r.getByRole('button',{name:'Accept selected (20)'})).toBeTruthy()
  expect(r.queryByText('Feedback',{exact:true})).toBeNull()
  fireEvent.click(r.getByRole('checkbox',{name:'Select capture c0'}))
  fireEvent.click(r.getByRole('checkbox',{name:'Select capture c1'}))
  fireEvent.click(r.getByRole('button',{name:'Accept selected (18)'}))
  expect(svc.request(newest.id).changes.filter(c=>c.status==='accepted')).toHaveLength(18)
  expect(svc.request(newest.id).changes.filter(c=>c.status==='pending')).toHaveLength(2)
  expect(r.getByRole('heading',{name:'Middle'})).toBeTruthy()
  fireEvent.click(r.getByRole('button',{name:'Accept selected (7)'}))
  expect(svc.request(middle.id).status).toBe('resolved')
  expect(r.getByRole('heading',{name:'Oldest'})).toBeTruthy()
  fireEvent.click(r.getByRole('button',{name:'Accept selected (4)'}))
  expect(svc.request(oldest.id).status).toBe('resolved')
  expect(r.queryByRole('heading',{name:'Newest'})).toBeNull()
  expect(r.getByText('No further batches to review.')).toBeTruthy()
  fireEvent.click(r.getByRole('button',{name:/Newest.*2 pending/}))
  expect(r.getByRole('heading',{name:'Newest'})).toBeTruthy()
 }finally{l.close()}
})

test('batch drafts survive switching and newly arriving requests without changing the active review',async()=>{
 vi.useFakeTimers()
 const l=openLibrary(':memory:')
 try{
  const w=l.createWorkspace('Canvas','Destination'),svc=new AgentService(l),g=svc.grant('Writer',[w.id],'Create')
  const submit=(title:string)=>svc.dispatch(g.token,{type:'submit',requestId:title,title,workspaceId:w.id,changes:[{id:'note',operation:'add',geometry:{x:0,y:0,width:200},content:textDocument(title),dependencies:[]}]}) as AgentRequest
  const a=submit('Alpha'),b=submit('Beta')
  vi.stubGlobal('ll3nn',{execute:(c:Command)=>execute(l,c)})
  const r=render(<AgentRequests canResolve={()=>true} onClose={()=>{}} onResolved={()=>{}}/>)
  fireEvent.click(r.getByRole('button',{name:/Alpha.*1 pending/}))
  fireEvent.click(r.getByRole('checkbox',{name:'Select capture note'}))
  fireEvent.change(r.getByRole('textbox'),{target:{value:'Owner draft'}})
  const scroller=r.container.querySelector('.requests-detail') as HTMLDivElement
  scroller.scrollTop=123;fireEvent.scroll(scroller)
  fireEvent.click(r.getByRole('button',{name:/Beta.*1 pending/}))
  fireEvent.click(r.getByRole('button',{name:/Alpha.*1 pending/}))
  expect((r.getByRole('checkbox',{name:'Select capture note'}) as HTMLInputElement).checked).toBe(false)
  expect((r.getByRole('textbox') as HTMLTextAreaElement).value).toBe('Owner draft')
  expect(scroller.scrollTop).toBe(123)
  submit('Gamma')
  const {act}=await import('@testing-library/react')
  await act(async()=>{vi.advanceTimersByTime(2500)})
  expect(r.getByRole('heading',{name:'Alpha'})).toBeTruthy()
  expect(r.getByRole('button',{name:/Gamma.*1 pending/})).toBeTruthy()
  expect((r.getByRole('textbox') as HTMLTextAreaElement).value).toBe('Owner draft')
  expect(svc.request(a.id).status).toBe('pending')
  expect(svc.request(b.id).status).toBe('pending')
 }finally{cleanup();vi.useRealTimers();l.close()}
})
test('workspace Push remains an atomic bundle within Requests, with dependency safeguards and history',()=>{
 const l=openLibrary(':memory:')
 try{
  const a=l.createWorkspace('Canvas','Source'),b=l.createWorkspace('Canvas','Destination')
  const first=l.add(a.id,{x:0,y:0,width:120},textDocument('first')),second=l.add(a.id,{x:200,y:0,width:120},textDocument('second'))
  const [base]=l.push([first.id,second.id],[b.id]),[dependent]=l.push([first.id],[b.id],{dependencies:{[b.id]:[base.id]}})
  vi.stubGlobal('ll3nn',{execute:(c:Command)=>execute(l,c)})
  const r=render(<AgentRequests canResolve={()=>true} onClose={()=>{}} onResolved={()=>{}} initialProposalId={dependent.id}/>)
  expect((r.getByRole('button',{name:'Accept reviewed revision'}) as HTMLButtonElement).disabled).toBe(true)
  expect(l.readWorkspace(b.id).placements).toHaveLength(0)
  fireEvent.click(r.getByRole('button',{name:/Source.*Destination.*2 changes/}))
  fireEvent.click(r.getByRole('button',{name:'Accept reviewed revision'}))
  expect(l.proposal(base.id).status).toBe('accepted')
  expect(l.readWorkspace(b.id).placements).toHaveLength(2)
  fireEvent.click(r.getByRole('button',{name:'History'}))
  expect(r.getByRole('button',{name:/Source.*Destination.*2 changes.*accepted/})).toBeTruthy()
 }finally{l.close()}
})
test('Push review cannot mutate the destination while unsaved canvas changes exist',()=>{
 const l=openLibrary(':memory:')
 try{
  const a=l.createWorkspace('Canvas','Source'),b=l.createWorkspace('Canvas','Destination')
  const first=l.add(a.id,{x:0,y:0,width:120},textDocument('first'))
  const [proposal]=l.push([first.id],[b.id])
  vi.stubGlobal('ll3nn',{execute:(c:Command)=>execute(l,c)})
  const r=render(<AgentRequests canResolve={()=>false} onClose={()=>{}} onResolved={()=>{}} initialProposalId={proposal.id}/>)
  fireEvent.click(r.getByRole('button',{name:'Accept reviewed revision'}))
  expect(l.proposal(proposal.id).status).toBe('pending')
  expect(l.readWorkspace(b.id).placements).toHaveLength(0)
 }finally{l.close()}
})
test('switching Push batches retains unsubmitted conflict choices and wording',()=>{
 const l=openLibrary(':memory:')
 try{
  const a=l.createWorkspace('Canvas','Source'),b=l.createWorkspace('Canvas','Destination'),c=l.createWorkspace('Canvas','Other')
  const g={x:0,y:0,width:200},p=l.add(a.id,g,textDocument('original')),q=l.pull(p.id,b.id,g,p.revisionId)
  l.edit(p.id,textDocument('source wording'));l.edit(q.id,textDocument('destination wording'))
  const [pr]=l.push([p.id],[b.id]);l.push([p.id],[c.id])
  vi.stubGlobal('ll3nn',{execute:(cmd:Command)=>execute(l,cmd)})
  const r=render(<AgentRequests canResolve={()=>true} onClose={()=>{}} onResolved={()=>{}} initialProposalId={pr.id}/>)
  fireEvent.click(r.getByRole('button',{name:'Combine'}))
  fireEvent.change(r.getByRole('textbox',{name:'Combined wording'}),{target:{value:'Owner merge draft'}})
  fireEvent.click(r.getByRole('button',{name:/Source.*Other.*1 changes/}))
  fireEvent.click(r.getByRole('button',{name:/Source.*Destination.*1 changes/}))
  expect((r.getByRole('textbox',{name:'Combined wording'}) as HTMLTextAreaElement).value).toBe('Owner merge draft')
  expect(l.proposal(pr.id).status).toBe('pending')
 }finally{l.close()}
})

test('trashed targets pause both kinds, exclude the badge and resume after restore',()=>{
 const l=openLibrary(':memory:')
 try{
  const a=l.createWorkspace('Canvas','Source'),b=l.createWorkspace('Canvas','Target')
  const svc=new AgentService(l),g=svc.grant('Writer',[b.id],'Create')
  const r=svc.dispatch(g.token,{type:'submit',requestId:'paused',title:'Paused batch',workspaceId:b.id,changes:[{id:'x',operation:'add',geometry:{x:0,y:0,width:200},content:textDocument('capture'),dependencies:[]}]}) as AgentRequest
  const [p]=l.push([l.add(a.id,{x:0,y:0,width:120},textDocument('push')).id],[b.id])
  l.trashWorkspace(b.id,l.workspaceTrashImpact(b.id).token)
  expect(svc.pendingCount()).toBe(0)
  expect(()=>svc.resolve(r.id,1,[],['x'],'')).toThrow(/Trash/)
  expect(()=>l.reject(p.id,l.review(p.id).token)).toThrow(/Trash/)
  vi.stubGlobal('ll3nn',{execute:(c:Command)=>execute(l,c)})
  const ui=render(<AgentRequests canResolve={()=>true} onClose={()=>{}} onResolved={()=>{}}/>)
  expect(ui.getByRole('button',{name:'Incoming (0)'})).toBeTruthy()
  fireEvent.click(ui.getByRole('button',{name:/Paused batch/}))
  expect(ui.queryByRole('button',{name:/Accept selected/})).toBeNull()
  l.restoreWorkspace(b.id)
  expect(svc.pendingCount()).toBe(1)
  expect(l.proposal(p.id).paused).toBe(false)
 }finally{l.close()}
})

test('Push jump selects only new independent placements, no manual refresh',()=>{
 const l=openLibrary(':memory:')
 try{
  const a=l.createWorkspace('Canvas','Source'),b=l.createWorkspace('Canvas','Destination')
  const ids=[0,1].map(i=>l.add(a.id,{x:i*200,y:0,width:120},textDocument(String(i))).id)
  l.push(ids,[b.id])
  vi.stubGlobal('ll3nn',{execute:(c:Command)=>execute(l,c)})
  const jump=vi.fn(),ui=render(<AgentRequests canResolve={()=>true} onClose={()=>{}} onResolved={()=>{}} onJump={jump}/>)
  expect(ui.getByRole('button',{name:'Refresh requests'})).toBeTruthy()
  fireEvent.click(ui.getByRole('button',{name:'Accept reviewed revision'}))
  fireEvent.click(ui.getByRole('button',{name:'Jump to accepted material'}))
  const ps=l.readWorkspace(b.id).placements
  expect(jump).toHaveBeenCalledWith(b.id,ps.map(p=>p.id))
  expect(ps.every(p=>!p.groupId&&!p.sectionId)).toBe(true)
 }finally{l.close()}
})

test('manually skipped batches stay pending and partial decisions keep unsubmitted wording',()=>{
 const l=openLibrary(':memory:')
 try{
  const w=l.createWorkspace('Canvas','Destination'),svc=new AgentService(l),g=svc.grant('Writer',[w.id],'Create')
  for(const title of ['First','Second'])svc.dispatch(g.token,{type:'submit',requestId:title,title,workspaceId:w.id,changes:['left','right'].map(id=>({id,operation:'add' as const,geometry:{x:0,y:0,width:200},content:textDocument(id),dependencies:[]}))})
  vi.stubGlobal('ll3nn',{execute:(c:Command)=>execute(l,c)})
  const ui=render(<AgentRequests canResolve={()=>true} onClose={()=>{}} onResolved={()=>{}}/>)
  const next=ui.queryByRole('heading',{name:'First',hidden:true})?.textContent==='First'?'Second':'First'
  fireEvent.click(ui.getByRole('button',{name:new RegExp(next+'.*2 pending')}))
  fireEvent.change(ui.getAllByRole('textbox')[1],{target:{value:'keep my wording'}})
  fireEvent.click(ui.getByRole('checkbox',{name:'Select capture right'}))
  fireEvent.click(ui.getByRole('button',{name:'Accept selected (1)'}))
  expect(ui.getByText('No further batches to review.')).toBeTruthy()
  fireEvent.click(ui.getByRole('button',{name:/1 pending/}))
  expect(ui.getByDisplayValue('keep my wording')).toBeTruthy()
  expect((ui.getByRole('checkbox',{name:'Select capture right'}) as HTMLInputElement).checked).toBe(false)
 }finally{l.close()}
})
