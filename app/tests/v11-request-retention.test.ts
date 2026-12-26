import {test,expect} from 'vitest'
import {openLibrary} from '../src/core/library'
import {AgentService,type AgentRequest} from '../src/core/agents'
import {textDocument} from '../src/core/types'
import {evaluateSpatial,defaultSpacingPolicy} from '../src/core/spatialGrammar'
import {estimatePortableHeight} from '../src/core/portable'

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

import {restore} from '../src/core/backup'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
test('restore sanitizes historical rejections on the live copy and preserves backup bytes and sources',()=>{
 const path=join(process.env.LL3NN_TEST_ROOT!,'legacy-requests.sqlite')
 const l=openLibrary(path)
 const a=l.createWorkspace('Canvas','Source'),b=l.createWorkspace('Canvas','Target')
 const source=l.add(a.id,{x:0,y:0,width:200},textDocument('private snapshot'))
 const [p]=l.push([source.id],[b.id])
 l.reject(p.id,l.review(p.id).token)
 const svc=new AgentService(l),g=svc.grant('Writer',[b.id],'Create')
 const r=svc.dispatch(g.token,{type:'submit',requestId:'legacy',title:'legacy',workspaceId:b.id,changes:[{id:'x',operation:'add',geometry:{x:0,y:0,width:200},content:textDocument('old payload'),dependencies:[]}]}) as AgentRequest
 l.db.prepare('UPDATE agent_requests SET body=? WHERE id=?').run(JSON.stringify({...r,status:'resolved',changes:[{...r.changes[0],status:'rejected'}]}),r.id)
 l.db.prepare('UPDATE proposals SET changes=? WHERE id=?').run(JSON.stringify(p.changes),p.id)
 l.close()
 const bytes=readFileSync(path)
 restore(path,path+'.copy')
 const copy=openLibrary(path+'.copy')
 try{
  expect(JSON.stringify(copy.db.prepare('SELECT body FROM agent_requests').all())).not.toContain('old payload')
  expect(copy.proposal(p.id)).toMatchObject({changes:[],rejectedCount:1})
  expect(copy.placement(source.id).content).toEqual(source.content)
  expect(readFileSync(path).equals(bytes)).toBe(true)
 }finally{copy.close()}
})

test('approval lays out seven captures in source order at the saved view with independent column heights',()=>{
 const l=openLibrary(':memory:')
 try{
  const w=l.createWorkspace('Canvas','Target'),svc=new AgentService(l),g=svc.grant('Writer',[w.id],'Create')
  l.setSetting('cameras',{[w.id]:{x:-20000,y:-10000,scale:2}})
  l.add(w.id,{x:10000,y:5000,width:500},textDocument('occupied'))
  const r=svc.dispatch(g.token,{type:'submit',requestId:'grid',title:'grid',workspaceId:w.id,changes:Array.from({length:7},(_,i)=>({id:'c'+i,operation:'add' as const,geometry:{x:0,y:0,width:200},content:textDocument(i?String(i):'a'.repeat(400)),dependencies:[]}))}) as AgentRequest
  const ps=svc.resolve(r.id,1,r.changes.map(c=>c.id).reverse(),[],'').changes.map(c=>l.placement(c.resultId!))
  expect(new Set(ps.map(p=>p.x)).size).toBe(4)
  expect(ps[0].x).toBe(ps[4].x)
  expect(ps[0].x).toBeGreaterThan(8800)
  expect(ps[4].y).toBeGreaterThan(ps[5].y)
  expect(ps.every(p=>p.x+200<=10000||p.x>=10500||p.y>=5100||p.y+500<=5000)).toBe(true)
  const view=l.readWorkspace(w.id)
  expect(evaluateSpatial({placements:view.placements,sections:view.sections,heights:Object.fromEntries(view.placements.map(p=>[p.id,estimatePortableHeight(p)]))},defaultSpacingPolicy).ok).toBe(true)
 }finally{l.close()}
})

test('mixed revisions keep the destination, discard rejected edits and refuse stale approval',()=>{
 const l=openLibrary(':memory:')
 try{
  const w=l.createWorkspace('Canvas','Target'),svc=new AgentService(l),g=svc.grant('Writer',[w.id],'Edit')
  const p=l.add(w.id,{x:0,y:0,width:180},textDocument('original'))
  const add={id:'add',operation:'add' as const,geometry:{x:0,y:0,width:180},content:textDocument('addition'),dependencies:[]}
  const r=svc.dispatch(g.token,{type:'submit',requestId:'mix',title:'mix',workspaceId:w.id,changes:[{id:'edit',operation:'edit',placementId:p.id,baseRevisionId:p.revisionId,content:textDocument('discard me'),dependencies:[]},add]}) as AgentRequest
  svc.resolve(r.id,1,[],['edit'],'')
  const updated=svc.dispatch(g.token,{type:'revise',id:r.id,version:2,changes:[{...add,content:textDocument('revised')}]}) as AgentRequest
  expect(updated.workspaceId).toBe(w.id)
  expect(JSON.stringify(updated)).not.toContain('discard me')
  expect(()=>svc.resolve(r.id,2,['add'],[],'')).toThrow(/changed/)
  expect(l.placement(p.id).content).toEqual(p.content)
  expect(svc.resolve(r.id,3,['add'],[],'').status).toBe('resolved')
 }finally{l.close()}
})

test('stale outgoing review cannot withdraw or partially update matching Push batches',()=>{
 const l=openLibrary(':memory:')
 try{
  const [a,b,c]=['A','B','C'].map(n=>l.createWorkspace('Canvas',n))
  const p=l.add(a.id,{x:0,y:0,width:180},textDocument('source'))
  const [first,second]=l.push([p.id],[b.id,c.id])
  const versions={[first.id]:first.version,[second.id]:second.version}
  l.updatePush([second.id])
  expect(()=>l.updatePush([first.id,second.id],versions)).toThrow(/changed/)
  expect(l.proposal(first.id).version).toBe(first.version)
  expect(()=>l.withdraw(second.id,second.version)).toThrow(/changed/)
  expect(l.proposal(second.id).status).toBe('pending')
 }finally{l.close()}
})
