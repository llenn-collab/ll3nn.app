// Native structural selection and contextual control acceptance; disposable fixture only.
const {spawn,execFileSync}=require('node:child_process'),{once}=require('node:events'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {connect,delay}=require('./cdp.cjs')
const root=process.env.LL3NN_TEST_ROOT
assert(root&&fs.readFileSync(path.join(root,'.ll3nn-test-root'),'utf8').trim()==='ll3nn-disposable-v1')
assert.equal(process.env.LL3NN_TEST_LIBRARY,path.join(root,'library.sqlite'))
assert(!fs.existsSync(process.env.LL3NN_TEST_LIBRARY))
const bundle=process.argv[2],kind=process.argv[3]||'Canvas'
assert(bundle&&['Canvas','Universe'].includes(kind))
const ids=JSON.parse(execFileSync(process.execPath,['--import','tsx','-e',`
 const {openLibrary}=require('./src/core/library.ts'),{textDocument}=require('./src/core/types.ts'),{defaultUISettings}=require('./src/core/preferences.ts')
 const l=openLibrary(process.env.LL3NN_TEST_LIBRARY),w=l.createWorkspace(${JSON.stringify(kind)},'Contextual controls fixture')
 const add=(x,y,text)=>l.add(w.id,{x,y,width:100},textDocument(text)).id
 const a=add(100,130,'A'),b=add(350,130,'B'),c=add(650,150,'C')
 const s=l.createSection(w.id,'Alpha',{x:70,y:70,width:180,height:160},[a]),t=l.createSection(w.id,'Beta',{x:320,y:70,width:180,height:160},[b])
 const e=l.connect(s.id,c,'old explanation','section')
 l.setSetting('uiSettings',{...defaultUISettings,canvasPanel:'details',snapMode:'off',gridSnap:false})
 l.setSetting('activeWorkspace',w.id);l.setSetting('cameras',{[w.id]:{x:0,y:0,scale:1}})
 console.log(JSON.stringify({w:w.id,s:s.id,t:t.id,e:e.id}));l.close()
`],{encoding:'utf8'}).trim())
delete process.env.ELECTRON_RUN_AS_NODE
const log=path.join(root,'electron.log'),fd=fs.openSync(log,'w')
const app=spawn(path.join(bundle,'Contents/MacOS/ll3nn'),['--remote-debugging-port=0'],{stdio:['ignore',fd,fd]})
fs.closeSync(fd)
async function run(){
 let c
 try{
  c=await connect(log);await c.wait('!!document.querySelector(".canvas-viewport")')
  await c.call('Emulation.setDeviceMetricsOverride',{width:1200,height:800,deviceScaleFactor:1,mobile:false});await delay(350)
  const read=()=>c.evaluate('ll3nn.execute('+JSON.stringify({type:'read',id:ids.w})+')')
  const selector=label=>'[aria-label="'+label+'"]'
  const click=async label=>{await c.wait('!!document.querySelector('+JSON.stringify(selector(label))+')');await c.click(selector(label));await delay(180)}
  const initial=await read()
  await click('Alpha section');await click('Section settings for Alpha')
  await c.wait('!!document.querySelector("[aria-label=\\"Section settings\\"]")')
  await c.key('Escape','Escape');await delay(200)
  await click('Alpha section')
  const p=await c.point(selector('Beta section'))
  await c.mouse('mousePressed',p,{modifiers:8});await c.mouse('mouseReleased',p,{modifiers:8});await delay(200)
  assert.equal(await c.evaluate('document.querySelectorAll(".section-title-handle[aria-pressed=true]").length'),2)
  await c.key('g','KeyG',4);await delay(250)
  const grouped=await read(),parent=grouped.sections.find(s=>s.title==='Section group')
  assert(parent);assert.equal(grouped.sections.find(s=>s.id===ids.s).parentId,parent.id);assert.equal(grouped.sections.find(s=>s.id===ids.t).parentId,parent.id)
  assert.deepEqual(grouped.placements,initial.placements)
  assert.equal(grouped.connections.find(e=>e.id===ids.e).explanation,'')
  assert.equal(await c.evaluate('document.querySelector("[aria-label=\\"Section group section\\"]").getAttribute("aria-pressed")'),'true')
  const fit=async()=>{await c.evaluate('[...document.querySelectorAll("button")].find(b=>/^Fit (selection|canvas)$/.test(b.textContent.trim())).click()');await delay(260)}
  await fit();await fit()
  assert.equal(await c.evaluate('document.querySelector("[aria-label=\\"Section group section\\"]").getAttribute("aria-pressed")'),'true')
  await c.key('g','KeyG',12);await delay(300)
  const ungrouped=await read();assert(!ungrouped.sections.some(s=>s.id===parent.id));assert(ungrouped.sections.every(s=>!s.parentId));assert.deepEqual(ungrouped.placements,initial.placements)
  assert.deepEqual(c.errors,[])
  console.log('PASS '+kind+': section selection, trailing gear popover, keyboard sibling grouping/ungrouping, Fit selection preservation, cleared crossing explanation')
 }finally{c?.close();if(app.exitCode===null&&app.signalCode===null){const exited=once(app,'exit');app.kill();await exited}}
}
run().catch(e=>{console.error(e);process.exitCode=1})
