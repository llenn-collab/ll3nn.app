// Native renderer evidence. Run only through with-test-library.cjs.
const {spawn,execFileSync}=require('node:child_process')
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {connect,delay}=require('./cdp.cjs')
const root=process.env.LL3NN_TEST_ROOT
assert(root && fs.readFileSync(path.join(root,'.ll3nn-test-root'),'utf8').trim()==='ll3nn-disposable-v1')
assert.equal(process.env.LL3NN_TEST_LIBRARY,path.join(root,'library.sqlite'))
assert(!fs.existsSync(process.env.LL3NN_TEST_LIBRARY))
execFileSync(process.execPath,['--import','tsx','-e',`const l=require('./src/core/library.ts').openLibrary(process.env.LL3NN_TEST_LIBRARY); l.createWorkspace('Canvas','Sketchbook');l.createWorkspace('Universe','Research');l.close()`])
const dest=path.resolve('out/v054-hardening/native');fs.mkdirSync(dest,{recursive:true})
const log=path.join(root,'electron.log'),fd=fs.openSync(log,'w'),bundle=process.argv[2]||'out/ll3nn-darwin-arm64/ll3nn v'+require('../package.json').version+'.app'
const app=spawn(path.join(bundle,'Contents/MacOS/ll3nn'),['--remote-debugging-port=0'],{stdio:['ignore',fd,fd]})
async function run(){const c=await connect(log);try{
 const click=async s=>{await c.evaluate(`document.querySelector(${JSON.stringify(s)}).click()`);await delay(120)}
 const metrics=async()=>c.evaluate(`(()=>{const info=s=>{const e=document.querySelector(s);if(!e)return null;const r=e.getBoundingClientRect(),a=getComputedStyle(e);return {x:r.x,y:r.y,width:r.width,height:r.height,font:a.fontSize,radius:a.borderRadius,background:a.backgroundColor,foreground:a.color,justify:a.justifyContent,slot:e.getAttribute('data-slot')}};return {viewport:[innerWidth,innerHeight],sidebar:info('[data-slot=sidebar]'),row:info('[data-slot=thread-card]'),search:info('[aria-label="Search threads"]'),toolbar:info('.canvas-controls'),galleryButton:info('[data-design-gallery] [data-slot=button]'),switch:info('[data-design-gallery] [data-slot=switch]'),input:info('[data-design-gallery] [data-slot=input-control]'),settings:info('[data-settings-shell]'),palette:info('[data-slot=command-dialog-popup]'),paletteFooter:info('[data-slot=command-footer]')}})()`)
 await c.wait('!!document.querySelector(".canvas-viewport")')
 await c.call('Emulation.setDeviceMetricsOverride',{width:1280,height:800,deviceScaleFactor:1,mobile:false});await delay(150)
 for(const theme of ['dark','light']){
  await click('button[aria-label="Settings"]');await c.wait('!!document.querySelector("[data-settings-shell]")')
  await click(theme==="dark"?'[aria-label="Use dark mode"]':'[aria-label="Use light mode"]')
  await c.wait(`document.documentElement.dataset.theme===${JSON.stringify(theme)}`)
  await c.screenshot(path.join(dest,`settings-${theme}.png`))
  assert.equal(await c.evaluate('!!document.querySelector("[data-design-gallery]")'),false)
  await click('[aria-label="App zoom"]');await c.wait('!!document.querySelector("[data-slot=select-popup]")')
  await c.screenshot(path.join(dest,`zoom-options-${theme}.png`));await c.key('Escape','Escape')
  await click('[aria-label="Keyboard shortcuts"]');await c.wait(`!!document.querySelector('[aria-label="Edit Duplicate selected shortcut"]')`)
  await click('[aria-label="Edit Duplicate selected shortcut"]');await c.wait('!!document.querySelector("[data-keybinding-capture]")')
  await c.screenshot(path.join(dest,`shortcut-inline-${theme}.png`));await c.key('Escape','Escape');await c.wait('!document.querySelector("[data-keybinding-capture]")')
  await c.evaluate("document.querySelector('[aria-label=\"Search settings\"]').focus()");await c.type('Grid intensity');await c.wait(`!!document.querySelector('[aria-label="Grid intensity"]')`)
  await c.screenshot(path.join(dest,`search-${theme}.png`))
  await click('[aria-label="Clear search"]')
  for(const name of ['Agents and permissions','GitHub synchronisation','Storage and recovery']){
   await click('[aria-label="'+name+'"]');await delay(180);await c.screenshot(path.join(dest,name.replaceAll(' ','-')+'-'+theme+'.png'))
  }
  await click('button[aria-label="Close settings"]');await c.wait('!document.querySelector("[data-settings-shell]")');await c.screenshot(path.join(dest,`canvas-${theme}.png`))
  await c.key('k','KeyK',4);await c.wait('!!document.querySelector("[data-slot=command-dialog-popup]")');await c.screenshot(path.join(dest,`palette-${theme}.png`));fs.writeFileSync(path.join(dest,`palette-${theme}.json`),JSON.stringify(await metrics(),null,2));await c.key('Escape','Escape');await c.wait('!document.querySelector("[data-slot=command-dialog-popup]")')
  // Use the real keyboard search, not a synthetic result click.
  await c.key('k','KeyK',4);await c.wait('document.activeElement.matches("input[data-slot=autocomplete-input]")');await c.type('Research');await c.wait('Array.from(document.querySelectorAll("[data-slot=command-item]")).some(e=>e.textContent.includes("Research"))');for(let i=0;i<8;i++){if(await c.evaluate('document.getElementById(document.activeElement.getAttribute("aria-activedescendant"))?.querySelector("span.truncate")?.textContent==="Research"'))break;await c.key('ArrowDown','ArrowDown')}await c.wait('document.getElementById(document.activeElement.getAttribute("aria-activedescendant"))?.querySelector("span.truncate")?.textContent==="Research"');await c.key('Enter','Enter');await c.wait('!document.querySelector("[data-slot=command-dialog-popup]")');await c.wait('document.querySelector(".breadcrumb").textContent.includes("Research")')
  await click('button[title="Sketchbook"]');await c.wait('document.querySelector(".breadcrumb").textContent.includes("Sketchbook")')
 }
 for(const [width,height] of [[900,650],[560,420]]){
  await c.call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});await delay(200)
  await click('[aria-label="Settings"]');await c.wait('!!document.querySelector("[data-settings-shell]")');await c.screenshot(path.join(dest,`settings-${width}x${height}.png`));await click('[aria-label="Close settings"]');
  await c.key('k','KeyK',4);await c.wait('!!document.querySelector("[data-slot=command-dialog-popup]")');const m=await metrics();assert(m.palette.x>=0&&m.palette.x+m.palette.width<=width+1);assert(m.palette.y>=0&&m.paletteFooter.y+m.paletteFooter.height<=height+1);await c.screenshot(path.join(dest,`palette-${width}x${height}.png`));await c.key('Escape','Escape');await c.wait('!document.querySelector("[data-slot=command-dialog-popup]")')
 }
 assert.deepEqual(c.errors,[]);console.log('Native settings interaction and geometry passed; evidence: '+dest)
 }finally{c.close()}}
run().catch(e=>{console.error(e);process.exitCode=1}).finally(async()=>{if(app.exitCode===null&&app.signalCode===null){const exited=require('node:events').once(app,'exit');app.kill();await exited}})
