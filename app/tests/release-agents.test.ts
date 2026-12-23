import {test,expect} from 'vitest'
import {openLibrary} from '../src/core/library'
import {AgentService,type AgentCommand} from '../src/core/agents'
import {textDocument} from '../src/core/types'
test('scoped discovery, export and media never reveal another workspace or global extension data',()=>{
 const l=openLibrary(':memory:');try{
  const a=l.createWorkspace('Canvas','Allowed'),b=l.createWorkspace('Universe','Private'),p=l.add(a.id,{x:0,y:0,width:160},textDocument('allowed')),q=l.add(b.id,{x:0,y:0,width:160},textDocument('PRIVATE-MARKER'))
  const asset=l.importImage(b.id,{x:0,y:300,width:160},Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLbtAAAAABJRU5ErkJggg==','base64'),'image/png')
  l.setSetting('portableExtensions',{private:'PRIVATE-MARKER'})
  const svc=new AgentService(l),g=svc.grant('Reader',[a.id],'Read')
  const call=(c:unknown)=>svc.dispatch(g.token,c as AgentCommand)
  expect(call({type:'element',id:p.id})).toMatchObject({id:p.id})
  expect(()=>call({type:'element',id:q.id})).toThrow()
  expect(()=>call({type:'media',hash:asset.mediaHash})).toThrow()
  const doc=call({type:'export',workspaceIds:[a.id]})
  expect(JSON.stringify(doc)).not.toContain('PRIVATE-MARKER')
  expect(()=>call({type:'export',workspaceIds:[a.id,b.id]})).toThrow()
  expect(()=>call({type:'submit',requestId:'denied',title:'x',workspaceId:a.id,changes:[{id:'a',operation:'add',geometry:{x:0,y:0,width:100},content:textDocument('x'),dependencies:[]}]})).toThrow()
 }finally{l.close()}
})
test('partial request revision preserves resolved changes and requires review of new version',()=>{
 const l=openLibrary(':memory:');try{
  const w=l.createWorkspace('Canvas','A'),svc=new AgentService(l),g=svc.grant('Writer',[w.id],'Edit'),change=(id:string,t:string,dependencies:string[]=[])=>({id,operation:'add' as const,geometry:{x:100,y:100,width:120},content:textDocument(t),dependencies})
  const r=svc.dispatch(g.token,{type:'submit',requestId:'r',title:'batch',workspaceId:w.id,changes:[change('a','one'),change('b','two'),change('c','three')]}) as any
  const partial=svc.resolve(r.id,r.version,['a'],['b'],'revise c')
  const revised=svc.dispatch(g.token,{type:'revise',id:r.id,version:partial.version,changes:[change('c','revised',['a'])]}) as any
  expect(revised.changes.map((x:any)=>[x.id,x.status])).toEqual([['a','accepted'],['b','rejected'],['c','pending']])
  expect(()=>svc.resolve(r.id,partial.version,['c'],[],'')).toThrow(/changed/i)
  svc.resolve(r.id,revised.version,['c'],[],'')
  expect(l.readWorkspace(w.id).placements.map(p=>p.content)).toEqual([textDocument('one'),textDocument('revised')])
 }finally{l.close()}
})
test('material proposals stage sections, references, portable imports and relationship controls through owner approval only',()=>{
 const l=openLibrary(':memory:');try{
  const w=l.createWorkspace('Canvas','A'),other=l.createWorkspace('Universe','B'),p=l.add(w.id,{x:0,y:0,width:120},textDocument('one')),q=l.add(w.id,{x:300,y:0,width:120},textDocument('two')),outside=l.add(other.id,{x:0,y:0,width:120},textDocument('private')),e=l.connect(p.id,q.id)
  const svc=new AgentService(l),g=svc.grant('Writer',[w.id],'Manage'),call=(c:unknown)=>svc.dispatch(g.token,c as AgentCommand)
  const material=(id:string,command:unknown)=>({id,operation:'material',command,dependencies:[]})
  const submit=(requestId:string,changes:unknown[])=>call({type:'submit',requestId,title:requestId,workspaceId:w.id,changes}) as any
  expect(()=>submit('cross',[material('a',{type:'group',ids:[p.id,outside.id]})])).toThrow()
  expect(()=>submit('admin',[material('a',{type:'purgeTrash',scope:{workspaces:[w.id],elements:[]},token:'x'})])).toThrow()
  const req=submit('section',[material('a',{type:'createSection',workspaceId:w.id,title:'Topic',geometry:{x:-20,y:-40,width:600,height:300},ids:[p.id,q.id]})])
  expect(l.readWorkspace(w.id).sections).toEqual([])
  svc.resolve(req.id,req.version,['a'],[],'');expect(l.readWorkspace(w.id).sections).toHaveLength(1);l.undo(w.id);expect(l.readWorkspace(w.id).sections).toEqual([])
  const req2=submit('media',[material('a',{type:'addReference',workspaceId:w.id,geometry:{x:800,y:0,width:220},url:'https://example.com',kind:'link'}),material('b',{type:'styleConnection',id:e.id,patch:{label:'depends on'}})])
  expect(l.readWorkspace(w.id).placements).toHaveLength(2);expect(l.readWorkspace(w.id).connections[0].label).toBe('')
  svc.resolve(req2.id,req2.version,['a','b'],[],'');expect(l.readWorkspace(w.id).placements).toHaveLength(3);expect(l.readWorkspace(w.id).connections[0].label).toBe('depends on')
  l.undo(w.id);expect(l.readWorkspace(w.id).placements).toHaveLength(2);expect(l.readWorkspace(w.id).connections[0].label).toBe('')
  const pkg=l.exportPortable({workspaceIds:[w.id],placementIds:[p.id],outside:'omit'})
  const req3=submit('import',[material('a',{type:'importPortable',destination:w.id,document:pkg,offset:{x:1000,y:1000},layout:'freeform'})])
  svc.resolve(req3.id,req3.version,['a'],[],'');expect(l.readWorkspace(w.id).placements).toHaveLength(3)
 }finally{l.close()}
})
test('new workspace graph can be approved and its placements undone together; rejection creates nothing',()=>{
 const l=openLibrary(':memory:');try{
  const svc=new AgentService(l),g=svc.grant('Builder',[],'Full')
  const submit=(requestId:string)=>svc.dispatch(g.token,{type:'submit',requestId,title:'Graph',workspaceId:null,newWorkspace:{kind:'Canvas',name:'Graph'},changes:[
   {id:'a',operation:'add',content:textDocument('A'),geometry:{x:0,y:0,width:100},dependencies:[]},
   {id:'b',operation:'add',content:textDocument('B'),geometry:{x:200,y:0,width:100},dependencies:[]},
   {id:'edge',operation:'connect',fromId:'change:a',toId:'change:b',dependencies:['a','b']}
  ]}) as any
  const first=submit('reject');expect(svc.resolve(first.id,first.version,[],['a','b','edge'],'No').status).toBe('resolved');expect(l.listWorkspaces()).toHaveLength(0)
  const second=submit('accept');const approved=svc.resolve(second.id,second.version,['a','b','edge'],[],'',true)
  const id=approved.workspaceId!;expect(l.readWorkspace(id).connections).toHaveLength(1)
  l.undo(id);expect(l.readWorkspace(id).placements).toHaveLength(0);expect(l.readWorkspace(id).connections).toHaveLength(0)
  l.redo(id);expect(l.readWorkspace(id).placements).toHaveLength(2)
 }finally{l.close()}
})
test('stale edit requires acknowledgement of the exact currently reviewed revision',()=>{
 const l=openLibrary(':memory:');try{
  const w=l.createWorkspace('Canvas','A'),p=l.add(w.id,{x:0,y:0,width:120},textDocument('original')),svc=new AgentService(l),g=svc.grant('Writer',[w.id],'Edit')
  const r=svc.dispatch(g.token,{type:'submit',requestId:'stale',title:'Edit',workspaceId:w.id,changes:[{id:'edit',operation:'edit',placementId:p.id,baseRevisionId:p.revisionId,content:textDocument('proposed'),dependencies:[]}]}) as any
  l.edit(p.id,textDocument('current'),false,p.revisionId)
  const current=l.placement(p.id).revisionId
  expect(()=>svc.resolve(r.id,r.version,['edit'],[],'',false,{}, {edit:p.revisionId})).toThrow(/stale/i)
  expect(()=>svc.resolve(r.id,r.version,['edit'],[],'')).toThrow(/stale/i)
  svc.resolve(r.id,r.version,['edit'],[],'Combined',false,{edit:textDocument('combined')},{edit:current})
  expect(l.placement(p.id).content).toEqual(textDocument('combined'))
  l.undo(w.id);expect(l.placement(p.id).content).toEqual(textDocument('current'))
 }finally{l.close()}
})
