// Run via with-test-library.cjs after packaging. Never use an existing library.
const {spawn,execFileSync}=require('node:child_process')
const {openSync,existsSync,readFileSync}=require('node:fs')
const {join}=require('node:path')
const assert=require('node:assert/strict')
const {connect,delay}=require('./cdp.cjs')
const root=process.env.LL3NN_TEST_ROOT
assert(root && readFileSync(join(root,'.ll3nn-test-root'),'utf8').trim()==='ll3nn-disposable-v1')
assert.equal(process.env.LL3NN_TEST_LIBRARY,join(root,'library.sqlite'))
assert(!existsSync(process.env.LL3NN_TEST_LIBRARY))
execFileSync(process.execPath,['--import','tsx','-e',`
 const l=require('./src/core/library.ts').openLibrary(process.env.LL3NN_TEST_LIBRARY)
 l.createWorkspace('Canvas','Sketchbook')
 l.createWorkspace('Universe','Research')
 l.close()
`])
const log=join(root,'electron.log'),fd=openSync(log,'w')
const bundle=process.argv[2]||'out/ll3nn-darwin-arm64/ll3nn v'+require('../package.json').version+'.app'
delete process.env.ELECTRON_RUN_AS_NODE
const app=spawn(join(bundle,'Contents/MacOS/ll3nn'),['--remote-debugging-port=0'],{stdio:['ignore',fd,fd]})
async function run(){
 const c=await connect(log)
 try{
  await c.wait('!!document.querySelector(".canvas-viewport")')
  await c.wait(`!!document.querySelector(".backup-cue")`)
  await c.click('[aria-label="Set up backup"]')
  await c.wait('document.body.innerText.includes("Backup folder")')
  await c.screenshot(join(root,'storage.png'))
  await c.click('[aria-label="Close settings"]')
  await c.wait(`!document.querySelector('[aria-label="Close settings"]')`)
  await c.click('[aria-label="Filter projects"]')
  await c.wait('document.querySelectorAll("[role=menuitemradio]").length>=2')
  await c.evaluate('document.querySelectorAll("[role=menuitemradio]")[1].click()')
  await c.wait(`!!document.querySelector('[aria-label="Clear project filter"]')`)
  if(await c.evaluate('!!document.querySelector("[role=menu]")'))await c.key("Escape","Escape")
  await c.wait('!document.querySelector("[role=menu]")')
  await c.click('[aria-label="Clear project filter"]')
  await c.wait(`!document.querySelector('[aria-label="Clear project filter"]')`)
  await c.click('[aria-label="Search threads"]')
  await c.wait(`document.activeElement.matches('[aria-label="Search threads"]')`)
  await c.type('Research')
  await c.wait('document.querySelector("[role=option][aria-selected=true]")?.innerText.includes("Research")')
  await c.key('Escape','Escape')
  await c.wait('!document.querySelector("[role=listbox]")')
  await c.screenshot(join(root,'workspace.png'))
  const p=await c.point('.canvas-viewport'),blank={x:p.x-200,y:p.y-150}
  const edit=async()=>{await c.wait('document.activeElement.matches(".text-editor")')}
  await c.doubleClick(blank);await edit()
  // Inline formatting moved to the editor context menu in v1.1; the native release regression checks it.
  await c.click(p)
  await c.wait('!document.querySelector(".text-box")')
  await c.doubleClick(blank);await edit();await c.type('First draft')
  await c.key('Enter','Enter');await c.click(p)
  await c.doubleClick('.text-box');await edit();await c.type('!')
  assert.equal(await c.evaluate('document.querySelector(".text-editor p").textContent'),'First draft!')
  await c.click(p)
  const from=await c.point('.text-box'),to={x:from.x+90,y:from.y+50}
  await c.mouse('mousePressed',from);await c.mouse('mouseMoved',to);await c.mouse('mouseReleased',to)
  await delay(120)
  assert(Math.abs((await c.point('.text-box')).x-to.x)<3)
  const other={x:p.x+185,y:p.y-130}
  await c.doubleClick(other);await edit();await c.type('Related note');await c.click(p)
  const target=await c.point('.text-box')
  const handle=await c.point('.text-box:last-of-type .connect-handle')
  const near={x:target.x,y:await c.evaluate('document.querySelector(".text-box").getBoundingClientRect().bottom+10')}
  await c.mouse('mousePressed',handle);await c.mouse('mouseMoved',near)
  await c.wait('!!document.querySelector(".connection-target")')
  await c.mouse('mouseReleased',near)
  await c.wait('!!document.querySelector(".connections g path")')
  await c.click(p)
  await c.call('Input.dispatchKeyEvent',{type:'rawKeyDown',key:'z',code:'KeyZ'})
  await delay(60)
  const end={x:p.x+180,y:p.y}
  await c.mouse('mousePressed',p);await c.mouse('mouseMoved',end);await c.mouse('mouseReleased',end)
  await c.call('Input.dispatchKeyEvent',{type:'keyUp',key:'z',code:'KeyZ'})
  // v1.1 moved zoom into the canvas context menu. Inspect the persisted camera,
  // then reset with its real keyboard binding rather than a retired toolbar selector.
  await c.wait('Object.values(window.ll3nn.execute({type:"cameraState"})).some(c=>Math.abs(c.scale-2)<0.01)')
  await c.evaluate('document.querySelector(".canvas-viewport").focus()')
  await c.key('0','Digit0')
  await c.wait('Object.values(window.ll3nn.execute({type:"cameraState"})).some(c=>Math.abs(c.scale-1)<0.01)')
  await c.evaluate(`(()=>{
   const d=new DataTransfer(),img=document.createElement('canvas')
   img.width=120;img.height=90
   const bytes=Uint8Array.from(atob(img.toDataURL().split(',')[1]),v=>v.charCodeAt(0))
   d.items.add(new File([bytes],'copy.png',{type:'image/png'}))
   d.setData('text/plain','https://example.org/')
   document.querySelector('.canvas-viewport').dispatchEvent(new ClipboardEvent('paste',{clipboardData:d,bubbles:true,cancelable:true}))
  })()`)
  await c.wait('!!document.querySelector(".image-crop img")')
  assert.equal(await c.evaluate('document.body.innerText.includes("Available offline")'),false)
  await c.screenshot(join(root,'canvas.png'))
  assert.deepEqual(c.errors,[])
  console.log('Canvas smoke passed')
 }catch(e){await c.screenshot(join(root,"failure.png"));throw e}finally{c.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1}).finally(async()=>{
 if(app.exitCode===null&&app.signalCode===null){
  const exited=require('node:events').once(app,'exit')
  app.kill();await exited
 }
})
