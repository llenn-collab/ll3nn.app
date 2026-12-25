// Native spacing acceptance. Every run must use with-test-library.cjs.
const {spawn,execFileSync}=require('node:child_process'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {connect,delay}=require('./cdp.cjs')
const root=process.env.LL3NN_TEST_ROOT
assert(root&&fs.readFileSync(path.join(root,'.ll3nn-test-root'),'utf8').trim()==='ll3nn-disposable-v1')
assert.equal(process.env.LL3NN_TEST_LIBRARY,path.join(root,'library.sqlite'))
assert(!fs.existsSync(process.env.LL3NN_TEST_LIBRARY))
const bundle=process.argv[2],kind=process.argv[3]||'Canvas'
assert(bundle&&['Canvas','Universe'].includes(kind))
const ids=JSON.parse(execFileSync(process.execPath,['--import','tsx','-e',`
 const {openLibrary}=require('./src/core/library.ts'),{textDocument}=require('./src/core/types.ts')
 const l=openLibrary(process.env.LL3NN_TEST_LIBRARY),w=l.createWorkspace(${JSON.stringify(kind)},'Spacing fixture')
 const add=(x,y,width,text)=>l.add(w.id,{x,y,width},textDocument(text)).id
 const a=add(50,80,180,'One'),b=add(50,141,180,'Two'),c=add(50,202,180,'Three'),outside=add(50,350,120,'Isolated')
 const g1=add(400,400,100,'A'),g2=add(513,400,100,'B'),n1=add(626,400,100,'C'),n2=add(626,461,100,'D')
 l.group([g1,g2]);l.group([n1,n2]);l.connect(g1,g2)
 l.setSetting('uiSettings',{detailsOpen:false,appZoom:100,fibonacciSpacing:true,optionSpacingBypass:false})
 l.setSetting('activeWorkspace',w.id);l.setSetting('cameras',{[w.id]:{x:0,y:0,scale:1}})
 console.log(JSON.stringify({w:w.id,a,b,c,outside,g1,g2,n1,n2}));l.close()
`],{encoding:'utf8'}).trim())
const log=path.join(root,'electron.log'),fd=fs.openSync(log,'w')
delete process.env.ELECTRON_RUN_AS_NODE
const app=spawn(path.join(bundle,'Contents/MacOS/ll3nn'),['--remote-debugging-port=0'],{stdio:['ignore',fd,fd]})
async function run(){
 const c=await connect(log),q=id=>'[data-box-id="'+id+'"]'
 const read=()=>c.evaluate(`window.ll3nn.execute({type:'read',id:${JSON.stringify(ids.w)}}).placements.map(p=>({id:p.id,x:p.x,y:p.y,width:p.width,scale:p.contentScale}))`)
 const rect=id=>c.evaluate(`(()=>{const r=document.querySelector(${JSON.stringify(q(id))}).getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height}})()`)
 const camera=()=>c.evaluate('new DOMMatrix(getComputedStyle(document.querySelector(".world")).transform).a')
 const near=(actual,expected,tolerance=.75)=>assert(Math.abs(actual-expected)<=tolerance,`expected ${expected}, got ${actual}`)
 const by=(items,id)=>items.find(p=>p.id===id)
 const gap=async(a,b,axis)=>{const r=await rect(a),s=await rect(b),z=await camera();return (axis==='x'?s.x-r.x-r.w:s.y-r.y-r.h)/z}
 const drag=async(from,to,modifiers=0)=>{
  await c.mouse('mouseMoved',from,{buttons:0,modifiers});await delay(100)
  await c.mouse('mousePressed',from,{modifiers});await delay(80)
  await c.mouse('mouseMoved',{x:(from.x+to.x)/2,y:(from.y+to.y)/2},{modifiers});await delay(80)
  await c.mouse('mouseMoved',to,{modifiers});await delay(160)
 }
 const release=(p,modifiers=0)=>c.mouse('mouseReleased',p,{modifiers})
 const alt=async(down)=>c.call('Input.dispatchKeyEvent',{type:down?'rawKeyDown':'keyUp',key:'Alt',code:'AltLeft',modifiers:down?1:0})
 const labels=()=>c.evaluate('[...document.querySelectorAll(".measurement-overlay text")].map(e=>Number(e.textContent))')
 const zoom=async(target,center)=>{let multiplier=1;for(let i=0;i<5;i++){const z=await camera(),ratio=Math.log(target/z);if(Math.abs(ratio)<.002)return;await c.call('Input.dispatchMouseEvent',{type:'mouseWheel',x:center.x,y:center.y,deltaX:0,deltaY:-ratio/(.003*multiplier),modifiers:4});await delay(250);const actual=Math.log((await camera())/z);if(Math.abs(actual)>.001)multiplier*=actual/ratio}near(await camera(),target,.004)}
 try{
  await c.wait('!!document.querySelector(".canvas-viewport")')
  await c.call('Emulation.setDeviceMetricsOverride',{width:1200,height:800,deviceScaleFactor:1,mobile:false});await delay(500)
  let initial=await read();const results={kind,measurement:[],sharedWidth:null,collective:null,locked:null}
  near(await gap(ids.a,ids.b,'y'),13)
  // Measure selection-to-hover at three camera zooms. The geometry is unchanged.
  await c.click(q(ids.a))
  for(const z of [1,.5,1.5,1]){
   await zoom(z,await c.point(q(ids.b)))
   await alt(true);await c.mouse('mouseMoved',await c.point(q(ids.a)),{buttons:0,modifiers:1,button:'none'});await delay(100);await c.mouse('mouseMoved',await c.point(q(ids.b)),{buttons:0,modifiers:1,button:'none'});await c.wait('document.querySelectorAll(".measurement-overlay text").length>0')
   const values=await labels();assert(values.some(n=>Math.abs(n-13)<.2),JSON.stringify({z,values}))
   results.measurement.push({zoom:z,values});await alt(false)
  }
  assert.deepEqual(await read(),initial)
  // Content edits grow and shrink actual measured bounds, preserving both gaps.
  await c.doubleClick(q(ids.a));await c.wait('!!document.querySelector(".text-box.editing .text-editor")')
  await c.type(' one two three four five six seven eight nine ten');await delay(250)
  const taller=await rect(ids.a);assert(taller.h>48)
  near(await gap(ids.a,ids.b,'y'),13);near(await gap(ids.b,ids.c,'y'),13)
  await c.key('a','KeyA',4);await c.type('One');await delay(250)
  near((await rect(ids.a)).h,48);near(await gap(ids.a,ids.b,'y'),13);near(await gap(ids.b,ids.c,'y'),13)
  results.textReflow={grownHeight:taller.h,shrunkHeight:(await rect(ids.a)).h,gap:await gap(ids.a,ids.b,'y')}
  await c.key('Escape','Escape');const shrunk=await read();for(const p of shrunk){const old=by(initial,p.id);near(p.x,old.x,.001);near(p.y,old.y,.001);near(p.width,old.width,.001);assert.equal(p.scale,old.scale)}initial=shrunk
  // Cmd-drag only the contiguous prose column; preserve vertical visible gaps.
  await c.click(q(ids.b));const start=await c.point(q(ids.b)+' [aria-label="Resize box"]'),end={x:start.x+60,y:start.y}
  await drag(start,end,4);await c.wait('document.body.innerText.includes("Shared width · 3 text boxes")')
  await release(end,4);await delay(300)
  const wide=await read()
  for(const id of [ids.a,ids.b,ids.c])near(by(wide,id).width,240)
  assert.deepEqual(by(wide,ids.outside),by(initial,ids.outside));near(await gap(ids.a,ids.b,'y'),13);near(await gap(ids.b,ids.c,'y'),13)
  results.sharedWidth={width:by(wide,ids.b).width,gaps:[await gap(ids.a,ids.b,'y'),await gap(ids.b,ids.c,'y')]}
  await c.key('z','KeyZ',4);await delay(200);assert.deepEqual(await read(),initial)
  // Releasing Cmd before pointer-up switches to ordinary resize immediately.
  await c.click(q(ids.b))
  const modStart=await c.point(q(ids.b)+' [aria-label="Resize box"]'),modEnd={x:modStart.x+40,y:modStart.y}
  await c.call('Input.dispatchKeyEvent',{type:'rawKeyDown',key:'Meta',code:'MetaLeft',modifiers:4})
  await drag(modStart,modEnd,4);await c.wait('document.body.innerText.includes("Shared width · 3 text boxes")')
  await c.call('Input.dispatchKeyEvent',{type:'keyUp',key:'Meta',code:'MetaLeft',modifiers:0});await delay(180)
  near((await rect(ids.a)).w,180);near((await rect(ids.c)).w,180);near((await rect(ids.b)).w,220)
  await release(modEnd);await delay(220)
  const individual=await read();near(by(individual,ids.a).width,180);near(by(individual,ids.c).width,180);near(by(individual,ids.b).width,220)
  results.modifierRelease='individual resize restored'
  await c.key('z','KeyZ',4);await delay(200);assert.deepEqual(await read(),initial)
  // Scale a two-member group and reflow a second group without scaling it.
  await c.click(q(ids.g1));await c.wait('!!document.querySelector("[aria-label=\\"Resize group\\"]")')
  const corner=await c.point('[aria-label="Resize group"]'),dest={x:corner.x+53.25,y:corner.y+12}
  await drag(corner,dest);await c.wait('document.body.innerText.includes("Scale · preserve group offsets")')
  const previewGap=await gap(ids.g2,ids.n1,'x');near(previewGap,13)
  await release(dest);await delay(250)
  const grown=await read(),factor=by(grown,ids.g1).scale
  near(factor,1.25,.02);near(by(grown,ids.g2).x-by(grown,ids.g1).x,113*factor)
  near(await gap(ids.g2,ids.n1,'x'),13)
  near(by(grown,ids.n2).y-by(grown,ids.n1).y,61);assert.equal(by(grown,ids.n1).scale,1)
  results.collective={factor,previewGap,committedGap:await gap(ids.g2,ids.n1,'x'),neighbourOffset:by(grown,ids.n2).y-by(grown,ids.n1).y}
  await c.key('z','KeyZ',4);await delay(200);assert.deepEqual(await read(),initial)
  // Lock one neighbour, attempt the same collective scale, reject atomically.
  await c.evaluate(`window.ll3nn.execute({type:'flags',ids:[${JSON.stringify(ids.n1)}],patch:{locked:true}})`)
  // Reload the renderer to ensure the locked fixture state is mounted.
  await c.call('Page.reload');await c.wait('!!document.querySelector(".canvas-viewport")');await delay(450)
  const lockedBefore=await read()
  await c.click(q(ids.g1));await c.wait('!!document.querySelector("[aria-label=\\"Resize group\\"]")')
  const lockedCorner=await c.point('[aria-label="Resize group"]'),lockedDest={x:lockedCorner.x+53.25,y:lockedCorner.y+12}
  await drag(lockedCorner,lockedDest);await c.wait('document.body.innerText.includes("locked neighbour blocks spacing reflow")')
  await release(lockedDest);await delay(200);assert.deepEqual(await read(),lockedBefore)
  results.locked='blocked without mutation'
  assert.deepEqual(c.errors,[])
  console.log(JSON.stringify(results))
 }catch(e){console.error(await c.evaluate('document.body.innerText.slice(0,1600)'));throw e}
 finally{c.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1}).finally(async()=>{if(app.exitCode===null&&app.signalCode===null){const exited=require('node:events').once(app,'exit');app.kill();await exited}})
