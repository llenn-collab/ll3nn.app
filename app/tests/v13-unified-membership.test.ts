import {expect,it} from 'vitest'
import {openLibrary} from '../src/core/library'
import {execute} from '../src/core/commands'
import {pathOf} from '../src/core/groups'
import {createConnectionGraph,edgeEndpoints} from '../src/core/connectionGraph'
import {membershipDropTarget} from '../src/ui/spatial'
const zero={x:0,y:0},box={...zero,width:100}
const setup=()=>{const l=openLibrary(':memory:'),w=l.createWorkspace('Canvas','Membership'),[a,b,c,d]=[0,130,260,520].map(x=>l.add(w.id,{x,y:100,width:100}));return {l,w,a,b,c,d}}
it('typed group entry, direct exit and cross-section group moves share one graph transition',()=>{
 const {l,w,a,b,c,d}=setup()
 try{
  const group=l.group([a.id,b.id])[0].groupId!
  const e=l.connect(c.id,d.id,'crossing')
  const move=(ids:string[],target:{kind:'group'|'section';id:string}|null)=>execute(l,{type:'transformSelection',ids,anchor:zero,delta:zero,scale:1,exact:true,membershipTarget:target})
  const before=l.readWorkspace(w.id)
  move([c.id],{kind:'group',id:group})
  expect(l.placement(c.id).groupId).toBe(group)
  expect(l.readWorkspace(w.id).connections).toMatchObject([{id:e.id,fromKind:'group',fromId:group,toId:d.id}])
  l.undo(w.id);expect(l.readWorkspace(w.id)).toEqual(before)
  l.redo(w.id)
  move([a.id],null);expect(l.placement(a.id).groupId).toBeNull();expect(l.placement(b.id).groupId).toBe(group)
  const section=l.createSection(w.id,'Target',{x:500,y:60,width:160,height:160},[d.id])
  move([b.id,c.id],{kind:'section',id:section.id})
  expect(l.placement(b.id)).toMatchObject({sectionId:section.id,groupId:group})
  const view=l.readWorkspace(w.id),graph=createConnectionGraph(view)
  expect(view.connections.every(e=>edgeEndpoints(e).every(graph.has))).toBe(true)
 }finally{l.close()}
})
it('nested last-member exits inherit one edge and rollback on a locked external owner',()=>{
 const {l,w,a,b,c}=setup()
 try{
  const parent=l.createSection(w.id,'Parent',{x:-24,y:56,width:180,height:160},[a.id])
  const child=l.createSection(w.id,'Child',{x:-24,y:56,width:180,height:160},[a.id],parent.id)
  const edge=l.connect(parent.id,c.id,'keep','section')
  l.flags([c.id],{locked:true})
  const before=l.readWorkspace(w.id)
  const leave=()=>execute(l,{type:'transformSelection',ids:[a.id],anchor:zero,delta:{x:200,y:0},scale:1,exact:true,membershipTarget:null})
  expect(leave).toThrow(/lock/i);expect(l.readWorkspace(w.id)).toEqual(before)
  l.flags([c.id],{locked:false})
  const unlocked=l.readWorkspace(w.id);leave()
  expect(l.readWorkspace(w.id).sections).toEqual([])
  expect(l.readWorkspace(w.id).connections).toMatchObject([{id:edge.id,fromKind:'placement',fromId:a.id,toId:c.id}])
  l.undo(w.id);expect(l.readWorkspace(w.id)).toEqual(unlocked)
 }finally{l.close()}
})
it('hit testing chooses deepest available group, excludes the moving whole group and is zoom independent',()=>{
 const {l,w,a,b,c}=setup()
 try{
  const group=l.group([a.id,b.id])[0].groupId!,view=l.readWorkspace(w.id),heights={[a.id]:48,[b.id]:48,[c.id]:48}
  for(const scale of [.5,1,2]){
   const camera={...zero,scale},point={x:150*scale,y:120*scale}
   expect(membershipDropTarget(view,point,{left:0,top:0},camera,[c.id],heights)).toEqual({kind:'group',id:group})
   expect(membershipDropTarget(view,point,{left:0,top:0},camera,[a.id,b.id],heights)).toBeNull()
  }
 }finally{l.close()}
})
it('existing destination membership and connections survive material-only revision Push',()=>{
 const {l,w,a,b,c}=setup()
 try{
  const dest=l.createWorkspace('Universe','Destination'),q=l.pull(a.id,dest.id,box,a.revisionId),r=l.add(dest.id,{x:200,y:0,width:100})
  const group=l.group([q.id,r.id])[0].groupId!
  const s=l.createSection(dest.id,'Destination owner',{x:0,y:0,width:350,height:200},[q.id,r.id])
  const other=l.add(dest.id,{x:500,y:0,width:100}),edge=l.connect(s.id,other.id,'destination only','section')
  l.group([a.id,b.id]);l.connect(a.id,c.id,'source only')
  const doc={type:'doc' as const,content:[{type:'paragraph',content:[{type:'text',text:'revision'}]}]}
  l.edit(a.id,doc);const [p]=l.push([a.id],[dest.id]);l.accept(p.id,l.review(p.id).token)
  expect(l.placement(q.id)).toMatchObject({groupId:group,sectionId:s.id,content:doc,x:q.x,y:q.y})
  expect(l.readWorkspace(dest.id).connections).toEqual([edge])
 }finally{l.close()}
})
it('whole-group Trash and restore retain dormant edges; purge cannot strand their typed endpoints',()=>{
 const {l,w,a,b,c}=setup()
 try{
  const group=l.group([a.id,b.id])[0].groupId!,e=l.connect(group,c.id,'recoverable','group')
  l.trash([a.id,b.id]);expect(l.readWorkspace(w.id).connections).toEqual([])
  l.restoreBin([a.id,b.id]);expect(l.readWorkspace(w.id).connections).toEqual([e])
  l.trash([a.id,b.id]);l.clearBin(w.id)
  expect(l.db.prepare('SELECT count(*) n FROM connections WHERE id=?').get(e.id)).toEqual({n:0})
  expect(l.removedConnections(w.id)).toContainEqual(e)
 }finally{l.close()}
})
