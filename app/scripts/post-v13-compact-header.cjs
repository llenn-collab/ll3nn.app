// Native synthetic fixture for the approved compact header, separate from the v1.3 release reference.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {spawn,execFileSync}=require('node:child_process')
const {once}=require('node:events')
const {connect,delay}=require('./cdp.cjs')
const {lights}=require('./v13-native-header-pixels.cjs')
const root=process.env.LL3NN_TEST_ROOT,library=process.env.LL3NN_TEST_LIBRARY
assert(root&&fs.readFileSync(path.join(root,'.ll3nn-test-root'),'utf8').trim()==='ll3nn-disposable-v1')
assert.equal(library,path.join(root,'library.sqlite'));assert(!fs.existsSync(library))
const bundle=fs.realpathSync(process.argv[2]);assert(bundle.startsWith(fs.realpathSync('out')+path.sep)&&bundle.endsWith('.app'))
const out=fs.mkdtempSync('/private/tmp/ll3nn-compact-header-');fs.chmodSync(out,0o700)
console.log('Synthetic native evidence: '+out)
execFileSync(process.execPath,['--import','tsx','-e',`
 const {openLibrary}=require('./src/core/library.ts'),{execute}=require('./src/core/commands.ts'),{textDocument}=require('./src/core/types.ts')
 const l=openLibrary(process.env.LL3NN_TEST_LIBRARY),a=l.createWorkspace('Canvas','Header fixture'),b=l.createWorkspace('Canvas','Second fixture')
 const project=execute(l,{type:'createProject',name:'Launch Check'}).projects[0].id
 for(const w of [a,b])execute(l,{type:'moveWorkspaceProject',id:w.id,projectId:project})
 execute(l,{type:'activeWorkspace',id:a.id});l.add(a.id,{x:40,y:40,width:280},textDocument('Synthetic header verification'))
 l.setSetting('theme','dark');l.setSetting('uiSettings',{canvasPanel:'sidebar',appZoom:100,sidebarWidth:256});l.close()
`],{encoding:'utf8'})
const log=path.join(root,'electron.log'),fd=fs.openSync(log,'w')
delete process.env.ELECTRON_RUN_AS_NODE
const app=spawn(path.join(bundle,'Contents/MacOS/ll3nn'),['--remote-debugging-port=0','--use-mock-keychain'],{stdio:['ignore',fd,fd]})
const reports=[]
async function run(){
 const c=await connect(log)
 try{
  await c.wait('!!document.querySelector(".canvas-viewport")')
  const swift=path.join(root,'fixture-windows.swift')
  fs.writeFileSync(swift,`import Foundation
import CoreGraphics
let pid = Int32(CommandLine.arguments[1])!
let rows = CGWindowListCopyWindowInfo([.optionAll, .excludeDesktopElements], kCGNullWindowID) as? [[String: Any]] ?? []
let matches: [[String: Any]] = rows.compactMap { entry in
 guard let owner=entry[kCGWindowOwnerPID as String] as? NSNumber, owner.int32Value==pid,
 let layer=entry[kCGWindowLayer as String] as? NSNumber, layer.intValue==0,
 let id=entry[kCGWindowNumber as String] as? NSNumber,
 let b=entry[kCGWindowBounds as String] as? [String: Any],
 let w=b["Width"] as? NSNumber, let h=b["Height"] as? NSNumber,
 w.doubleValue>=560,h.doubleValue>=420 else{return nil}
 return ["id":id,"bounds":b]
}
print(String(data:try JSONSerialization.data(withJSONObject:matches,options:[]),encoding:.utf8)!)
`)
  fs.mkdirSync(path.join(root,'swift-cache'),{recursive:true})
  for(let attempt=0;attempt<8;attempt++){await c.call('Page.bringToFront');await delay(300);if(await c.evaluate('document.hasFocus()'))break}
  assert(await c.evaluate('document.hasFocus()'))
  const windows=JSON.parse(execFileSync('/usr/bin/swift',['-module-cache-path',path.join(root,'swift-cache'),swift,String(app.pid)],{encoding:'utf8',env:{HOME:process.env.HOME,TMPDIR:process.env.TMPDIR,PATH:'/usr/bin:/bin:/usr/sbin:/sbin'}}))
  assert.equal(windows.length,1);const winId=windows[0].id
  let lastColors={}
  for(const theme of ['dark','light'])for(const zoom of [75,100,125,150]){
   await c.evaluate(`window.ll3nn.execute({type:'theme',value:${JSON.stringify(theme)}});window.ll3nn.execute({type:'setUISettings',patch:{appZoom:${zoom},canvasPanel:'sidebar'}})`)
   await c.call('Page.reload');await c.wait('!!document.querySelector(".canvas-viewport")');await delay(300)
   for(const panel of ['sidebar','neither']){
    if(panel==='neither'){await c.call('Page.bringToFront');await delay(200);await c.click('[aria-label="Collapse sidebar"]');await c.wait('!document.querySelector("[data-slot=sidebar]")');assert.equal(await c.evaluate('window.ll3nn.execute({type:"uiSettings"}).canvasPanel'),'neither')}
    await c.call('Page.bringToFront');await delay(250)
    const m=await c.evaluate(`(()=>{const h=document.querySelector('.titlebar'),r=h.getBoundingClientRect(),rect=e=>{const q=e.getBoundingClientRect();return {x:q.x,y:q.y,width:q.width,height:q.height,region:getComputedStyle(e).webkitAppRegion,disabled:e.disabled||e.getAttribute('aria-disabled')==='true',hit:e.contains(document.elementFromPoint(q.x+q.width/2,q.y+q.height/2))}};const icon=document.querySelector('.breadcrumb-project [data-slot=project-monogram] svg');const side=document.querySelector('[data-slot=sidebar] [data-slot=project-monogram] svg');return {theme:document.documentElement.dataset.theme,zoom:Number(getComputedStyle(document.documentElement).getPropertyValue('--app-zoom')),focused:document.hasFocus(),dpr:devicePixelRatio,viewport:[innerWidth,innerHeight],header:{x:r.x,y:r.y,width:r.width,height:r.height},sidebar:!!document.querySelector('[data-slot=sidebar]'),color:getComputedStyle(icon).color,sidebarColor:side?getComputedStyle(side).color:null,controls:[...h.querySelectorAll('button')].filter(e=>e.getBoundingClientRect().width>0&&getComputedStyle(e).visibility!=='hidden').map(e=>({label:e.getAttribute('aria-label')||e.title,...rect(e)}))}})()`)
    const tag=theme+'-'+zoom+'-'+panel
    assert.equal(m.theme,theme,tag);assert.equal(m.zoom,zoom/100,tag);assert(m.focused,tag)
    assert.equal(m.sidebar,panel==='sidebar',tag);assert(Math.abs(m.header.height-40*zoom/100)<.6,tag+' header height '+m.header.height)
    if(panel==='sidebar'){assert(m.sidebarColor,tag);assert.equal(m.color,m.sidebarColor,tag+' project color');lastColors[theme]=m.color}
    else assert.equal(m.color,lastColors[theme],tag+' project color')
    assert(m.controls.some(a=>a.label==='Expand sidebar'||a.label==='Collapse sidebar'),tag)
    for(const a of m.controls){
     assert.equal(a.region,'no-drag',tag+' '+a.label+' hit region')
     if(!a.disabled)assert(a.hit,tag+' '+a.label+' obscured')
     assert(a.y>=m.header.y-.6&&a.y+a.height<=m.header.y+m.header.height+.6,tag+' '+a.label+' overflow')
     assert(a.x>=0&&a.x+a.width<=m.viewport[0]+.5,tag+' '+a.label+' clipped')
    }
    const png=path.join(out,tag+'.png')
    execFileSync('/usr/sbin/screencapture',['-x','-o','-l',String(winId),png])
    const native=lights(png)
    assert.equal(native.w,m.viewport[0]*m.dpr,tag);assert.equal(native.h,m.viewport[1]*m.dpr,tag)
    for(const name of ['red','yellow','green']){
     const found=native.components[name];assert.equal(found.length,1,tag+' '+name+' '+JSON.stringify(found))
     const comp=found[0],cy=(comp.top+comp.bottom+1)/2/m.dpr
     assert(Math.abs(cy-m.header.height/2)<=1.5,tag+' '+name+' center '+cy)
    }
    const left=Math.min(...m.controls.map(a=>a.x)),rightNative=Math.max(...Object.values(native.components).flat().map(a=>a.right+1))/m.dpr
    assert(left>=rightNative,tag+' native overlap')
    reports.push({tag,metrics:m,native});console.log('PASS '+tag+' header='+m.header.height+' native centers='+Object.values(native.components).flat().map(a=>(a.top+a.bottom+1)/2/m.dpr).join(',')+' controls='+m.controls.length+' color='+m.color)
   }
  }
  assert.equal(reports.length,16);fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(reports,null,2))
  console.log('COMPACT_HEADER_VERIFIED 16/16; '+out)
 }finally{c.close()}
}
run().catch(e=>{console.error(e);fs.writeFileSync(path.join(out,'partial-report.json'),JSON.stringify(reports,null,2));console.error(fs.readFileSync(log,'utf8').split('\n').slice(-10).join('\n'));process.exitCode=1}).finally(async()=>{if(app.exitCode===null&&app.signalCode===null){const exited=once(app,'exit');app.kill();await exited}fs.closeSync(fd)})
