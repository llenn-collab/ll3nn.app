// Disposable synthetic native verification for simple-table picker, contextual controls and paste.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {spawn,execFileSync}=require('node:child_process'),{once}=require('node:events')
const {connect,delay}=require('./cdp.cjs')
const root=process.env.LL3NN_TEST_ROOT,library=process.env.LL3NN_TEST_LIBRARY
assert(root&&fs.readFileSync(path.join(root,'.ll3nn-test-root'),'utf8').trim()==='ll3nn-disposable-v1')
assert.equal(library,path.join(root,'library.sqlite'));assert(!fs.existsSync(library))
const bundle=fs.realpathSync(process.argv[2]);assert(bundle.startsWith(fs.realpathSync('out')+path.sep)&&bundle.endsWith('.app'))
const out=fs.mkdtempSync('/private/tmp/ll3nn-table-controls-');fs.chmodSync(out,0o700)
const ids=JSON.parse(execFileSync(process.execPath,['--import','tsx','-e',`
 const {openLibrary}=require('./src/core/library.ts'),{execute}=require('./src/core/commands.ts'),{initialStructured,readStructured,structuredDocument}=require('./src/core/structured.ts')
 const l=openLibrary(process.env.LL3NN_TEST_LIBRARY),w=l.createWorkspace('Canvas','Simple table fixture')
 execute(l,{type:'activeWorkspace',id:w.id});l.setSetting('theme','dark');l.setSetting('uiSettings',{canvasPanel:'details',appZoom:100});l.close()
 console.log(JSON.stringify({w:w.id}))

`],{encoding:'utf8'}).trim())
const log=path.join(root,'electron.log'),fd=fs.openSync(log,'w')
delete process.env.ELECTRON_RUN_AS_NODE
const app=spawn(path.join(bundle,'Contents/MacOS/ll3nn'),['--remote-debugging-port=0','--use-mock-keychain'],{stdio:['ignore',fd,fd]})
async function run(){
 const c=await connect(log)
 try{
  await c.wait('!!document.querySelector(".canvas-viewport")')
  await c.call('Page.bringToFront')
  await c.evaluate('Array.from(document.querySelectorAll("[data-slot=canvas-tools] button")).find(b=>b.textContent.trim()==="Table").click()')
  await c.wait(`!!document.querySelector('[aria-label="Add table"]')`)
  const picker=await c.evaluate(`(()=>{const el=document.querySelector('[aria-label="Add table"]'),r=el.getBoundingClientRect(),o=el.parentElement.getBoundingClientRect();return {count:el.querySelectorAll('.table-picker button').length,dx:Math.abs(r.x+r.width/2-o.x-o.width/2),dy:Math.abs(r.y+r.height/2-o.y-o.height/2),overlayTop:o.top}})()`)
  assert.equal(picker.count,64);assert(picker.dx<2&&picker.dy<2,JSON.stringify(picker))
  await c.screenshot(path.join(out,'centered-picker.png'))
  await c.click('[aria-label="2 rows by 3 columns"]')
  await c.wait('document.querySelectorAll(".simple-table-scroll textarea").length===6')
  const get=()=>c.evaluate(`window.ll3nn.execute({type:'read',id:${JSON.stringify(ids.w)}}).placements[0]`)
  const p=await get();assert.deepEqual(p.content.content[0].attrs.rows,[['','',''],['','','']])
  const box='[data-box-id="'+p.id+'"]'
  await c.click(box+' [data-cell="1-2"]')
  // Dispatch an actual Chromium ClipboardEvent with a synthetic payload, never touch the owner's system clipboard.
  await c.evaluate(`(()=>{const dt=new DataTransfer();dt.setData('text/plain','a\\tb\\nc\\td');document.activeElement.dispatchEvent(new ClipboardEvent('paste',{bubbles:true,cancelable:true,clipboardData:dt}))})()`)
  await c.wait('document.querySelectorAll(".simple-table-scroll textarea").length===12')
  assert.deepEqual((await get()).content.content[0].attrs.rows,[['','','',''],['','','a','b'],['','','c','d']])
  await c.click('[aria-label="Table settings"]')
  await c.wait(`!!document.querySelector('[aria-label="Table settings"][role=dialog]')`)
  const settings=await c.evaluate(`(()=>{const el=document.querySelector('[aria-label="Table settings"][role=dialog]');return {labels:Array.from(el.querySelectorAll('label')).map(l=>l.textContent),buttons:Array.from(el.querySelectorAll('button')).map(b=>b.textContent)}})()`)
  assert.deepEqual(settings,{labels:['Rows','Columns'],buttons:['Save','Delete']})
  await c.screenshot(path.join(out,'table-settings.png'))
  await c.click('[aria-label="Table settings"][role=dialog] input[type=number]')
  await c.key('ArrowUp','ArrowUp');await delay(100)
  const draft=await c.evaluate("Array.from(document.querySelectorAll('[aria-label=\"Table settings\"][role=dialog] input')).map(e=>e.value)")
  assert.deepEqual(draft,['4','4'])
  await c.evaluate('Array.from(document.querySelectorAll(\'[aria-label="Table settings"][role=dialog] button\')).find(b=>b.textContent==="Save").click()')
  await delay(150);assert.equal((await get()).content.content[0].attrs.rows.length,4);await c.wait('document.querySelectorAll(".simple-table-scroll td").length===16')
  assert.equal((await get()).content.content[0].attrs.rows.length,4)
  await c.key('z','KeyZ',4);await delay(200)
  assert.equal((await get()).content.content[0].attrs.rows.length,3)
  assert.equal(c.errors.length,0,JSON.stringify(c.errors))
  fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({picker,settings,rows:(await get()).content.content[0].attrs.rows,clipboard:'synthetic payload in native Chromium; system clipboard untouched'},null,2))
  console.log('TABLE_CONTROLS_NATIVE_VERIFIED '+out+' '+JSON.stringify(picker))
 }finally{c.close()}
}
run().catch(e=>{console.error(e);console.error(fs.readFileSync(log,'utf8').split('\n').slice(-12).join('\n'));process.exitCode=1}).finally(async()=>{if(app.exitCode===null&&app.signalCode===null){const exited=once(app,'exit');app.kill();await exited}fs.closeSync(fd)})
