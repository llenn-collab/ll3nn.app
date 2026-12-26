// Packaged native acceptance. Use with-test-library.cjs only.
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
 const l=openLibrary(process.env.LL3NN_TEST_LIBRARY),w=l.createWorkspace(${JSON.stringify(kind)},'Movement fixture')
 const add=(x,y,width,text)=>l.add(w.id,{x,y,width},textDocument(text)).id
 const a=add(100,100,180,'One'),b=add(320,100,180,'Two'),g1=add(100,300,100,'A'),g2=add(240,300,100,'B')
 l.group([g1,g2]);l.connect(a,b,'unchanged')
 const other=l.createWorkspace('Canvas','Other workspace')
 l.setSetting('uiSettings',{...defaultUISettings,canvasPanel:'details',snapMode:'off',gridSnap:false})
 l.setSetting('activeWorkspace',w.id);l.setSetting('cameras',{[w.id]:{x:0,y:0,scale:1}})
 console.log(JSON.stringify({w:w.id,a,b,g1,g2,other:other.id}));l.close()
`],{encoding:'utf8'}).trim())
const log=path.join(root,'electron.log'),fd=fs.openSync(log,'w')
delete process.env.ELECTRON_RUN_AS_NODE
const app=spawn(path.join(bundle,'Contents/MacOS/ll3nn'),['--remote-debugging-port=0'],{stdio:['ignore',fd,fd]})
async function run(){
 const c=await connect(log),q=id=>'[data-box-id="'+id+'"]'
 const read=()=>c.evaluate(`window.ll3nn.execute({type:'read',id:${JSON.stringify(ids.w)}})`)
 const by=(v,id)=>v.placements.find(p=>p.id===id)
 const near=(actual,expected,tolerance=.025)=>assert(Math.abs(actual-expected)<=tolerance,`expected ${expected}, got ${actual}`)
 const world=id=>c.evaluate(`(()=>{const e=document.querySelector(${JSON.stringify(q(id))});return {x:parseFloat(e.style.left),y:parseFloat(e.style.top)}})()`)
 const mode=()=>c.evaluate(`window.ll3nn.execute({type:'uiSettings'}).fibonacciMovementWorkspaces[${JSON.stringify(ids.w)}]===true`)
 async function drag(id,dx,dy,expected,zoom=1){
  const before=await read(),p=await c.point(q(id)),end={x:p.x+dx*zoom,y:p.y+dy*zoom}
  await c.mouse('mouseMoved',p,{buttons:0,button:'none'});await delay(90);await c.mouse('mousePressed',p);await delay(70);await c.mouse('mouseMoved',{x:(p.x+end.x)/2,y:(p.y+end.y)/2});await delay(90);await c.mouse('mouseMoved',end);await delay(180)
  const preview=await world(id);near(preview.x,by(before,id).x+expected.x);near(preview.y,by(before,id).y+expected.y)
  assert.deepEqual(await read(),before)
  await c.mouse('mouseReleased',end);await delay(220)
  const after=await read();near(by(after,id).x,preview.x);near(by(after,id).y,preview.y)
  assert.deepEqual(after.connections,before.connections)
  return {before,after}
 }
 try{
  await c.wait('!!document.querySelector(".canvas-viewport")')
  await c.call('Emulation.setDeviceMetricsOverride',{width:1200,height:800,deviceScaleFactor:1,mobile:false});await delay(350)
  assert.equal(await mode(),false)
  const free=await drag(ids.a,17,10,{x:17,y:10});assert.deepEqual(by(free.after,ids.b),by(free.before,ids.b))
  await c.click('[aria-label="Fibonacci movement"]');assert.equal(await mode(),true)
  const move=await drag(ids.a,17,-10,{x:21,y:-8});assert.deepEqual(by(move.after,ids.b),by(move.before,ids.b))
  const group=await drag(ids.g1,30,17,{x:34,y:21});near(by(group.after,ids.g2).x-by(group.before,ids.g2).x,34);near(by(group.after,ids.g2).y-by(group.before,ids.g2).y,21)
  assert.deepEqual(by(group.after,ids.a),by(group.before,ids.a))
  await c.key('z','KeyZ',4);assert.deepEqual(await read(),group.before)
  await c.key('i','KeyI',12);assert.equal(await mode(),false)
  await c.key('i','KeyI',12);assert.equal(await mode(),true)
  // Cancelled drag does not commit.
  const before=await read(),p=await c.point(q(ids.a)),end={x:p.x+30,y:p.y+17}
  await c.mouse('mousePressed',p);await c.mouse('mouseMoved',end);await delay(150)
  await c.key('Escape','Escape');await c.mouse('mouseReleased',end);assert.deepEqual(await read(),before)
  // Normal numeric resize ignores movement mode and preserves peer geometry.
  const point=await c.point(q(ids.a))
  await c.mouse('mousePressed',point,{button:'right',buttons:2});await c.mouse('mouseReleased',point,{button:'right',buttons:0})
  await c.wait('Array.from(document.querySelectorAll("[role=menuitem]")).some(e=>e.textContent.includes("Resize text box"))')
  await c.evaluate('Array.from(document.querySelectorAll("[role=menuitem]")).find(e=>e.textContent.includes("Resize text box")).click()')
  await c.wait('!!document.querySelector("[aria-label=\\\"Width (world units)\\\"]")')
  await c.click('input[aria-label="Width (world units)"]');await c.call('Input.dispatchKeyEvent',{type:'rawKeyDown',key:'a',code:'KeyA',modifiers:4,commands:['selectAll']});await c.type('317');assert.equal(await c.evaluate("document.querySelector('input[aria-label=\"Width (world units)\"]').value"),'317');await c.click('form button[type=submit]');await delay(250)
  const resized=await read();assert.equal(by(resized,ids.a).width,317);assert.equal(by(resized,ids.a).widthMode,'manual');assert.deepEqual(by(resized,ids.b),by(before,ids.b))
  assert.equal(c.errors.length,0,JSON.stringify(c.errors))
  console.log(JSON.stringify({kind,free:true,fibonacci:true,group:true,previewCommit:true,shortcut:true,undo:true,cancel:true,manualWidth:true}))
 }finally{c.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>{app.kill('SIGTERM');fs.closeSync(fd)})
