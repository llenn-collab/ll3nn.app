const {connect}=require('./cdp.cjs')
const assert=require('node:assert/strict')
const fs=require('node:fs')
async function run(){
 const [log,dir]=process.argv.slice(2),c=await connect(log)
 const button=async(text)=>c.evaluate('Array.from(document.querySelectorAll("button")).find(b=>b.textContent.trim()==='+JSON.stringify(text)+').click()')
 try{
  await c.wait('!!document.querySelector(".canvas-viewport")')
  const state=await c.evaluate('window.ll3nn.execute({type:"list"})')
  const v=state.find(w=>w.name==='Video'),u=state.find(w=>w.name==='Psychology'),long=state.find(w=>w.name.startsWith('A particularly'))
  const row=name=>'.workspace-row button[title='+JSON.stringify(name)+']'
  await c.click(row(v.name))
  const pos=await c.point(row(long.name));await c.call('Input.dispatchMouseEvent',{type:'mousePressed',x:pos.x,y:pos.y,button:'right',buttons:2,clickCount:1});await c.call('Input.dispatchMouseEvent',{type:'mouseReleased',x:pos.x,y:pos.y,button:'right',buttons:0,clickCount:1})
  await c.wait('!!document.querySelector("[role=menu]")')
  await c.screenshot(dir+'/a-menu.png');await button('Move to Trash…');await c.wait('!!document.querySelector("[role=alertdialog]")')
  await c.screenshot(dir+'/a-confirm.png');await c.key('Escape','Escape');assert.equal(await c.evaluate('window.ll3nn.execute({type:"listTrashedWorkspaces"}).length'),0)
  await c.evaluate('document.querySelector('+JSON.stringify(row(long.name))+').focus()');await c.key('F10','F10',8);await c.wait('!!document.querySelector("[role=menu]")')
  await button('Move to Trash…');await button('Move to Trash');await c.wait('window.ll3nn.execute({type:"listTrashedWorkspaces"}).length===1')
  assert.equal(await c.evaluate('document.querySelector(".breadcrumb span").textContent'),v.name)
  await c.click('button[aria-label="Workspace Trash"]');await c.wait('!!document.querySelector(".trash-entry")');await c.screenshot(dir+'/a-trash.png');await button('Restore')
  await c.wait('window.ll3nn.execute({type:"listTrashedWorkspaces"}).length===0');await c.key('Escape','Escape')
  await c.click('button[title="Search (⌘K)"]');await c.type('delete canvas video');await c.wait('!!document.querySelector(".palette-results button")');await c.key('Enter','Enter')
  await c.wait('!!document.querySelector("[role=alertdialog]")');await button('Move to Trash')
  await c.wait('window.ll3nn.execute({type:"listTrashedWorkspaces"}).length===1');assert.equal(await c.evaluate('window.ll3nn.execute({type:"listTrashedWorkspaces"})[0].id'),v.id)
  await button('Undo');await c.wait('window.ll3nn.execute({type:"listTrashedWorkspaces"}).length===0')
  await c.evaluate('window.ll3nn.execute({type:"trashWorkspace",id:'+JSON.stringify(u.id)+',token:window.ll3nn.execute({type:"workspaceTrashImpact",id:'+JSON.stringify(u.id)+'}).token})')
  // Test fixture deliberately trashes the source directly to exercise persisted review state on relaunch.
  assert.equal(await c.evaluate('window.ll3nn.execute({type:"proposals",workspaceId:'+JSON.stringify(v.id)+'}).filter(p=>p.paused).length'),2)
  fs.writeFileSync(dir+'/a-ids.json',JSON.stringify({v:v.id,u:u.id}))
  assert.equal(c.errors.length,0,JSON.stringify(c.errors));console.log('A_PACKAGED_TRASH_PASS')
 }finally{c.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
