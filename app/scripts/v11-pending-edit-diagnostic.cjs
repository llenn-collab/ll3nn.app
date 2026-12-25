// Synthetic fixture only; injected SQLite error is confined to the fixture.
const {spawn,execFileSync}=require('node:child_process'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {connect,delay}=require('./cdp.cjs')
const root=process.env.LL3NN_TEST_ROOT
assert(root&&fs.readFileSync(path.join(root,'.ll3nn-test-root'),'utf8').trim()==='ll3nn-disposable-v1')
assert.equal(process.env.LL3NN_TEST_LIBRARY,path.join(root,'library.sqlite'))
assert(!fs.existsSync(process.env.LL3NN_TEST_LIBRARY))
const bundle=process.argv[2]
assert(bundle)
const ids=JSON.parse(execFileSync(process.execPath,['--import','tsx','-e',`
 const {openLibrary}=require('./src/core/library.ts'),{textDocument}=require('./src/core/types.ts')
 const l=openLibrary(process.env.LL3NN_TEST_LIBRARY),w=l.createWorkspace('Canvas','Pending edit fixture')
 const p=l.add(w.id,{x:40,y:100,width:220},textDocument('Original')),q=l.add(w.id,{x:330,y:200,width:180},textDocument('Other'))
 l.setSetting('activeWorkspace',w.id);l.setSetting('uiSettings',{detailsOpen:true})
 l.db.exec("CREATE TRIGGER fixture_edit_failure BEFORE INSERT ON revisions WHEN NEW.content LIKE '%Unsaved sentinel%' BEGIN SELECT RAISE(ABORT,'fixture write blocked'); END")
 console.log(JSON.stringify({w:w.id,p:p.id,q:q.id}));l.close()
`],{encoding:'utf8'}).trim())
const log=path.join(root,'electron.log'),fd=fs.openSync(log,'w')
delete process.env.ELECTRON_RUN_AS_NODE
const app=spawn(path.join(bundle,'Contents/MacOS/ll3nn'),['--remote-debugging-port=0'],{stdio:['ignore',fd,fd]})
async function run(){
 const c=await connect(log)
 try{
  await c.wait('!!document.querySelector(".canvas-viewport")')
  const q=id=>'[data-box-id="'+id+'"]',stored=()=>c.evaluate(`window.ll3nn.execute({type:'read',id:${JSON.stringify(ids.w)}}).placements.map(p=>[p.id,p.x,p.y,p.width,p.content])`)
  const before=await stored()
  await c.doubleClick(q(ids.p));await c.wait('document.activeElement.matches(".text-editor")')
  await c.type(' Unsaved sentinel');await c.wait('!!document.querySelector(".save-error")')
  await c.key('Escape','Escape')
  const action='[...document.querySelectorAll("button")].find(e=>e.textContent.trim()==="Material actions")'
  if(!await c.evaluate('!!document.querySelector("[data-thread-details-card]")'))await c.evaluate('document.querySelector("[aria-label=\\\"Show details\\\"]").click()')
  await c.wait('!!('+action+')')
  await c.evaluate(action+'.click()');await delay(150)
  const result={actionsOpened:await c.evaluate('!!document.querySelector("[aria-label=\\\"Material actions\\\"]")'),saveError:await c.evaluate('document.querySelector(".save-error")?.innerText'),unchanged:JSON.stringify(before)===JSON.stringify(await stored())}
  console.log(JSON.stringify(result));fs.writeFileSync(path.join(root,'pending.json'),JSON.stringify(result,null,2))
  assert(!result.actionsOpened);assert(result.unchanged);assert(result.saveError.includes('fixture write blocked'));if(process.argv.includes('--assert'))assert(result.saveError.includes('Save or retry unsaved edits before arranging'))
  assert.deepEqual(c.errors,[])
 }finally{c.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1}).finally(async()=>{if(app.exitCode===null&&app.signalCode===null){const exited=require('node:events').once(app,'exit');app.kill();const timer=setTimeout(()=>{if(app.exitCode===null&&app.signalCode===null)app.kill('SIGKILL')},1000);await exited;clearTimeout(timer)}})
