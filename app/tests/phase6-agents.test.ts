import {test,expect} from 'vitest'
import {openLibrary} from '../src/core/library'
import {AgentService} from '../src/core/agents'
import {textDocument} from '../src/core/types'
test('agent requests are staged, scoped, idempotent, partially resolved, and undoable',()=>{
 const l=openLibrary(':memory:');try{
 const a=l.createWorkspace('Canvas','A'),b=l.createWorkspace('Universe','B'),svc=new AgentService(l)
 const {token,id}=svc.grant('Writer',[a.id],'Edit')
 const p=l.add(a.id,{x:0,y:0,width:200},textDocument('base'))
 const other=l.add(b.id,{x:0,y:0,width:200},textDocument('private'))
 expect(svc.dispatch(token,{type:'list'})).toEqual([a])
 expect(()=>svc.dispatch(token,{type:'read',workspaceId:b.id})).toThrow()
 const changes=Array.from({length:50},(_,i)=>({id:'c'+i,operation:'add' as const,geometry:{x:i*300,y:50,width:200},content:textDocument('note '+i),dependencies:[]}))
 const input={type:'submit' as const,requestId:'batch-1',title:'50 notes',workspaceId:a.id,changes}
 const req=svc.dispatch(token,input) as any
 expect(svc.dispatch(token,input)).toEqual(req)
 expect(l.readWorkspace(a.id).placements).toHaveLength(1)
 expect(()=>svc.dispatch(token,{...input,workspaceId:b.id})).toThrow()
 const result=svc.resolve(req.id,req.version,changes.slice(0,40).map(c=>c.id),changes.slice(40,45).map(c=>c.id),'Review later')
 expect(result.changes.filter(c=>c.status==='accepted')).toHaveLength(40)
 expect(result.changes.filter(c=>c.status==='rejected')).toHaveLength(5)
 expect(result.changes.filter(c=>c.status==='pending')).toHaveLength(5)
 expect(l.readWorkspace(a.id).placements).toHaveLength(41)
 l.undo(a.id);expect(l.readWorkspace(a.id).placements).toHaveLength(1)
 expect(l.placement(other.id).content).toEqual(textDocument('private'))
 const edit=svc.dispatch(token,{type:'submit',requestId:'edit-1',title:'Edit',workspaceId:a.id,changes:[{id:'edit',operation:'edit',placementId:p.id,baseRevisionId:p.revisionId,content:textDocument('agent'),dependencies:[]}]}) as any
 l.edit(p.id,textDocument('owner'))
 expect(()=>svc.resolve(edit.id,edit.version,['edit'],[],'')).toThrow(/changed|stale/i)
 svc.revoke(id);expect(()=>svc.dispatch(token,{type:'list'})).toThrow()
 expect(()=>svc.resolve(req.id,result.version,['c49'],[],'')).toThrow()
 }finally{l.close()}
})
test('read-only credentials cannot submit, dependencies block, and workspace creation requires owner',()=>{
 const l=openLibrary(':memory:');try{
 const a=l.createWorkspace('Canvas','A'),svc=new AgentService(l),r=svc.grant('Reader',[a.id],'Read'),g=svc.grant('Manager',[a.id],'Full')
 const input={type:'submit' as const,requestId:'new',title:'Draft',workspaceId:a.id,changes:[{id:'a',operation:'add' as const,geometry:{x:1,y:1,width:180},content:textDocument('a'),dependencies:[]},{id:'b',operation:'add' as const,geometry:{x:2,y:2,width:180},content:textDocument('b'),dependencies:['a']}]}
 expect(()=>svc.dispatch(r.token,input)).toThrow()
 const q=svc.dispatch(g.token,input) as any
 expect(()=>svc.resolve(q.id,q.version,['b'],[],'')).toThrow(/dependency/i)
 expect(l.readWorkspace(a.id).placements).toHaveLength(0)
 const nw=svc.dispatch(g.token,{type:'submit',requestId:'nw',title:'New workspace',workspaceId:null,newWorkspace:{kind:'Universe',name:'Proposed'},changes:[]}) as any
 expect(l.listWorkspaces()).toHaveLength(1)
 svc.resolve(nw.id,nw.version,[],[],'',true)
 expect(l.listWorkspaces()).toHaveLength(2)
 }finally{l.close()}
})
test('concurrent local clients submit without integrating changes; duplicate requests survive reopening',async()=>{
 const {startAgentServer,agentCall}=await import('../src/core/agentTransport')
 const {testContext}=await import('../src/core/testIsolation')
 const {join}=await import('node:path');const {randomUUID}=await import('node:crypto')
 const root=testContext()!.root,path=join(root,'agent-'+randomUUID().slice(0,8)+'.sqlite'),socket=join(root,'a-'+randomUUID().slice(0,8)+'.sock')
 let l=openLibrary(path);const w=l.createWorkspace('Canvas','Concurrent'),svc=new AgentService(l),a=svc.grant('A',[w.id],'Create'),b=svc.grant('B',[w.id],'Create')
 const h=await startAgentServer(socket,()=>l)
 const submission={type:'submit' as const,requestId:'same',title:'Parallel',workspaceId:w.id,changes:[{id:'new',operation:'add' as const,geometry:{x:0,y:0,width:100},content:textDocument('frozen'),dependencies:[]}]}
 try{
  const [one,two,duplicate]=await Promise.all([agentCall(socket,a.token,submission),agentCall(socket,b.token,submission),agentCall(socket,a.token,submission)])
  expect(one).toEqual(duplicate);expect(one).not.toEqual(two);expect(l.readWorkspace(w.id).placements).toHaveLength(0)
  await expect(agentCall(socket,a.token,{type:'agentResolve'} as any)).rejects.toThrow()
  l.close();l=openLibrary(path)
  expect(new AgentService(l).requests()).toHaveLength(2)
  expect(await agentCall(socket,a.token,submission)).toEqual(one)
 }finally{await h.close();l.close()}
})
