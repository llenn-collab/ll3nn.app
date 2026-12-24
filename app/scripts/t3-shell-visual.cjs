const {spawn,execFileSync}=require('node:child_process')
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {connect,delay}=require('./cdp.cjs')
const root=process.env.LL3NN_TEST_ROOT
assert(root&&fs.readFileSync(path.join(root,'.ll3nn-test-root'),'utf8').trim()==='ll3nn-disposable-v1')
assert.equal(process.env.LL3NN_TEST_LIBRARY,path.join(root,'library.sqlite'))
assert(!fs.existsSync(process.env.LL3NN_TEST_LIBRARY))
execFileSync(process.execPath,['--import','tsx','-e',`const l=require('./src/core/library.ts').openLibrary(process.env.LL3NN_TEST_LIBRARY);l.createWorkspace('Canvas','Sketchbook');l.createWorkspace('Universe','Research');l.close()`])
const dest=path.resolve('out/t3-v054-evidence');fs.mkdirSync(dest,{recursive:true})
const log=path.join(root,'electron.log'),fd=fs.openSync(log,'w'),bundle=process.argv[2]||'out/ll3nn-darwin-arm64/ll3nn v'+require('../package.json').version+'.app'
const app=spawn(path.join(bundle,'Contents/MacOS/ll3nn'),['--remote-debugging-port=0'],{stdio:['ignore',fd,fd]})
async function run(){const c=await connect(log);try{
 const click=async s=>{await c.evaluate(`document.querySelector(${JSON.stringify(s)}).click()`);await delay(180)}
 const count=async s=>c.evaluate(`document.querySelectorAll(${JSON.stringify(s)}).length`)
 const assertTools=async expected=>{for(const s of ['[data-slot=canvas-tools]','[aria-label="Fit all"]','[aria-label="Zoom in"]','[aria-label="Zoom out"]','[aria-label="Reset zoom"]'])assert.equal(await count(s),expected,s);assert.equal(await count('.canvas-controls'),0)}
 await c.wait('!!document.querySelector(".canvas-viewport")')
 await c.call('Emulation.setDeviceMetricsOverride',{width:1280,height:800,deviceScaleFactor:1,mobile:false})
 await assertTools(0)
 await c.key('b','KeyB',4);await c.wait('!document.querySelector("[data-slot=sidebar]")')
 await c.key('b','KeyB',4);await c.wait('!!document.querySelector("[data-slot=sidebar]")')
 for(const theme of ['dark','light']){
  await click('button[aria-label="Settings"]')
  await click(theme==="dark"?'[aria-label="Use dark mode"]':'[aria-label="Use light mode"]')
  await c.wait(`document.documentElement.dataset.theme===${JSON.stringify(theme)}`)
  await click('button[aria-label="Close settings"]')
  await c.click('[aria-label="Search threads"]');await c.type('Research')
  await c.wait('document.querySelectorAll("[role=option]").length===1')
  await c.key('Enter','Enter');await c.wait('document.querySelector(".breadcrumb").textContent.includes("Research")')
  assert.equal(await count('[aria-label="Recent searches"]'),1)
  await click('button[title="Sketchbook"]')
  await click('button[aria-label="Show details"]');await c.wait('!!document.querySelector("[data-thread-details-card] [data-slot=canvas-tools]")')
  await assertTools(1)
  await c.screenshot(path.join(dest,'sidebar-details-'+theme+'.png'))
  const m=await c.evaluate(`(()=>{let get=s=>{const e=document.querySelector(s),r=e.getBoundingClientRect(),css=getComputedStyle(e);return {x:r.x,y:r.y,width:r.width,height:r.height,radius:css.borderRadius,background:css.backgroundColor,font:css.fontSize,justify:css.justifyContent}};return {sidebar:get('[data-slot=sidebar]'),card:get('[data-thread-details-card]'),control:get('[data-slot=canvas-tools] [data-slot=thread-details-control]')}})()`)
  assert.equal(m.card.radius,'16px');assert.equal(m.control.height,32);assert.equal(m.control.justify,'flex-start');fs.writeFileSync(path.join(dest,'shell-'+theme+'.json'),JSON.stringify(m,null,2))
  await click('[aria-label="Zoom out"]');await c.wait('document.querySelector("[data-slot=canvas-tools]").textContent.includes("83%")')
  await click('[title="Reset zoom"]');await c.wait('document.querySelector("[data-slot=canvas-tools]").textContent.includes("100%")')
  await click('[aria-label="Close details"]');await assertTools(0)
  await c.screenshot(path.join(dest,'closed-'+theme+'.png'))
  for(let i=0;i<3;i++){await click('[aria-label="Show details"]');await assertTools(1);await click('[aria-label="Hide details"]');await assertTools(0)}
  await c.evaluate('document.querySelector(".canvas-viewport").focus()');await c.key('-','Minus');await click('[aria-label="Show details"]');await c.wait('document.querySelector(".zoom-value").textContent==="83%"');await click('[aria-label="Reset zoom"]');await assertTools(1)
  await click('[title="Create section"]');await c.wait('!!document.querySelector(".canvas-section")')
  await click('[aria-label="Actions for section Section"]');await c.wait('!!document.querySelector("[data-slot=dialog-popup]")')
  await c.screenshot(path.join(dest,'section-dialog-'+theme+'.png'))
  await c.key('Escape','Escape');await c.wait('!document.querySelector("[data-slot=dialog-popup]")')
  await click('[aria-label="Close details"]');await assertTools(0)
  await c.key('k','KeyK',4);await c.wait('!!document.querySelector("[data-slot=command-dialog-popup]")');await c.key('Escape','Escape');await c.wait('!document.querySelector("[data-slot=command-dialog-popup]")')
 }
 for(const [width,height] of [[900,650],[560,420]]){
  await c.call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});await delay(180)
  await click('[aria-label="Show details"]');await assertTools(1)
  const r=await c.evaluate(`(()=>{const b=document.querySelector('[data-thread-details-card]').getBoundingClientRect();return {left:b.left,top:b.top,right:b.right,bottom:b.bottom}})()`)
  assert(r.left>=0&&r.top>=0&&r.right<=width+1&&r.bottom<=height+1,JSON.stringify(r))
  await c.screenshot(path.join(dest,`details-${width}x${height}.png`))
  await click('[aria-label="Close details"]');await assertTools(0)
 }
 assert.deepEqual(c.errors,[]);console.log('Native v0.5.4 details uniqueness, closed canvas, keyboard zoom, search, section dialog and viewport checks passed')
}finally{c.close()}}
run().catch(e=>{console.error(e);process.exitCode=1}).finally(async()=>{if(app.exitCode===null&&app.signalCode===null){const exited=require('node:events').once(app,'exit');app.kill();await exited}})
