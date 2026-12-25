import {test,expect} from 'vitest'
import {openLibrary} from '../src/core/library'
import {AgentService,type AgentRequest} from '../src/core/agents'
import {textDocument} from '../src/core/types'

test('rejecting a capture removes its content from the stored request and subsequent review without touching existing material',()=>{
 const l=openLibrary(':memory:')
 try{
  const w=l.createWorkspace('Canvas','Fixture'),svc=new AgentService(l),g=svc.grant('Writer',[w.id],'Create')
  const existing=l.add(w.id,{x:0,y:0,width:200},textDocument('existing source'))
  const input={type:'submit' as const,requestId:'batch',title:'Capture batch',workspaceId:w.id,changes:[
   {id:'discard',operation:'add' as const,geometry:{x:10,y:10,width:120},content:textDocument('REJECTED-CAPTURE-PAYLOAD'),dependencies:[]},
   {id:'keep',operation:'add' as const,geometry:{x:200,y:0,width:120},content:textDocument('pending capture'),dependencies:[]}
  ]}
  const request=svc.dispatch(g.token,input) as AgentRequest
  const result=svc.resolve(request.id,request.version,[],['discard'],'')
  expect(result.changes.map(c=>[c.id,c.status])).toEqual([['discard','rejected'],['keep','pending']])
  expect(JSON.stringify(result)).not.toContain('REJECTED-CAPTURE-PAYLOAD')
  expect(JSON.stringify(svc.requests())).not.toContain('REJECTED-CAPTURE-PAYLOAD')
  expect(JSON.stringify(svc.dispatch(g.token,input))).not.toContain('REJECTED-CAPTURE-PAYLOAD')
  const stored=l.db.prepare('SELECT body FROM agent_requests WHERE id=?').get(request.id) as {body:string}
  expect(stored.body).not.toContain('REJECTED-CAPTURE-PAYLOAD')
  expect(l.placement(existing.id).content).toEqual(textDocument('existing source'))
  const done=svc.resolve(request.id,result.version,['keep'],[],'')
  expect(done.status).toBe('resolved')
  expect(l.readWorkspace(w.id).placements.map(p=>p.content)).toEqual([textDocument('existing source'),textDocument('pending capture')])
  expect(JSON.stringify(svc.request(request.id))).not.toContain('REJECTED-CAPTURE-PAYLOAD')
 }finally{l.close()}
})
