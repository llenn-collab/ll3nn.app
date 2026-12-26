// Native membership and material transfer acceptance; disposable fixtures only.
const {spawn,execFileSync}=require('node:child_process'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {connect,delay}=require('./cdp.cjs')
const root=process.env.LL3NN_TEST_ROOT
assert(root&&fs.readFileSync(path.join(root,'.ll3nn-test-root'),'utf8').trim()==='ll3nn-disposable-v1')
assert.equal(process.env.LL3NN_TEST_LIBRARY,path.join(root,'library.sqlite'))
assert(!fs.existsSync(process.env.LL3NN_TEST_LIBRARY))
const bundle=process.argv[2],kind=process.argv[3]||'Canvas'
assert(bundle&&['Canvas','Universe'].includes(kind))
const ids=JSON.parse(execFileSync(process.execPath,['--import','tsx','-e',`
 const {openLibrary}=require('./src/core/library.ts'),{textDocument}=require('./src/core/types.ts'),{defaultUISettings}=require('./src/core/preferences.ts')
 const l=openLibrary(process.env.LL3NN_TEST_LIBRARY),w=l.createWorkspace(${JSON.stringify(kind)},'Membership fixture')
 const add=(x,y,text)=>l.add(w.id,{x,y,width:100},textDocument(text)).id
 const a=add(100,300,'A'),b=add(240,300,'B'),c=add(480,300,'C'),d=add(600,80,'D'),e=add(100,80,'E')
 const group=l.group([a,b])[0].groupId,s=l.createSection(w.id,'Single member',{x:76,y:36,width:148,height:130},[e]),edge=l.connect(c,d,'group crossing'),sectionEdge=l.connect(s.id,d,'section crossing','section')
 const other=l.createWorkspace('Canvas','Other workspace'),source=l.add(other.id,{x:0,y:0,width:100},textDocument('Other source'))
 l.setSetting('uiSettings',{...defaultUISettings,canvasPanel:'details',snapMode:'off',gridSnap:false})
 l.setSetting('activeWorkspace',w.id);l.setSetting('cameras',{[w.id]:{x:0,y:0,scale:1}})
 console.log(JSON.stringify({w:w.id,a,b,c,d,e,group,s:s.id,edge:edge.id,sectionEdge:sectionEdge.id,other:other.id,source:source.id}));l.close()
`],{encoding:'utf8'}).trim())
const log=path.join(root,'electron.log'),fd=fs.openSync(log,'w')
delete process.env.ELECTRON_RUN_AS_NODE
const app=spawn(path.join(bundle,'Contents/MacOS/ll3nn'),['--remote-debugging-port=0'],{stdio:['ignore',fd,fd]})
async function run(){
 const c=await connect(log),q=id=>'[data-box-id="'+id+'"]'
 const execute=command=>c.evaluate('window.ll3nn.execute('+JSON.stringify(command)+')')
 const read=(id=ids.w)=>execute({type:'read',id})
 const by=(v,id)=>v.placements.find(p=>p.id===id)
 const edge=(v,id)=>v.connections.find(e=>e.id===id)
 const near=(actual,expected,tolerance=.025)=>assert(Math.abs(actual-expected)<=tolerance,`expected ${expected}, got ${actual}`)
 const clickText=async(selector,text)=>{await c.wait(`Array.from(document.querySelectorAll(${JSON.stringify(selector)})).some(e=>e.textContent.trim()===${JSON.stringify(text)})`);await c.evaluate(`Array.from(document.querySelectorAll(${JSON.stringify(selector)})).find(e=>e.textContent.trim()===${JSON.stringify(text)}).click()`);await delay(180)}
 async function drag(id,dx,dy,modifiers=0,cancel=false){
  const before=await read(),p=await c.point(q(id)),end={x:p.x+dx,y:p.y+dy}
  await c.mouse('mouseMoved',p,{buttons:0,button:'none',modifiers});await delay(90)
  await c.mouse('mousePressed',p,{modifiers});await delay(70)
  await c.mouse('mouseMoved',{x:(p.x+end.x)/2,y:(p.y+end.y)/2},{modifiers});await delay(90)
  await c.mouse('mouseMoved',end,{modifiers});await delay(180)
  assert.deepEqual(await read(),before)
  if(cancel)await c.key('Escape','Escape')
  await c.mouse('mouseReleased',end,{modifiers});await delay(240)
  const after=await read()
  if(cancel)assert.deepEqual(after,before)
  else{near(by(after,id).x,by(before,id).x+dx);near(by(after,id).y,by(before,id).y+dy)}
  return after
 }
 try{
  await c.wait('!!document.querySelector(".canvas-viewport")')
  await c.call('Emulation.setDeviceMetricsOverride',{width:1200,height:800,deviceScaleFactor:1,mobile:false});await delay(350)
  const initial=await read()
  // One section handle; contained material has no own handle.
  assert.equal(await c.evaluate('document.querySelectorAll("[aria-label=\\"Connect section Single member\\"]").length'),1)
  assert.equal(await c.evaluate(`document.querySelector(${JSON.stringify(q(ids.e))}).querySelectorAll('[aria-label="Connect element"]').length`),0)
  // Cancelled gesture does not modify either ownership or geometry.
  await drag(ids.c,-280,0,0,true)
  const joined=await drag(ids.c,-280,0)
  assert.equal(by(joined,ids.c).groupId,ids.group);assert.equal(edge(joined,ids.edge).fromId,ids.group)
  assert.equal(edge(joined,ids.edge).fromKind,'group')
  await c.click(q(ids.b))
  assert.equal(await c.evaluate('document.querySelectorAll("[aria-label=\\"Connect this group\\"]").length'),1)
  for(const id of [ids.a,ids.b,ids.c])assert.equal(await c.evaluate(`document.querySelector(${JSON.stringify(q(id))}).querySelectorAll('[aria-label="Connect element"]').length`),0)
  // Cmd drag a direct member out while the remaining members retain ownership.
  const left=await drag(ids.c,280,100,4)
  assert.equal(by(left,ids.c).groupId,null);assert.equal(by(left,ids.a).groupId,ids.group);assert.equal(edge(left,ids.edge).fromId,ids.group)
  await c.key('z','KeyZ',4);assert.deepEqual(await read(),joined)
  // Leaving the last section member transfers the typed edge, no dialog.
  const last=await drag(ids.e,280,0)
  assert(!last.sections.some(s=>s.id===ids.s));assert.equal(by(last,ids.e).sectionId,null)
  assert.equal(edge(last,ids.sectionEdge).fromKind,'placement');assert.equal(edge(last,ids.sectionEdge).fromId,ids.e)
  assert.equal(await c.evaluate('document.querySelectorAll("[role=dialog]").length'),0)
  await c.key('z','KeyZ',4);assert.deepEqual(await read(),joined)
  // Material-only dialog surfaces and actual Pull command.
  await c.key('p','KeyP',12);await c.wait('!!document.querySelector("[aria-label=\\"Pull material\\"]")')
  assert.equal(await c.evaluate('document.body.innerText.includes("Pull entire group")'),false)
  await clickText('.pull-option span','Other source')
  await clickText('button','Confirm Pull')
  const pulled=await read();const copy=pulled.placements.find(p=>p.originId===ids.source)
  assert(copy&&!copy.groupId&&!copy.sectionId);assert.deepEqual(pulled.connections,joined.connections)
  await c.click(q(ids.a));await c.key('u','KeyU',12);await c.wait('!!document.querySelector("[aria-label=\\"Push material\\"]")')
  assert.equal(await c.evaluate('document.body.innerText.includes("Connections to add")||document.body.innerText.includes("Connections to remove")'),false)
  // Send selected group members as independent elements.
  const target=await c.evaluate('Array.from(document.querySelectorAll(".push-dialog label.check-row")).find(e=>e.textContent.includes("Other workspace")).querySelector("input").outerHTML')
  assert(target)
  await c.evaluate('Array.from(document.querySelectorAll(".push-dialog label.check-row")).find(e=>e.textContent.includes("Other workspace")).querySelector("input").click()')
  await clickText('button','Send for review')
  const proposals=await execute({type:'proposals',workspaceId:ids.other,direction:'incoming'})
  assert.equal(proposals.length,1);assert(proposals[0].changes.every(ch=>ch.operation==='upsert'&&!ch.source.groupId&&!ch.source.sectionId))
  const review=await execute({type:'review',id:proposals[0].id})
  await execute({type:'accept',id:proposals[0].id,token:review.token})
  const dest=await read(ids.other)
  assert(dest.placements.every(p=>!p.groupId&&!p.sectionId));assert.deepEqual(dest.connections,[])
  assert.equal(c.errors.length,0,JSON.stringify(c.errors))
  console.log(JSON.stringify({kind,groupEntry:true,directExit:true,lastMember:true,oneHandle:true,undo:true,cancel:true,materialPull:true,materialPush:true}))
 }finally{c.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>{app.kill('SIGTERM');fs.closeSync(fd)})
