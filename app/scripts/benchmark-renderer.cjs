const {connect,delay}=require('./cdp.cjs')
const assert=require('node:assert/strict')
async function run(){
 const start=Date.now(),c=await connect(process.argv[2])
 try{
  await c.wait('!!document.querySelector(".canvas-viewport")')
  console.log(JSON.stringify({connectAndReadyMs:Date.now()-start}))
  for(const name of ['Sparse','Dense']){
   await c.click('.workspace-row button[title="'+name+'"]');await c.wait('document.querySelector(".breadcrumb span").textContent==='+JSON.stringify(name));await delay(250)
   const n=await c.evaluate('document.querySelectorAll(".text-box").length')
   const timing=await c.evaluate(`(async()=>{const e=document.querySelector('.canvas-viewport'),r=e.getBoundingClientRect(),measure=async(zoom)=>{const a=[];for(let i=0;i<20;i++){const t=performance.now();e.dispatchEvent(new WheelEvent('wheel',{deltaX:zoom?0:20,deltaY:i%2?16:-16,ctrlKey:zoom,clientX:r.x+r.width/2,clientY:r.y+r.height/2,bubbles:true,cancelable:true}));await new Promise(requestAnimationFrame);await new Promise(requestAnimationFrame);a.push(performance.now()-t)}a.sort((a,b)=>a-b);return {p50:a[10],p95:a[18]}};return {pan:await measure(false),zoom:await measure(true),heapMiB:performance.memory.usedJSHeapSize/1048576}})()`)
   await c.click('button[title="Reset zoom"]');await delay(100)
   await c.evaluate('(()=>{document.querySelector(".text-box").dispatchEvent(new MouseEvent("dblclick",{bubbles:true}));return true})()')
   await c.wait('!!document.querySelector(".text-editor")')
   await c.evaluate('document.querySelector(".text-editor").focus()')
   const edits=[];for(let i=0;i<10;i++){const t=performance.now();await c.call('Input.insertText',{text:'x'});await c.evaluate('document.querySelector(".text-editor")?.textContent');edits.push(performance.now()-t)}edits.sort((a,b)=>a-b)
   console.log(JSON.stringify({name,rendered:n,...timing,typingRoundTripP50Ms:edits[5],typingRoundTripP95Ms:edits[9]}))
   await c.key('Escape','Escape')
  }
  assert.equal(c.errors.length,0);console.log('RENDERER_BENCHMARK_PASS')
 }finally{c.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
