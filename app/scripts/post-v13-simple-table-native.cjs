// Disposable synthetic native verification for simple-table cell interaction and sizing.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {spawn,execFileSync}=require('node:child_process'),{once}=require('node:events')
const {connect,delay}=require('./cdp.cjs')
const root=process.env.LL3NN_TEST_ROOT,library=process.env.LL3NN_TEST_LIBRARY
assert(root&&fs.readFileSync(path.join(root,'.ll3nn-test-root'),'utf8').trim()==='ll3nn-disposable-v1')
assert.equal(library,path.join(root,'library.sqlite'));assert(!fs.existsSync(library))
const bundle=fs.realpathSync(process.argv[2]);assert(bundle.startsWith(fs.realpathSync('out')+path.sep)&&bundle.endsWith('.app'))
const out=fs.mkdtempSync('/private/tmp/ll3nn-simple-table-');fs.chmodSync(out,0o700)
const ids=JSON.parse(execFileSync(process.execPath,['--import','tsx','-e',`
 const {openLibrary}=require('./src/core/library.ts'),{execute}=require('./src/core/commands.ts'),{initialStructured,readStructured,structuredDocument}=require('./src/core/structured.ts')
 const l=openLibrary(process.env.LL3NN_TEST_LIBRARY),w=l.createWorkspace('Canvas','Simple table fixture')
 const t=readStructured(initialStructured('table',[2,3]));t.rows[0]=['first','middle',''];t.rows[1]=['last','','']
 const p=l.add(w.id,{x:50,y:60,width:600},structuredDocument(t))
 execute(l,{type:'activeWorkspace',id:w.id});l.setSetting('theme','dark');l.setSetting('uiSettings',{canvasPanel:'neither',appZoom:100});l.close()
 console.log(JSON.stringify({w:w.id,p:p.id}))
`],{encoding:'utf8'}).trim())
const log=path.join(root,'electron.log'),fd=fs.openSync(log,'w')
delete process.env.ELECTRON_RUN_AS_NODE
const app=spawn(path.join(bundle,'Contents/MacOS/ll3nn'),['--remote-debugging-port=0','--use-mock-keychain'],{stdio:['ignore',fd,fd]})
async function run(){
 const c=await connect(log),box='[data-box-id="'+ids.p+'"]'
 const rows=()=>c.evaluate(`window.ll3nn.execute({type:'read',id:${JSON.stringify(ids.w)}}).placements.find(p=>p.id===${JSON.stringify(ids.p)}).content.content[0].attrs.rows`)
 const selected=()=>c.evaluate('document.activeElement?.dataset.cell')
 const cell=(r,col)=>box+' [data-cell="'+r+'-'+col+'"]'
 try{
  await c.wait('!!document.querySelector('+JSON.stringify(box+' .simple-table-scroll')+')')
  await c.call('Page.bringToFront')
  await c.click(box+' [data-simple-cell="0-1"]')
  await c.wait('document.activeElement?.dataset.cell==="0-1"')
  assert.equal(await selected(),'0-1')
  assert.equal(await c.evaluate('document.querySelectorAll(".simple-table-scroll thead,.structured-table .structured-toolbar,.simple-table-scroll .line-handle").length'),0)
  await c.key('ArrowRight','ArrowRight');assert.equal(await selected(),'0-2')
  await c.type('typed');await c.wait('document.activeElement?.dataset.editing==="true"')
  assert.deepEqual((await rows())[0],['first','middle','typed'])
  await c.key('Escape','Escape');assert.equal(await c.evaluate('document.activeElement.dataset.editing'),undefined)
  await c.key('ArrowLeft','ArrowLeft');assert.equal(await selected(),'0-1')
  await c.key('Enter','Enter');await c.wait('document.activeElement?.dataset.cell==="1-1"')
  assert.deepEqual(await rows(),[['first','middle','typed'],['','',''],['last','','']])
  await c.key('Enter','Enter',8);await delay(200)
  assert.equal((await rows())[1][1],'\n')
  await c.type('multiline content '.repeat(22));await delay(250)
  const size=await c.evaluate(`(()=>{const el=document.querySelector(${JSON.stringify(cell(1,1))}),table=el.closest('table'),rect=el.getBoundingClientRect(),cells=[...table.rows[1].cells];return {height:rect.height,otherHeight:table.rows[0].getBoundingClientRect().height,width:rect.width,scrollWidth:el.scrollWidth,clientWidth:el.clientWidth,scrollHeight:el.scrollHeight,clientHeight:el.clientHeight,colWidth:cells[1].getBoundingClientRect().width,wrap:getComputedStyle(el).whiteSpace}})()`)
  assert(size.height>size.otherHeight+10,JSON.stringify(size));assert(size.colWidth>100&&size.colWidth<=361,JSON.stringify(size))
  assert(size.scrollWidth<=size.clientWidth+1,JSON.stringify(size));assert(size.scrollHeight<=size.clientHeight+1,JSON.stringify(size))
  await c.screenshot(path.join(out,'cells-dark.png'))
  await c.key('Escape','Escape');await c.key('Escape','Escape');await delay(150)
  assert.equal(await c.evaluate('document.querySelectorAll(".simple-table-scroll textarea").length'),0)
  await c.click(box+' [data-simple-cell="2-0"]');await c.wait('document.activeElement?.dataset.cell==="2-0"')
  assert.equal(await c.evaluate('document.activeElement.value'),'last')
  await c.screenshot(path.join(out,'selected-dark.png'))
  assert.equal(c.errors.length,0,JSON.stringify(c.errors))
  fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({ids,rows:await rows(),size,checks:['click exact cell','arrow navigation','native typing','escape','insert row below','shift enter newline','auto widths and wrapping','reopen selected cell']},null,2))
  console.log('SIMPLE_TABLE_NATIVE_VERIFIED '+out+' '+JSON.stringify(size))
 }finally{c.close()}
}
run().catch(e=>{console.error(e);console.error(fs.readFileSync(log,'utf8').split('\n').slice(-12).join('\n'));process.exitCode=1}).finally(async()=>{if(app.exitCode===null&&app.signalCode===null){const exited=once(app,'exit');app.kill();await exited}fs.closeSync(fd)})
