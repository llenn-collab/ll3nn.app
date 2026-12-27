// Real native synthetic canvas fixture. No personal library or system clipboard.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {spawn,execFileSync}=require('node:child_process'),{once}=require('node:events')
const {connect,delay}=require('./cdp.cjs')
const root=process.env.LL3NN_TEST_ROOT,library=process.env.LL3NN_TEST_LIBRARY
assert(root&&fs.readFileSync(path.join(root,'.ll3nn-test-root'),'utf8').trim()==='ll3nn-disposable-v1')
assert.equal(library,path.join(root,'library.sqlite'));assert(!fs.existsSync(library))
const bundle=fs.realpathSync(process.argv[2]);assert(bundle.startsWith(fs.realpathSync('out')+path.sep)&&bundle.endsWith('.app'))
const out=fs.mkdtempSync('/private/tmp/ll3nn-rhythm-');fs.chmodSync(out,0o700)
const ids=JSON.parse(execFileSync(process.execPath,['--import','tsx','-e',`
 const {openLibrary}=require('./src/core/library.ts'),{execute}=require('./src/core/commands.ts'),{textDocument}=require('./src/core/types.ts')
 const l=openLibrary(process.env.LL3NN_TEST_LIBRARY),p=execute(l,{type:'createProject',name:'Rhythm A'}).projects[0].id,q=execute(l,{type:'createProject',name:'Rhythm B'}).projects[1].id
 const w=execute(l,{type:'create',kind:'Canvas',name:'Rhythm fixture',projectId:p}),other=execute(l,{type:'create',kind:'Canvas',name:'Other fixture',projectId:q})
 const h=l.add(w.id,{x:30,y:30,width:220},textDocument('Anchor'))
 const b=l.add(w.id,{x:30,y:200,width:220},textDocument('Body'))
 const n=l.add(w.id,{x:30,y:460,width:220},textDocument('Downstream'))
 const far=l.add(w.id,{x:500,y:400,width:220},textDocument('Unrelated'))
 l.setTextRole([h.id],{role:'heading'});l.flags([h.id],{locked:true})
 const outside=l.add(other.id,{x:30,y:30,width:220},textDocument('Other project'))
 execute(l,{type:'activeWorkspace',id:w.id});l.setSetting('theme','dark');l.setSetting('uiSettings',{canvasPanel:'neither',snapMode:'standard',appZoom:100});l.close()
 console.log(JSON.stringify({w:w.id,p,q,other:other.id,h:h.id,b:b.id,n:n.id,far:far.id,outside:outside.id}))
`],{encoding:'utf8'}).trim())
const log=path.join(root,'electron.log'),fd=fs.openSync(log,'w')
delete process.env.ELECTRON_RUN_AS_NODE
const app=spawn(path.join(bundle,'Contents/MacOS/ll3nn'),['--remote-debugging-port=0','--use-mock-keychain'],{stdio:['ignore',fd,fd]})
async function run(){
 const c=await connect(log),report={zooms:[]}
 const box=id=>'[data-box-id="'+id+'"]'
 const cmd=x=>c.evaluate('window.ll3nn.execute('+JSON.stringify(x)+')')
 const read=async(id=ids.w)=>(await cmd({type:'read',id})).placements
 const get=async id=>(await read()).find(p=>p.id===id)
 const rect=id=>c.evaluate(`(()=>{const r=document.querySelector(${JSON.stringify(box(id))}).getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height}})()`)
 const reload=async()=>{await c.call('Page.reload');await delay(500);await c.wait('!!document.querySelector('+JSON.stringify(box(ids.b))+')');await delay(200);await c.call('Page.bringToFront')}
 const near=(actual,wanted,tag,tolerance=1)=>assert(Math.abs(actual-wanted)<=tolerance,tag+' actual '+actual+' expected '+wanted)
 const arrange=(id,y)=>cmd({type:'arrange',id,geometry:{y}})
 const setZoom=async scale=>{await cmd({type:'setCamera',id:ids.w,camera:{x:20,y:20,scale},session:await cmd({type:'librarySession'})});await reload()}
 const dragY=async(id,delta)=>{const p=await c.point(box(id));await c.mouse('mousePressed',p);for(let i=1;i<=6;i++){await c.mouse('mouseMoved',{x:p.x,y:p.y+delta*i/6});await delay(20)}await c.mouse('mouseReleased',{x:p.x,y:p.y+delta});await delay(220)}
 try{
  await c.wait('!!document.querySelector('+JSON.stringify(box(ids.b))+')')
  for(const zoom of [.5,1,2]){
   await arrange(ids.b,200);await setZoom(zoom)
   const h=await rect(ids.h),b=await rect(ids.b),target=h.y+h.height+12*zoom
   await dragY(ids.b,target-b.y)
   const hp=await get(ids.h),bp=await get(ids.b),hr=await rect(ids.h),br=await rect(ids.b)
   near(bp.y-hp.y-hr.height/zoom,13,'snap at '+zoom,.2);near((br.y-hr.y-hr.height)/zoom,13,'native gap at '+zoom,.2);assert.equal(hp.y,30)
   report.zooms.push({zoom,gap:(br.y-hr.y-hr.height)/zoom,height:hr.height/zoom})
   await c.screenshot(path.join(out,'snap-'+zoom+'.png'))
  }
  await setZoom(1)
  const b=await rect(ids.b),bp=await get(ids.b)
  await arrange(ids.n,bp.y+b.height+13);await reload()
  const before={body:await rect(ids.b),next:await get(ids.n)}
  await c.doubleClick(box(ids.b)+' .document-view');await c.wait('!!document.querySelector(".text-editor[contenteditable=true]")')
  await c.evaluate('document.querySelector(".text-editor[contenteditable=true]").focus()')
  await c.key('End','End');await c.type(' Additional words to wrap onto more than one line. '.repeat(5))
  await delay(300)
  const after={body:await rect(ids.b),next:await get(ids.n)}
  assert(after.body.height>before.body.height+15);near(after.next.y-before.next.y,after.body.height-before.body.height,'edit reflow',1)
  assert.equal((await get(ids.far)).y,400)
  await c.key('Escape','Escape');await c.key('z','KeyZ',4);await delay(150)
  near((await get(ids.n)).y,before.next.y,'edit undo',.2)
  report.edit={before:before.body.height,after:after.body.height,shift:after.next.y-before.next.y}
  // Re-open details, select body and change its role through the actual control.
  await cmd({type:'setUISettings',patch:{canvasPanel:'details'}});await reload()
  await c.click(box(ids.b));await c.click('[aria-label="Text role"]')
  await c.evaluate('Array.from(document.querySelectorAll("[role=menuitem]")).find(e=>e.textContent.trim()==="Subheading").click()');await delay(300)
  const h=await rect(ids.h),r=await rect(ids.b),n=await rect(ids.n)
  near(r.y-h.y-h.height,21,'role previous gap');near(n.y-r.y-r.height,8,'role next gap')
  report.role={previous:r.y-h.y-h.height,next:n.y-r.y-r.height}
  await c.screenshot(path.join(out,'role-change.png'))
  // Project preference UI: reset changes only A's established runs.
  const other=await read(ids.other)
  await c.key(',','Comma',4);await c.wait('!!document.querySelector("[aria-label=\\"Settings categories\\"]")')
  await c.evaluate('Array.from(document.querySelectorAll("[aria-label=\\"Settings categories\\"] button")).find(b=>b.textContent.trim()==="Typography").click()')
  await c.wait('!!document.querySelector("[aria-label=\\"Spacing project\\"]")')
  await c.evaluate(`(()=>{const el=document.querySelector('[aria-label="Spacing project"]');el.value=${JSON.stringify(ids.p)};el.dispatchEvent(new Event('change',{bubbles:true}))})()`)
  await c.evaluate(`(()=>{const el=document.querySelector('[aria-label="Heading to Subheading gap"]');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(el,'34');el.dispatchEvent(new Event('input',{bubbles:true}))})()`)
  await c.wait(`window.ll3nn.execute({type:'uiSettings'}).typography.projects[${JSON.stringify(ids.p)}]?.vertical?.heading?.subheading===34`)
  const changed=await get(ids.b);near(changed.y-(await get(ids.h)).y-h.height,34,'project profile gap',1)
  await c.evaluate('Array.from(document.querySelectorAll("button")).find(e=>e.textContent.trim()==="Reset project spacing").click()')
  await c.wait(`!window.ll3nn.execute({type:'uiSettings'}).typography.projects[${JSON.stringify(ids.p)}]`)
  near((await get(ids.b)).y-(await get(ids.h)).y-h.height,21,'project reset',1);assert.deepEqual(await read(ids.other),other)
  report.profile={changedGap:changed.y-(await get(ids.h)).y-h.height,resetGap:(await get(ids.b)).y-(await get(ids.h)).y-h.height,otherUnchanged:true}
  assert.equal(c.errors.length,0,JSON.stringify(c.errors))
  fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2));console.log('RHYTHM_NATIVE_VERIFIED '+out+' '+JSON.stringify(report))
 }finally{c.close()}
}
run().catch(e=>{console.error(e);console.error('Evidence '+out);console.error(fs.readFileSync(log,'utf8').split('\n').slice(-12).join('\n'));process.exitCode=1}).finally(async()=>{if(app.exitCode===null&&app.signalCode===null){const exited=once(app,'exit');app.kill();await exited}fs.closeSync(fd)})
