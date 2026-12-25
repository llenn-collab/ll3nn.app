const {spawn,execFileSync}=require('node:child_process'),{once}=require('node:events')
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {connect}=require('./cdp.cjs')
const root=process.env.LL3NN_TEST_ROOT
assert(root&&fs.readFileSync(path.join(root,'.ll3nn-test-root'),'utf8').trim()==='ll3nn-disposable-v1')
assert.equal(process.env.LL3NN_TEST_LIBRARY,path.join(root,'library.sqlite'))
assert(!fs.existsSync(process.env.LL3NN_TEST_LIBRARY))
const bundle=process.argv[2];assert(bundle)
execFileSync(process.execPath,['--import','tsx','-e',`
 const {openLibrary}=require('./src/core/library.ts')
 const l=openLibrary(process.env.LL3NN_TEST_LIBRARY);const w=l.createWorkspace('Canvas','Synthetic catalogue')
 l.setSetting('activeWorkspace',w.id);l.setSetting('uiSettings',{developerEnabled:true});l.close()
`])
delete process.env.ELECTRON_RUN_AS_NODE
const log=path.join(root,'catalogue-electron.log'),fd=fs.openSync(log,'w')
const app=spawn(path.join(bundle,'Contents/MacOS/ll3nn'),['--remote-debugging-port=0'],{stdio:['ignore',fd,fd]})
fs.closeSync(fd)
async function main(){
 let c
 try{
  c=await connect(log)
  await c.wait('document.documentElement.dataset.developerEnabled==="true"')
  const before=await c.evaluate('JSON.stringify(ll3nn.execute({type:"list"}))')
  await c.key('D','KeyD',12)
  await c.wait('[...document.querySelectorAll("button")].some(b=>b.textContent==="Inspect T3 source catalogue")')
  const target=await c.evaluate('(()=>{const b=[...document.querySelectorAll("button")].find(b=>b.textContent==="Inspect T3 source catalogue");const r=b.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()')
  await c.click(target)
  await c.wait('!!document.querySelector("[aria-label=\\"Pinned T3 catalogue\\"]")')
  const text=await c.evaluate('document.querySelector("[aria-label=\\"Pinned T3 catalogue\\"]").textContent')
  assert.match(text,/374 fixtures/);assert.match(text,/5c1c0bc5c98a3e5cfb22036c931c4ca5ef316e17/);assert.match(text,/prototype only/)
  assert.equal(await c.evaluate('document.querySelector("[aria-label=\\"Pinned T3 catalogue\\"]").querySelectorAll("a,button").length'),0)
  assert.equal(await c.evaluate('JSON.stringify(ll3nn.execute({type:"list"}))'),before)
  assert.deepEqual(c.errors,[])
  console.log('Verified native Developer Mode source catalogue is present and inert (374 fixtures)')
 }finally{
  c?.close()
  if(app.exitCode===null&&app.signalCode===null){const exited=once(app,'exit');app.kill();await exited}
 }
}
main().catch(e=>{console.error(e);process.exitCode=1})
