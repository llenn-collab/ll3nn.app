// Real Electron interaction; run only via with-test-library.cjs.
const {spawn,execFileSync}=require('node:child_process'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {connect,delay}=require('./cdp.cjs')
const root=process.env.LL3NN_TEST_ROOT
assert(root&&fs.readFileSync(path.join(root,'.ll3nn-test-root'),'utf8').trim()==='ll3nn-disposable-v1')
assert.equal(process.env.LL3NN_TEST_LIBRARY,path.join(root,'library.sqlite'))
assert(!fs.existsSync(process.env.LL3NN_TEST_LIBRARY))
const bundle=process.argv[2],theme=process.argv[3]||'dark',contrast=Number(process.argv[4]||100),glass=Number(process.argv[5]||80)
assert(bundle)
const ids=JSON.parse(execFileSync(process.execPath,['--import','tsx','-e',`
 const {openLibrary}=require('./src/core/library.ts'),{textDocument}=require('./src/core/types.ts'),{AgentService}=require('./src/core/agents.ts'),{initialStructured}=require('./src/core/structured.ts')
 const l=openLibrary(process.env.LL3NN_TEST_LIBRARY),w=l.createWorkspace('Canvas','Layout'),dest=l.createWorkspace('Canvas','Destination')
 const [a,b,c]=[50,223,396].map((x,i)=>l.add(w.id,{x,y:100,width:160},textDocument('ABC'[i])).id)
 const s=l.createSection(w.id,'Fixture Section',{x:30,y:70,width:600,height:150},[a,b,c])
 l.flags([b],{locked:true})
 const table=l.add(w.id,{x:50,y:300,width:420},initialStructured('table')).id
 const svc=new AgentService(l),g=svc.grant('Fixture',[dest.id],'Create')
 for(const [n,title,createdAt] of [[4,'Oldest',100],[7,'Middle',200],[20,'Newest',300]]){
 const r=svc.dispatch(g.token,{type:'submit',requestId:title,title,workspaceId:dest.id,changes:Array.from({length:n},(_,i)=>({id:'c'+i,operation:'add',geometry:{x:i*300,y:0,width:200},content:textDocument(title+' '+i),dependencies:[]}))})
 l.db.prepare('UPDATE agent_requests SET body=?,updatedAt=? WHERE id=?').run(JSON.stringify({...r,createdAt,updatedAt:createdAt}),createdAt,r.id)
 }
 l.setSetting('uiSettings',{developerEnabled:true,detailsOpen:false,appZoom:100,appearanceContrast:${contrast},glassOpacity:${glass}});l.setSetting('theme',${JSON.stringify(theme)});l.setSetting('activeWorkspace',w.id);l.setSetting('cameras',{[w.id]:{x:0,y:0,scale:1}})
 console.log(JSON.stringify({w:w.id,dest:dest.id,a,b,c,table,s:s.id}));l.close()
`],{encoding:'utf8'}).trim())
const log=path.join(root,'electron.log'),fd=fs.openSync(log,'w')
delete process.env.ELECTRON_RUN_AS_NODE
const app=spawn(path.join(bundle,'Contents/MacOS/ll3nn'),['--remote-debugging-port=0'],{stdio:['ignore',fd,fd]})
async function run(){
 const c=await connect(log),q=id=>'[data-box-id="'+id+'"]'
 const read=()=>c.evaluate('window.ll3nn.execute({type:"read",id:'+JSON.stringify(ids.w)+'}).placements.map(p=>[p.id,p.x,p.y,p.width])')
 const button=async(text,scope='button')=>{const p=await c.evaluate(`(()=>{const e=[...document.querySelectorAll(${JSON.stringify(scope)})].find(e=>e.textContent.trim()===${JSON.stringify(text)});if(!e)return null; e.scrollIntoView({block:'nearest'});const r=e.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()`);assert(p,'Missing '+text);await c.click(p)}
 const right=async p=>{await c.mouse('mousePressed',p,{button:'right',buttons:2});await c.mouse('mouseReleased',p,{button:'right',buttons:0});await c.wait('!!document.querySelector("[role=menu]")')}
 const metrics=async()=>c.evaluate(`(()=>{const m={};for(const [key,s] of Object.entries({sidebar:'.ll3nn-t3-sidebar',titlebar:'.titlebar',details:'[data-thread-details-card]',control:'[data-thread-details-card] button',menu:'[role=menu]',requests:'.requests-view',cell:'td',canvas:'.canvas-viewport',text:'.text-box'})){const e=document.querySelector(s);if(e){const r=e.getBoundingClientRect(),c=getComputedStyle(e);m[key]={width:r.width,height:r.height,font:c.fontSize,line:c.lineHeight,radius:c.borderRadius,fg:c.color,bg:c.backgroundColor,blur:c.backdropFilter}}}return m})()`)
 try{
 await c.wait('!!document.querySelector(".canvas-viewport")')
 await c.call('Emulation.setDeviceMetricsOverride',{width:1200,height:800,deviceScaleFactor:1,mobile:false});await delay(500)
 const before=await read()
 const appearance=await c.evaluate(`(()=>{const s=getComputedStyle(document.documentElement);return {base:s.getPropertyValue('--appearance-contrast-base').trim(),boost:s.getPropertyValue('--appearance-contrast-boost').trim(),border:s.getPropertyValue('--appearance-contrast-border-boost').trim(),glass:s.getPropertyValue('--glass-opacity').trim()}})()`)
 assert.deepEqual(appearance,{base:Math.min(contrast,100)+'%',boost:Math.max(contrast-100,0)+'%',border:Math.max(contrast-100,0)/4+'%',glass:glass+'%'})
 // Swap C onto A across locked B, then undo. Use actual pointer capture.
 const from=await c.point(q(ids.c)),to=await c.point(q(ids.a))
 await c.mouse('mouseMoved',from,{buttons:0});await delay(100);await c.mouse('mousePressed',from);await delay(80);await c.mouse('mouseMoved',{x:(from.x+to.x)/2,y:from.y});await delay(80);await c.mouse('mouseMoved',to);await delay(150);await c.wait('!!document.querySelector(".layout-drop-target")')
 await c.mouse('mouseReleased',to);await delay(180)
 const swapped=await read(),pos=(arr,id)=>arr.find(p=>p[0]===id)
 assert.equal(pos(swapped,ids.c)[1],pos(before,ids.a)[1])
 assert.equal(pos(swapped,ids.b)[1],pos(before,ids.b)[1])
 assert.equal(pos(swapped,ids.a)[1],pos(before,ids.c)[1])
 await c.key('z','KeyZ',4);await delay(180);assert.deepEqual(await read(),before)
 // Right-click the unselected outsider alone, preserve multi-selection on insiders.
 await c.click(q(ids.a));const pC=await c.point(q(ids.c));await c.mouse('mousePressed',pC,{modifiers:8});await c.mouse('mouseReleased',pC,{modifiers:8})
 await right(await c.point(q(ids.a)))
 assert.equal(await c.evaluate('document.querySelectorAll(".text-box.selected").length'),2)
 await c.key('Escape','Escape');await right(await c.point(q(ids.table)))
 assert.equal(await c.evaluate('document.querySelectorAll(".text-box.selected").length'),1)
 await c.key('Escape','Escape')
 // Table editor and real keyboard navigation.
 await c.doubleClick(q(ids.table));await c.wait('!!document.querySelector("[aria-label=\\"Row 1 column 1\\"]")')
 await c.type('one');await c.call('Input.dispatchKeyEvent',{type:'keyDown',key:'Enter',code:'Enter',modifiers:8,text:'\r'});await c.call('Input.dispatchKeyEvent',{type:'keyUp',key:'Enter',code:'Enter',modifiers:8});await c.type('two')
 assert.equal(await c.evaluate('document.querySelector(\'[aria-label="Row 1 column 1"]\').value'),'one\ntwo')
 await c.key('Tab','Tab');await c.wait('document.activeElement.getAttribute("aria-label")==="Row 1 column 2"')
 await c.key('Enter','Enter');await c.wait('document.activeElement.getAttribute("aria-label")==="Row 2 column 2"')
 await c.key('Tab','Tab');await c.wait('document.activeElement.getAttribute("aria-label")==="Row 3 column 1"')
 await c.key('Tab','Tab',8);await c.wait('document.activeElement.getAttribute("aria-label")==="Row 2 column 2"')
 const tableMetrics=await metrics();await c.screenshot(path.join(root,'table.png'))
 // Requests partial review and no auto-cycle. Canvas geometry must remain identical.
 await c.click('[aria-label="Requests"]')
 await c.wait('!!document.querySelector(".review-request")');await c.click(".review-request");await c.wait('document.querySelector(".requests-view h2")?.textContent==="Newest"')
 const requestMetrics=await metrics()
 for(const id of ['c0','c1']){const selector='[aria-label="Select capture '+id+'"]';await c.evaluate('document.querySelector('+JSON.stringify(selector)+').scrollIntoView({block:"center"})');await delay(100);await c.click(selector);assert.equal(await c.evaluate('document.querySelector('+JSON.stringify(selector)+').checked'),false)}
 await button('Accept selected (18)');await c.wait('document.querySelector(".requests-view h2")?.textContent==="Middle"')
 await button('Accept selected (7)');await c.wait('document.querySelector(".requests-view h2")?.textContent==="Oldest"')
 await button('Accept selected (4)');await c.wait('document.body.innerText.includes("No further batches to review.")')
 assert.equal(await c.evaluate('window.ll3nn.execute({type:"read",id:'+JSON.stringify(ids.dest)+'}).placements.length'),29)
 await button('Return to canvas');await c.wait('!!document.querySelector(".canvas-viewport")')
 assert.deepEqual(await read(),before)
 // Details action order and Add popup freeze: native screenshot and semantic refinement.
 await c.click('[aria-label="Show details"]');await c.wait('!!document.querySelector("[data-thread-details-card]")')
 const detailMetrics=await metrics()
 await button('Add');await c.wait('!!document.querySelector("[role=menu]")')
 const menuMetrics=await metrics();if(glass===100)assert.equal(menuMetrics.menu.blur,'none');const menuPoint=await c.point('[role=menuitem]')
 await c.key('D','KeyD',12);await c.wait('!!document.querySelector(".dev-frame img")')
 const frozen=await c.evaluate(`(()=>{const e=document.querySelector('.dev-frame img'),r=e.getBoundingClientRect();return {x:r.x+${menuPoint.x}*r.width/innerWidth,y:r.y+${menuPoint.y}*r.height/innerHeight}})()`)
 await c.click(frozen);await c.wait('!!document.querySelector("img[alt=\\"Crop preview\\"]")')
 assert.equal(await c.evaluate('document.querySelector(".developer select:nth-of-type(1)")?.value===undefined?true:[...document.querySelectorAll(".developer select")].some(e=>e.value==="Target")'),true)
 await button('Add local draft');await c.wait('document.body.innerText.includes("Saved locally")')
 await button('Preview export…');await c.wait('document.body.innerText.includes("Review export")')
 await button('Back');await button('Exit');await c.wait('!document.querySelector(".developer")')
 if(await c.evaluate('!!document.querySelector("[role=menu]")'))await c.key('Escape','Escape')
 await button('Add');await button('Text','[role=menuitem]');await c.wait('document.body.innerText.includes("Click to place text")');await c.key('Escape','Escape');await c.wait('!document.querySelector(".canvas-mode")')
 // Selected text retains its formatting target after a context-menu focus transition.
 await c.doubleClick(q(ids.a));await c.wait('!!document.querySelector(".text-box.editing .text-editor")')
 await c.key('a','KeyA',4);assert.equal(await c.evaluate('window.getSelection().toString()'),'A')
 await right(await c.point(q(ids.a)));await button('Bold','[role=menuitem]')
 await c.wait('!!document.querySelector(".text-box.editing .text-editor strong")')
 console.log(JSON.stringify({theme,contrast,glass,appearance,tableMetrics,requestMetrics,detailMetrics,menuMetrics,geometryPreserved:true,accepted:29,nativeDraft:true}))
 assert.deepEqual(c.errors,[])
 }catch(e){await c.screenshot(path.join(root,'failure.png'));console.log(await c.evaluate('document.body.innerText.slice(0,1800)'));throw e}finally{c.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1}).finally(async()=>{if(app.exitCode===null&&app.signalCode===null){const exited=require('node:events').once(app,'exit');app.kill();await exited}})
