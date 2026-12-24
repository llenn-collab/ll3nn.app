const {spawn,execFileSync}=require('node:child_process'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {connect,delay}=require('./cdp.cjs')
const root=process.env.LL3NN_TEST_ROOT
assert(root&&fs.readFileSync(path.join(root,'.ll3nn-test-root'),'utf8').trim()==='ll3nn-disposable-v1')
assert.equal(process.env.LL3NN_TEST_LIBRARY,path.join(root,'library.sqlite'))
assert(!fs.existsSync(process.env.LL3NN_TEST_LIBRARY))
execFileSync(process.execPath,['--import','tsx','-e',`const {openLibrary}=require('./src/core/library.ts'),{textDocument}=require('./src/core/types.ts');const l=openLibrary(process.env.LL3NN_TEST_LIBRARY);const w=l.createWorkspace('Canvas','Sketchbook');l.add(w.id,{x:100,y:100,width:230},textDocument('Reference note'));l.createWorkspace('Universe','Research');l.setSetting('activeWorkspace',w.id);l.close()`])
const dest=path.resolve('out/v054-density'),log=path.join(root,'electron.log'),fd=fs.openSync(log,'w')
const bundle=process.argv[2]||'out/ll3nn-darwin-arm64/ll3nn v0.5.4.app',before=process.argv[3]==='before'
const app=spawn(path.join(bundle,'Contents/MacOS/ll3nn'),['--remote-debugging-port=0'],{stdio:['ignore',fd,fd]})
async function run(){const c=await connect(log);try{
 const click=async s=>{await c.evaluate(`document.querySelector(${JSON.stringify(s)}).click()`);await delay(160)}
 await c.wait('!!document.querySelector(".canvas-viewport")')
 await c.call('Emulation.setDeviceMetricsOverride',{width:1470,height:923,deviceScaleFactor:1,mobile:false})
 await delay(200)
 for(const theme of (before?['dark']:['dark','light'])){
  await click('[aria-label="Settings"]');await click(theme==='dark'?'[aria-label="Use dark mode"]':'[aria-label="Use light mode"]');await c.wait(`document.documentElement.dataset.theme===${JSON.stringify(theme)}`);await click('[aria-label="Close settings"]')
  await c.click({x:900,y:650});await click('[aria-label="Show details"]');await c.wait('!!document.querySelector("[data-thread-details-card]")')
  const m=await c.evaluate(`(()=>{const read=e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return {width:r.width,height:r.height,x:r.x,y:r.y,font:s.fontSize,line:s.lineHeight,zoom:s.zoom,radius:s.borderRadius}};return {root:read(document.documentElement),body:read(document.body),sidebar:read(document.querySelector('[data-slot=sidebar]')),card:read(document.querySelector('[data-thread-details-card]')),rows:[...document.querySelectorAll('[data-slot=thread-details-control],[data-slot=thread-details-row]')].map(e=>({...read(e),label:e.textContent.trim()})),visibleHeadings:[...document.querySelectorAll('[data-thread-details-card] h3')].filter(e=>e.getBoundingClientRect().height>0).length}})()`)
  fs.writeFileSync(path.join(dest,(before?'before-':'after-')+theme+'.json'),JSON.stringify(m,null,2))
  await c.screenshot(path.join(dest,(before?'before-':'after-')+theme+'.png'))
  console.log(theme,JSON.stringify({root:m.root.font,body:m.body.font,sidebar:m.sidebar.width,card:m.card.width,height:m.card.height,headings:m.visibleHeadings}))
  if(!before){assert.equal(m.root.font,'16px');assert.equal(m.body.font,'14px');assert.equal(m.card.width,280);assert.equal(m.sidebar.width,256);assert.equal(m.visibleHeadings,0);assert.equal(m.rows.find(r=>r.label==='Capture').height,32);assert.equal(m.rows.find(r=>r.label==='Capture').font,'13px');assert(m.card.height<420)}
  await click('[aria-label="Hide details"]')
  if(!before){
   const p=await c.point('.text-box')
   await c.call('Input.dispatchMouseEvent',{type:'mousePressed',x:p.x,y:p.y,button:'right',buttons:2,clickCount:1})
   await c.call('Input.dispatchMouseEvent',{type:'mouseReleased',x:p.x,y:p.y,button:'right',buttons:0,clickCount:1})
   await c.wait('!!document.querySelector("[data-slot=context-menu-popup]")')
   const menu=await c.evaluate(`(()=>{const e=document.querySelector('[data-slot=context-menu-item]'),s=getComputedStyle(e),r=e.getBoundingClientRect();return {font:s.fontSize,height:r.height}})()`)
   assert.deepEqual(menu,{font:'14px',height:28});await c.screenshot(path.join(dest,'context-'+theme+'.png'))
   await c.key('Escape','Escape');await c.wait('!document.querySelector("[data-slot=context-menu-popup]")')
  }
 }
 assert.deepEqual(c.errors,[]);console.log('PASS native density checks')
}finally{c.close()}}
run().catch(e=>{console.error(e);process.exitCode=1}).finally(async()=>{if(app.exitCode===null&&app.signalCode===null){const exited=require('node:events').once(app,'exit');app.kill();await exited}})
