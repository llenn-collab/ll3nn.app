// macOS native header regression: launch only the disposable profile, capture the fixture's window by PID.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{spawn,execFileSync}=require('node:child_process')
const {connect,delay}=require(path.join(process.cwd(),'scripts/cdp.cjs'))
const root=process.env.LL3NN_TEST_ROOT,library=process.env.LL3NN_TEST_LIBRARY,bundle=fs.realpathSync(process.argv[2]),requestedTheme='dark'
assert(root&&fs.readFileSync(path.join(root,'.ll3nn-test-root'),'utf8').trim()==='ll3nn-disposable-v1')
assert.equal(library,path.join(root,'library.sqlite'));assert(!fs.existsSync(library));assert(bundle.startsWith(fs.realpathSync('out')+path.sep)&&bundle.endsWith('.app'),'Use a freshly built isolated worktree bundle')
const out=fs.mkdtempSync(path.join('/private/tmp','ll3nn-native-header-'))
fs.chmodSync(out,0o700);console.log('Local synthetic evidence: '+out)
const {verifyNativeHeader}=require('./v13-native-header-verify.cjs')
execFileSync(process.execPath,['--import','tsx','-e',`
 const {openLibrary}=require('./src/core/library.ts'),{execute}=require('./src/core/commands.ts'),{textDocument}=require('./src/core/types.ts')
 const l=openLibrary(process.env.LL3NN_TEST_LIBRARY),a=l.createWorkspace('Canvas','Release launch check'),b=l.createWorkspace('Canvas','Second thread')
 const project=execute(l,{type:'createProject',name:'Launch Check'}).projects[0].id
 for(const w of [a,b])execute(l,{type:'moveWorkspaceProject',id:w.id,projectId:project})
 execute(l,{type:'activeWorkspace',id:a.id});l.add(a.id,{x:40,y:40,width:280},textDocument('The release opens and shows this thread.'))
 l.setSetting('theme',${JSON.stringify(requestedTheme)});l.setSetting('uiSettings',{detailsOpen:false,collapsed:false,appZoom:100,sidebarWidth:256})
 l.close()
`],{encoding:'utf8'})
const log=path.join(root,'electron.log'),fd=fs.openSync(log,'w')
delete process.env.ELECTRON_RUN_AS_NODE
const app=spawn(path.join(bundle,'Contents/MacOS/ll3nn'),['--remote-debugging-port=0','--use-mock-keychain'],{stdio:['ignore',fd,fd]})
async function run(){
 const c=await connect(log);try{
  await c.wait('!!document.querySelector(".canvas-viewport")')
  for(let i=0;i<4;i++){
   const dims=await c.evaluate('({w:innerWidth,h:innerHeight,ow:outerWidth,oh:outerHeight})')
   if(dims.w===1118&&dims.h===702)break
   await c.evaluate(`window.resizeTo(${dims.ow+1118-dims.w},${dims.oh+702-dims.h})`);await delay(300)
  }
  await delay(500);assert.deepEqual(await c.evaluate('[innerWidth,innerHeight]'),[1118,702])
  const pid=app.pid
  const swift=path.join(root,'fixture-windows.swift');fs.writeFileSync(swift,`import Foundation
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
  async function resize(w,h){
   for(let i=0;i<5;i++){
    const dims=await c.evaluate('({w:innerWidth,h:innerHeight,ow:outerWidth,oh:outerHeight})')
    if(dims.w===w&&dims.h===h)break
    await c.evaluate(`window.resizeTo(${dims.ow+w-dims.w},${dims.oh+h-dims.h})`);await delay(160)
   }
   await delay(200);assert.deepEqual(await c.evaluate('[innerWidth,innerHeight]'),[w,h])
  }
  async function want(side,details){
   for(let i=0;i<4;i++){
    const state=await c.evaluate('({side:!!document.querySelector("[data-slot=sidebar]"),details:!!document.querySelector("[data-thread-details-card]")})')
    if(state.side===side&&state.details===details)return true
    if(state.side!==side)await c.click(side?'[aria-label="Expand sidebar"]':'[aria-label="Collapse sidebar"]')
    else if(state.details!==details)await c.click(details?'[aria-label="Show details"]':'[aria-label="Hide details"]')
    await delay(120)
   }
   return false
  }
  const reports=[],failed=[]
  let winID
  const capture=async(theme,w,h,z,name)=>{
   // Native focus may settle after the first renderer frame; never compare an inactive window.
   for(let attempt=0;attempt<8;attempt++){
    await c.call("Page.bringToFront");await delay(350)
    if(await c.evaluate("document.hasFocus()"))break
   }
   const metrics=await c.evaluate(`(()=>{const selectors=['.titlebar','[data-app-sidebar]','[aria-label="Collapse sidebar"]','[aria-label="Expand sidebar"]','[aria-label="Collapse sidebar"] svg','[aria-label="Expand sidebar"] svg','.breadcrumb','.breadcrumb-project','.breadcrumb-project>span:last-child','.breadcrumb-project svg','.breadcrumb-separator','.breadcrumb-workspace','.titlebar-right','[aria-label="Show details"]','[aria-label="Hide details"]','[aria-label="Show details"] svg','[aria-label="Hide details"] svg','[data-thread-details-card]','[data-slot=sidebar]'];const out={};for(const s of selectors)out[s]=Array.from(document.querySelectorAll(s)).filter(e=>e.getBoundingClientRect().width>0&&e.getBoundingClientRect().height>0&&getComputedStyle(e).visibility!=='hidden').map(e=>{const r=e.getBoundingClientRect(),st=getComputedStyle(e);return {x:r.x,y:r.y,width:r.width,height:r.height,appRegion:st.webkitAppRegion,pressed:e.getAttribute('aria-pressed'),fontSize:st.fontSize}});const style=getComputedStyle(document.documentElement);return {viewport:[innerWidth,innerHeight],screen:[screenX,screenY],dpr:devicePixelRatio,rootFont:style.fontSize,theme:document.documentElement.dataset.theme,focused:document.hasFocus(),zoom:style.getPropertyValue('--app-zoom'),bounds:out}})()`)
   assert(metrics.focused);assert.deepEqual(metrics.viewport,[w,h]);assert.equal(metrics.theme,theme);assert.equal(Number(metrics.zoom),z)
   if(!winID){const windows=JSON.parse(execFileSync('/usr/bin/swift',['-module-cache-path',path.join(root,'swift-cache'),swift,String(pid)],{encoding:'utf8',env:{HOME:process.env.HOME,TMPDIR:process.env.TMPDIR,PATH:'/usr/bin:/bin:/usr/sbin:/sbin'}}).trim());const matches=windows.filter(win=>win.bounds.Width===w&&win.bounds.Height===h);assert.equal(matches.length,1);winID=matches[0].id}
   const tag=theme+'-'+w+'x'+h+'-z'+z+'-'+name,png=path.join(out,tag+'-native.png');execFileSync('/usr/sbin/screencapture',['-x','-o','-l',String(winID),png]);assert(fs.statSync(png).size>1000)
   const dims=execFileSync('/usr/bin/sips',['-g','pixelWidth','-g','pixelHeight',png],{encoding:'utf8'});assert(dims.includes('pixelWidth: '+(w*2))&&dims.includes('pixelHeight: '+(h*2)),'wrong native fixture dimensions '+dims)
   fs.writeFileSync(path.join(out,tag+'-dom.json'),JSON.stringify({metrics,winID,dims},null,2));reports.push({tag,metrics,winID,dims,png});console.log('CANDIDATE_PANEL '+tag+' '+JSON.stringify({viewport:metrics.viewport,zoom:metrics.zoom,sidebar:metrics.bounds['[aria-label="Collapse sidebar"]'].concat(metrics.bounds['[aria-label="Expand sidebar"]']),details:metrics.bounds['[aria-label="Show details"]'].concat(metrics.bounds['[aria-label="Hide details"]'])}))
  }
  for(const theme of ['dark','light'])for(const z of [1,1.1]){
   await c.evaluate(`window.ll3nn.execute({type:'theme',value:${JSON.stringify(theme)}});window.ll3nn.execute({type:'setUISettings',patch:{appZoom:${Math.round(z*100)},sidebarWidth:${z===1?257:256}}})`)
   await c.call('Page.reload');await c.wait('!!document.querySelector(".canvas-viewport")');await delay(300)
   for(const [w,h] of [[1118,702],[560,420],[1280,800]]){
    try{await resize(w,h)}catch(e){failed.push({theme,z,w,h,error:String(e)});continue}
    for(const [name,s,d] of [['sidebar',true,false],['details',false,true],['neither',false,false]])try{
     if(!await want(s,d))throw Error('panel state not attainable');await capture(theme,w,h,z,name)
    }catch(e){failed.push({theme,z,w,h,name,error:String(e)});console.error('CANDIDATE_PANEL_BLOCKED',JSON.stringify(failed.at(-1)))}
   }
  }
  fs.writeFileSync(path.join(out,'candidate-matrix.json'),JSON.stringify({reports,failed},null,2));console.log('CANDIDATE_MATRIX_COMPLETED '+reports.length+'/36')
  const verification=await verifyNativeHeader(out,reports)
  fs.writeFileSync(path.join(out,'verification.json'),JSON.stringify(verification,null,2))
  console.log('HEADER_VERIFICATION '+JSON.stringify(verification.summary))
  // A capture-only run may retain deviations for review, but the default release gate is strict.
  if(failed.length||verification.failures.length||(!process.argv.includes('--measure')&&!verification.summary.matchedParity))process.exitCode=1
 }finally{c.close()}
}
run().catch(e=>{console.error('CANDIDATE_PROBE_FAILED',e);console.error(fs.readFileSync(log,'utf8').split('\n').slice(-12).join('\n'));process.exitCode=1}).finally(async()=>{if(app.exitCode===null&&app.signalCode===null){const exited=require('node:events').once(app,'exit');app.kill();await exited}})
