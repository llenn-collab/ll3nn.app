// Native Electron fixture: no personal library, clipboard, code execution, or installed application.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {spawn,execFileSync}=require('node:child_process'),{once}=require('node:events')
const {connect,delay}=require('./cdp.cjs')
const root=process.env.LL3NN_TEST_ROOT,library=process.env.LL3NN_TEST_LIBRARY
assert(root&&fs.readFileSync(path.join(root,'.ll3nn-test-root'),'utf8').trim()==='ll3nn-disposable-v1')
assert.equal(library,path.join(root,'library.sqlite'));assert(!fs.existsSync(library))
const bundle=fs.realpathSync(process.argv[2]);assert(bundle.startsWith(fs.realpathSync('out')+path.sep)&&bundle.endsWith('.app'))
const out=fs.mkdtempSync('/private/tmp/ll3nn-code-typography-');fs.chmodSync(out,0o700)
const ids=JSON.parse(execFileSync(process.execPath,['--import','tsx','-e',`
 const {openLibrary}=require('./src/core/library.ts'),{execute}=require('./src/core/commands.ts'),{structuredDocument}=require('./src/core/structured.ts'),{textDocument}=require('./src/core/types.ts')
 const l=openLibrary(process.env.LL3NN_TEST_LIBRARY),w=l.createWorkspace('Canvas','Code and typography fixture')
 execute(l,{type:'activeWorkspace',id:w.id})
 const code=l.add(w.id,{x:90,y:100,width:500},structuredDocument({kind:'code',source:'{"idea": "test", "count": 2}',language:'json',wrap:true,numbers:false,collapsed:false}))
 const prose=l.add(w.id,{x:90,y:300,width:500},textDocument('Synthetic quote'))
 l.setTextRole([prose.id],{role:'quotation'})
 l.setSetting('theme','dark');l.setSetting('uiSettings',{canvasPanel:'neither',appZoom:100});l.close()
 console.log(JSON.stringify({w:w.id,code:code.id}))
`],{encoding:'utf8'}).trim())
const log=path.join(root,'electron.log'),fd=fs.openSync(log,'w')
delete process.env.ELECTRON_RUN_AS_NODE
const app=spawn(path.join(bundle,'Contents/MacOS/ll3nn'),['--remote-debugging-port=0','--use-mock-keychain'],{stdio:['ignore',fd,fd]})
async function run(){
 const c=await connect(log),report={}
 try{
  await c.wait('!!document.querySelector(".canvas-viewport")')
  await c.call('Page.bringToFront')
  const box='[data-box-id="'+ids.code+'"]',source='[aria-label="Code source"]'
  const read=()=>c.evaluate(`window.ll3nn.execute({type:'read',id:${JSON.stringify(ids.w)}}).placements.find(p=>p.id===${JSON.stringify(ids.code)}).content.content[0].attrs`)
  await c.doubleClick(box+' .code-frame pre')
  await c.wait(`!!document.querySelector('${source}')`)
  const before=await read()
  await c.click('[aria-label="Code language"]');await c.wait('!!document.querySelector("[aria-label=\\"Search languages\\"]")')
  await c.click('[aria-label="Search languages"]');await c.type('bash');await c.click('button[aria-label="Bash"]')
  assert.equal((await read()).source,before.source);assert.equal((await read()).language,'bash')
  await c.click(source);await c.evaluate('document.activeElement.select()');await c.type('echo hello\n# comment')
  assert.equal(await c.evaluate('document.querySelector('+JSON.stringify(source)+').value'),'echo hello\n# comment')
  await c.call('Input.dispatchKeyEvent',{type:'rawKeyDown',key:'ArrowLeft',code:'ArrowLeft',windowsVirtualKeyCode:37,nativeVirtualKeyCode:123});await c.call('Input.dispatchKeyEvent',{type:'keyUp',key:'ArrowLeft',code:'ArrowLeft',windowsVirtualKeyCode:37,nativeVirtualKeyCode:123})
  const pos=await c.evaluate('document.activeElement.selectionStart')
  await c.call('Input.imeSetComposition',{text:'文',selectionStart:1,selectionEnd:1})
  await c.wait('document.querySelector(".code-edit-stack")?.dataset.composing==="true"')
  await c.type('文')
  await c.wait('document.querySelector(".code-edit-stack")?.dataset.composing==="false"')
  const edited=await read()
  assert.equal(edited.source,'echo hello\n# commen文t')
  assert.equal(pos,19)
  assert.equal(await c.evaluate('document.querySelector(".code-highlight-mirror .syntax-comment").textContent'),'# commen文t')
  await c.screenshot(path.join(out,'dark-code.png'))
  report.edit={language:edited.language,source:edited.source,cursor:pos,ime:true}
  for(const theme of ['dark','light']){
   await c.evaluate(`window.ll3nn.execute({type:'theme',value:'${theme}'})`);await c.call('Page.reload');await delay(500)
   await c.wait(`document.documentElement.dataset.theme==='${theme}'&&!!document.querySelector('.code-frame pre')`)
   await c.wait('!!document.querySelector('+JSON.stringify(box+' .code-frame pre')+')');await c.doubleClick(box+' .code-frame pre');await c.wait(`!!document.querySelector('${source}')`)
   const colors=await c.evaluate(`(()=>{const editor=document.querySelector('.code-frame'),keyword=editor.querySelector('.syntax-keyword'),comment=editor.querySelector('.syntax-comment');return {background:getComputedStyle(editor).backgroundColor,keyword:getComputedStyle(keyword).color,comment:getComputedStyle(comment).color}})()`)
   report[theme]=colors
   await c.screenshot(path.join(out,theme+'-code.png'))
  }
  assert.notEqual(report.dark.keyword,report.light.keyword)
  await c.key('Escape','Escape');await c.key(',','Comma',4)
  await c.wait('!!document.querySelector("[aria-label=\\"Settings categories\\"]")')
  await c.evaluate('Array.from(document.querySelectorAll("[aria-label=\\"Settings categories\\"] button")).find(b=>b.textContent.trim()==="Typography").click()')
  await c.wait('!!document.querySelector("[aria-label=\\"Typography preview\\"]")')
  const headings=await c.evaluate('Array.from(document.querySelectorAll("[role=dialog] h2")).map(e=>e.textContent)')
  assert.deepEqual(headings,['Type scale','Text roles','Special','Spatial rhythm'])
  await c.evaluate('document.querySelector("[aria-label=\\"Typography preview\\"]").scrollIntoView({block:"center"})')
  await c.screenshot(path.join(out,'light-preview.png'))
  report.settings=headings
  assert.equal(c.errors.length,0,JSON.stringify(c.errors))
  fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2))
  console.log('CODE_TYPOGRAPHY_NATIVE_VERIFIED '+out+' '+JSON.stringify(report))
 }finally{c.close()}
}
run().catch(e=>{console.error(e);console.error(fs.readFileSync(log,'utf8').split('\n').slice(-12).join('\n'));process.exitCode=1}).finally(async()=>{if(app.exitCode===null&&app.signalCode===null){const exited=once(app,'exit');app.kill();await exited}fs.closeSync(fd)})
