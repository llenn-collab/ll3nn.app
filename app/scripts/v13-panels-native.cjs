const {spawn,execFileSync}=require('node:child_process'),{once}=require('node:events')
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {connect,delay}=require('./cdp.cjs')
const root=process.env.LL3NN_TEST_ROOT
assert(root&&fs.readFileSync(path.join(root,'.ll3nn-test-root'),'utf8').trim()==='ll3nn-disposable-v1')
assert.equal(process.env.LL3NN_TEST_LIBRARY,path.join(root,'library.sqlite'))
assert(!fs.existsSync(process.env.LL3NN_TEST_LIBRARY))
const bundle=process.argv[2],theme=process.argv[3]||'dark'
assert(bundle)
execFileSync(process.execPath,['--import','tsx','-e',`
 const {openLibrary}=require('./src/core/library.ts')
 const l=openLibrary(process.env.LL3NN_TEST_LIBRARY),a=l.createWorkspace('Canvas','Panel fixture')
 l.createWorkspace('Universe','Other fixture')
 l.setSetting('activeWorkspace',a.id);l.setSetting('theme',${JSON.stringify(theme)})
 l.setSetting('uiSettings',{collapsed:false,detailsOpen:false});l.close()
`])
delete process.env.ELECTRON_RUN_AS_NODE
async function run(operations){
 const log=path.join(root,'panel-electron.log'),fd=fs.openSync(log,'w')
 const app=spawn(path.join(bundle,'Contents/MacOS/ll3nn'),['--remote-debugging-port=0'],{stdio:['ignore',fd,fd]})
 fs.closeSync(fd)
 let c
 try{
  c=await connect(log)
  await c.wait('!!document.querySelector(".canvas-viewport")')
  const panel=async()=>c.evaluate("(()=>{const s=!!document.querySelector('[data-slot=sidebar]'),d=!!document.querySelector('[data-thread-details-panel]');return s&&d?'both':s?'sidebar':d?'details':'neither'})()")
  const check=async expected=>{await c.wait(`(()=>{const s=!!document.querySelector('[data-slot=sidebar]'),d=!!document.querySelector('[data-thread-details-panel]');return (s&&d?'both':s?'sidebar':d?'details':'neither')===${JSON.stringify(expected)}})()`);assert.equal(await panel(),expected);assert.equal(await c.evaluate("ll3nn.execute({type:'uiSettings'}).canvasPanel"),expected)}
  await operations(c,check)
  assert.deepEqual(c.errors,[])
 }finally{
  c?.close()
  if(app.exitCode===null&&app.signalCode===null){const exited=once(app,'exit');app.kill();await exited}
 }
}
async function main(){
 await run(async(c,check)=>{
  const sidebar=()=>c.key('b','KeyB',4),details=()=>c.key('B','KeyB',12)
  await check('sidebar');await sidebar();await check('details')
  await details();await check('sidebar')
  await c.click('[aria-label="Collapse sidebar"]');await check('neither')
  await details();await check('details')
  await c.click('[aria-label="Hide details"]');await check('neither')
  await c.click('[aria-label="Expand sidebar"]');await check('sidebar')
  await c.click('[aria-label="Show details"]');await check('details')
  await c.click('[aria-label="Hide details"]');await check('neither')
  await c.click('[aria-label="Requests"]')
  await c.wait('!!document.querySelector(".requests-view")')
  assert.equal(await c.evaluate('ll3nn.execute({type:"uiSettings"}).canvasPanel'),'neither')
  assert.equal(await c.evaluate('document.querySelector("[aria-label=\\"Collapse sidebar\\"]").disabled'),true)
  await sidebar()
  assert.equal(await c.evaluate('ll3nn.execute({type:"uiSettings"}).canvasPanel'),'neither')
  await c.click(await c.evaluate('(()=>{const e=[...document.querySelectorAll("button")].find(e=>e.textContent.trim()==="Return to canvas");const r=e.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()'))
  await check('neither')
  await sidebar();await check('sidebar')
  const other=await c.evaluate('(()=>{const e=[...document.querySelectorAll("button")].find(e=>e.textContent.includes("Other fixture"));const r=e.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()')
  await c.click(other);await c.wait('document.querySelector(".breadcrumb-workspace")?.textContent==="Other fixture"')
  await check('sidebar')
  await c.click('[aria-label="Collapse sidebar"]');await check('neither')
 })
 await run(async(c,check)=>{
  await check('neither')
  await c.key('B','KeyB',12);await check('details')
  await c.key('B','KeyB',12);await check('sidebar')
 })
 console.log(JSON.stringify({theme,checks:'panel transitions, Requests fallback, workspace switch, process restart passed'}))
}
main().catch(e=>{console.error(e);process.exitCode=1})
