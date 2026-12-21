const {connect,delay}=require('./cdp.cjs')
const fs=require('fs')
const assert=require('assert/strict')
async function run(){
 const [log,dir,prefix,width='1280',height='800']=process.argv.slice(2),c=await connect(log)
 const button=async(s)=>c.evaluate('Array.from(document.querySelectorAll("button")).find(b=>b.textContent.trim()==='+JSON.stringify(s)+').click()')
 try{
 await c.wait('!!document.querySelector(".canvas-viewport")')
 await c.call('Emulation.setDeviceMetricsOverride',{width:Number(width),height:Number(height),deviceScaleFactor:2,mobile:false});await delay(150)
 assert(await c.evaluate('window.ll3nn.execute({type:"list"}).length>=17'))
 await c.click('.workspace-row button[title="Video"]')
 for(const theme of ['dark','light']){
  await c.click('button[title="Settings (⌘,)"]')
  await c.wait('!!document.querySelector(".settings-dialog")')
  await c.evaluate('(()=>{const s=document.querySelector("select[aria-label=Theme]");s.value='+JSON.stringify(theme)+';s.dispatchEvent(new Event("change",{bubbles:true}));return true})()')
  await c.wait('document.documentElement.dataset.theme==='+JSON.stringify(theme))
  await c.screenshot(dir+'/'+prefix+'-settings-'+theme+'.png')
  await c.key('Escape','Escape')
  await c.doubleClick('.text-box')
  await c.wait('!!document.querySelector(".text-editor")')
  await c.screenshot(dir+'/'+prefix+'-canvas-'+theme+'.png')
  const metrics=await c.evaluate(`(()=>{const rect=s=>{const el=document.querySelector(s);if(!el)return null;const r=el.getBoundingClientRect(),css=getComputedStyle(el);return {x:r.x,y:r.y,width:r.width,height:r.height,font:css.fontSize,lineHeight:css.lineHeight,radius:css.borderRadius,background:css.backgroundColor,color:css.color}};return {viewport:[innerWidth,innerHeight],dpr:devicePixelRatio,header:rect('.titlebar'),sidebar:rect('.sidebar'),row:rect('.workspace-row'),chip:rect('.context-chip'),chipIcon:rect('.context-chip svg'),text:rect('.text-box'),format:rect('.format-toolbar'),tools:rect('.canvas-controls')}})()`)
  fs.writeFileSync(dir+'/'+prefix+'-metrics-'+theme+'.json',JSON.stringify(metrics,null,2))
  if(prefix.startsWith('after')){const a=metrics.format,b=metrics.tools;assert(a&&b);assert(a.x+a.width<=b.x||b.x+b.width<=a.x||a.y+a.height<=b.y||b.y+b.height<=a.y,'Toolbar overlaps controls')}
  
  await c.click('button[title="Search (⌘K)"]')
  await c.wait('!!document.querySelector(".command-palette")')
  await c.screenshot(dir+'/'+prefix+'-palette-'+theme+'.png')
  await c.key('Escape','Escape')
  await c.click('.workspace-row button[title="Psychology"]')
  await c.click('button[aria-label="Reviews"]')
  await c.wait('!!document.querySelector(".review-request")')
  await c.click('.review-request')
  await c.wait('!!document.querySelector(".review-comparison")')
  await c.screenshot(dir+'/'+prefix+'-review-'+theme+'.png')
  await c.key('Escape','Escape')
  await c.click('.workspace-row button[title="Video"]')
 }
 assert.equal(c.errors.length,0,JSON.stringify(c.errors));console.log('VISUAL_CAPTURE_PASS',prefix,c.errors.length)
 }finally{c.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
