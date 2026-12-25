// Synthetic fixtures only. Run with scripts/with-test-library.cjs.
const {spawn,execFileSync}=require('node:child_process'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {connect,delay}=require('./cdp.cjs')
const root=process.env.LL3NN_TEST_ROOT
assert(root&&fs.readFileSync(path.join(root,'.ll3nn-test-root'),'utf8').trim()==='ll3nn-disposable-v1')
assert.equal(process.env.LL3NN_TEST_LIBRARY,path.join(root,'library.sqlite'))
assert(!fs.existsSync(process.env.LL3NN_TEST_LIBRARY))
const bundle=process.argv[2],width=Number(process.argv[3]||1200),height=Number(process.argv[4]||800),scale=Number(process.argv[5]||1)
assert(bundle&&[width,height,scale].every(Number.isFinite))
const ids=JSON.parse(execFileSync(process.execPath,['--import','tsx','-e',`
 const {openLibrary}=require('./src/core/library.ts'),{textDocument}=require('./src/core/types.ts')
 const l=openLibrary(process.env.LL3NN_TEST_LIBRARY)
 const w=l.createWorkspace('Canvas','Geometry fixture')
 const moving=l.add(w.id,{x:20,y:50,width:350},textDocument('Drag near right edge'))
 const section=l.createSection(w.id,'Target',{x:300,y:150,width:250,height:200})
 const tall=l.add(w.id,{x:40,y:300,width:190},textDocument(Array.from({length:12},(_,i)=>'Visible line '+(i+1)).join('\\n')))
 const collapsed=l.createSection(w.id,'Collapsed',{x:610,y:80,width:200,height:600})
 const hidden=l.add(w.id,{x:650,y:600,width:130},textDocument('Hidden child'))
 l.db.prepare('UPDATE placements SET sectionId=? WHERE id=?').run(collapsed.id,hidden.id)
 l.updateSection(collapsed.id,{collapsed:true})
 l.setSetting('activeWorkspace',w.id)
 l.setSetting('cameras',{[w.id]:{x:(1200-${width})/2,y:(800-${height})/2,scale:${scale}}})
 console.log(JSON.stringify({w:w.id,moving:moving.id,section:section.id,tall:tall.id,hidden:hidden.id,collapsed:collapsed.id}))
 l.close()
`],{encoding:'utf8'}).trim())
const log=path.join(root,'electron.log'),fd=fs.openSync(log,'w')
delete process.env.ELECTRON_RUN_AS_NODE
const app=spawn(path.join(bundle,'Contents/MacOS/ll3nn'),['--remote-debugging-port=0'],{stdio:['ignore',fd,fd]})
async function run(){
 const c=await connect(log)
 const q=id=>'[data-box-id="'+id+'"]'
 try{
  await c.wait('!!document.querySelector(".canvas-viewport")')
  await c.call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false})
  await delay(400)
  // Override fixture camera by reopening the workspace after a known viewport resize if necessary.
  const geometry=()=>c.evaluate(`(()=>{const rect=e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height,bottom:r.bottom,right:r.right}};const world=document.querySelector('.world');const m=new DOMMatrix(getComputedStyle(world).transform);return {viewport:rect(document.querySelector('.canvas-viewport')),camera:{x:m.e,y:m.f,scale:m.a},moving:rect(document.querySelector(${JSON.stringify(q(ids.moving))})),tall:rect(document.querySelector(${JSON.stringify(q(ids.tall))})),last:rect(document.querySelector(${JSON.stringify(q(ids.tall)+' .document-view p:last-child')})),hidden:!!document.querySelector(${JSON.stringify(q(ids.hidden))})}})()`)
  const initial=await geometry()
  const {viewport:v,camera:m}=initial
  // Click below the article, but inside the viewport, when the fixture permits it.
  const below={x:initial.tall.x+initial.tall.w/2,y:initial.tall.bottom+6}
  const hit=await c.evaluate(`document.elementFromPoint(${below.x},${below.y})?.closest('[data-box-id]')?.dataset.boxId??null`)
  const screen=(x,y)=>({x:v.x+m.x+x*m.scale,y:v.y+m.y+y*m.scale})
  const from=screen(330,72),to=screen(365,215)
  const possible=[from,to].every(p=>p.x>v.x&&p.x<v.right&&p.y>v.y&&p.y<v.bottom)
  let dropped=null
  if(possible){
   await c.evaluate(`(()=>{window.__events=[];for(const type of ['pointerdown','pointermove','pointerup','pointercancel','lostpointercapture'])document.addEventListener(type,e=>window.__events.push({type,tag:e.target.tagName,cls:String(e.target.className),button:e.button,buttons:e.buttons,x:e.clientX,y:e.clientY}),true)})()`)
   await c.mouse('mousePressed',from);await delay(100);await c.mouse('mouseMoved',{x:(from.x+to.x)/2,y:(from.y+to.y)/2});await delay(60);await c.mouse('mouseMoved',to);await delay(100)
   const highlight=await c.evaluate('!!document.querySelector(".section-target")')
   const preview=await geometry()
   await c.mouse('mouseReleased',to);await delay(150)
   const p=await c.evaluate(`window.ll3nn.execute({type:'read',id:${JSON.stringify(ids.w)}}).placements.find(p=>p.id===${JSON.stringify(ids.moving)})`)
   dropped={from,to,highlight,preview,events:await c.evaluate('window.__events'),alerts:await c.evaluate("[...document.querySelectorAll('[role=alert],.error-toast')].map(e=>e.innerText)"),sectionId:p.sectionId,expectedSectionId:ids.section,x:p.x,y:p.y}
  }
  const result={width,height,scale,initial,below,belowInsideViewport:below.y<v.bottom&&below.x<v.right,hit,dropped}
  fs.writeFileSync(path.join(root,'geometry.json'),JSON.stringify(result,null,2))
  await c.screenshot(path.join(root,'geometry.png'))
  console.log(JSON.stringify(result))
  assert.deepEqual(c.errors,[])
  if(process.argv.includes('--assert')){assert(result.belowInsideViewport);assert.equal(hit,null);assert.equal(initial.hidden,false);assert(dropped?.highlight);assert.equal(dropped.sectionId,ids.section);assert(Math.abs(dropped.x-55)<1&&Math.abs(dropped.y-193)<1)}
 }finally{c.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1}).finally(async()=>{if(app.exitCode===null&&app.signalCode===null){const exited=require('node:events').once(app,'exit');app.kill();await exited}})
