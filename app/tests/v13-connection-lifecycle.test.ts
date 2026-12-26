import {expect,it} from 'vitest'
import {openLibrary} from '../src/core/library'
import {pathOf} from '../src/core/groups'
import {defaultUISettings} from '../src/core/preferences'
const setup=()=>{
 const l=openLibrary(':memory:')
 l.setSetting('uiSettings',{...defaultUISettings,fibonacciSpacing:false})
 const w=l.createWorkspace('Canvas','Source'),dest=l.createWorkspace('Canvas','Destination')
 const [a,b,c,d]=[0,113,226,339].map(x=>l.add(w.id,{x,y:0,width:100}))
 return {l,w,dest,a,b,c,d}
}
const nested=(l:ReturnType<typeof openLibrary>,a:string,b:string,c:string)=>{
 const inner=l.group([a,b])[0].groupId!
 const edge=l.connect(inner,c,'nested connection','group')
 l.styleConnection(edge.id,{label:'nested label',direction:'forward',fromAnchor:'right',toAnchor:'left',route:'straight'})
 const outer=l.group([a,c])[0].groupId!
 return {inner,outer,edge:l.readWorkspace(l.placement(a).workspaceId).connections.find(e=>e.id===edge.id)!}
}
it('whole-group Pull remaps nested typed edges, metadata and origin',()=>{
 const {l,w,dest,a,b,c}=setup()
 try{
  const {inner,edge}=nested(l,a.id,b.id,c.id),source=l.readWorkspace(w.id)
  l.pull(a.id,dest.id,{x:0,y:0,width:100},a.revisionId,true)
  const copied=l.readWorkspace(dest.id),copyA=copied.placements.find(p=>p.originId===a.id)!,copyC=copied.placements.find(p=>p.originId===c.id)!
  const mapped=pathOf(copyA)[1].id
  expect(mapped).not.toBe(inner)
  expect(copied.connections).toEqual([expect.objectContaining({...edge,id:expect.any(String),workspaceId:dest.id,fromId:mapped,toId:copyC.id,originId:edge.id})])
  l.undo(dest.id);expect(l.readWorkspace(dest.id).placements).toHaveLength(0)
  l.redo(dest.id);expect(l.readWorkspace(dest.id)).toEqual(copied)
  expect(l.readWorkspace(w.id)).toEqual(source)
 }finally{l.close()}
})
it('Push automatically includes typed internal edges of complete selected groups',()=>{
 const {l,w,dest,a,b,c}=setup()
 try{
  const {edge}=nested(l,a.id,b.id,c.id)
  const [p]=l.push([a.id,b.id,c.id],[dest.id])
  expect(p.changes).toContainEqual(expect.objectContaining({operation:'connect',source:expect.objectContaining({id:edge.id,fromKind:'group'})}))
  l.accept(p.id,l.review(p.id).token)
  const copied=l.readWorkspace(dest.id),copyA=copied.placements.find(p=>p.originId===a.id)!,copyC=copied.placements.find(p=>p.originId===c.id)!
  expect(copied.connections).toContainEqual(expect.objectContaining({fromKind:'group',fromId:pathOf(copyA)[1].id,toId:copyC.id,originId:edge.id,label:'nested label'}))
 }finally{l.close()}
})
it('an explicit typed Push resolves already transferred group and section owners by member lineage',()=>{
 const {l,w,dest,a,b,c}=setup()
 try{
  const g=l.group([a.id,b.id])[0].groupId!
  const s=l.createSection(w.id,'Source section',{x:200,y:0,width:120,height:120},[c.id])
  const q=l.pull(a.id,dest.id,{x:0,y:0,width:100},a.revisionId,true)
  const r=l.pull(c.id,dest.id,{x:226,y:0,width:100},c.revisionId)
  const targetSection=l.createSection(dest.id,'Destination section',{x:200,y:0,width:120,height:120},[r.id])
  const edge=l.connect(g,s.id,'typed','group','section')
  const [p]=l.push([],[dest.id],{connectionIds:[edge.id]})
  l.accept(p.id,l.review(p.id).token)
  expect(l.readWorkspace(dest.id).connections).toContainEqual(expect.objectContaining({fromKind:'group',fromId:q.groupId,toKind:'section',toId:targetSection.id,originId:edge.id,explanation:'typed'}))
 }finally{l.close()}
})
it('connected section cannot silently disappear when its last member leaves',()=>{
 const {l,w,a,c}=setup()
 try{
  const s=l.createSection(w.id,'Connected',{x:0,y:0,width:100,height:120},[a.id])
  l.connect(s.id,c.id,'owner authored','section')
  const before=l.readWorkspace(w.id)
  expect(()=>l.transformSelection([a.id],{x:0,y:0},{x:0,y:0},1,null)).toThrow(/connection/i)
  expect(l.readWorkspace(w.id)).toEqual(before)
 }finally{l.close()}
})
it('section unwrap requires an explicit typed inheritor and preserves edge identity through history',()=>{
 const {l,w,a,b,c}=setup()
 try{
  const g=l.group([a.id,b.id])[0].groupId!
  const s=l.createSection(w.id,'Connected',{x:0,y:0,width:250,height:120},[a.id,b.id])
  const e=l.connect(s.id,c.id,'owner authored','section')
  const before=l.readWorkspace(w.id)
  expect(()=>l.deleteSection(s.id)).toThrow(/inherit/i)
  expect(l.readWorkspace(w.id)).toEqual(before)
  l.deleteSection(s.id,false,{[e.id]:{kind:'group',id:g}})
  const after=l.readWorkspace(w.id)
  expect(after.sections).toEqual([])
  expect(after.connections).toEqual([expect.objectContaining({id:e.id,fromKind:'group',fromId:g,explanation:'owner authored'})])
  l.undo(w.id);expect(l.readWorkspace(w.id)).toEqual(before)
  l.redo(w.id);expect(l.readWorkspace(w.id)).toEqual(after)
 }finally{l.close()}
})
it('entering an existing section projects the new crossing but preserves internal links',()=>{
 const {l,w,a,b,c,d}=setup()
 try{
  const s=l.createSection(w.id,'Section',{x:0,y:0,width:250,height:120},[a.id])
  const crossing=l.connect(b.id,c.id,'crossing'),internal=l.connect(b.id,a.id,'internal')
  l.transformSelection([b.id],{x:b.x,y:0},{x:0,y:0},1,s.id)
  const view=l.readWorkspace(w.id)
  expect(view.connections.find(e=>e.id===crossing.id)).toMatchObject({fromKind:'section',fromId:s.id,toId:c.id})
  expect(view.connections.find(e=>e.id===internal.id)).toMatchObject({fromKind:'placement',fromId:b.id,toId:a.id})
 }finally{l.close()}
})
it('nested ungroup removes one selected level, not its enclosing group',()=>{
 const {l,w,a,b,c,d}=setup()
 try{
  const {inner,outer,edge}=nested(l,a.id,b.id,c.id)
  l.ungroup([a.id,b.id],a.id)
  expect(pathOf(l.placement(a.id)).map(g=>g.id)).toEqual([outer])
  expect(pathOf(l.placement(c.id)).map(g=>g.id)).toEqual([outer])
  expect(l.readWorkspace(w.id).connections.find(e=>e.id===edge.id)).toMatchObject({fromKind:'placement',fromId:a.id})
 }finally{l.close()}
})
it('ungroup never bypasses locked group protection',()=>{
 const {l,w,a,b}=setup()
 try{
  l.group([a.id,b.id]);l.flags([a.id,b.id],{locked:true})
  const before=l.readWorkspace(w.id)
  expect(()=>l.ungroup([a.id,b.id])).toThrow(/lock/i)
  expect(l.readWorkspace(w.id)).toEqual(before)
 }finally{l.close()}
})
it('conflicting external payloads require explicit owner choice; archives retain exact originals',async()=>{
 const {l,w,a,b,c}=setup()
 try{
  const first=l.connect(a.id,c.id,'first'),second=l.connect(b.id,c.id,'second')
  const before=l.readWorkspace(w.id)
  expect(()=>l.group([a.id,b.id])).toThrow(/review.*connection|connection.*review/i)
  expect(l.readWorkspace(w.id)).toEqual(before)
  const {connectionFingerprint}=await import('../src/core/connectionGraph')
  const group=l.group([a.id,b.id],[{survivorId:second.id,expected:Object.fromEntries(before.connections.map(e=>[e.id,connectionFingerprint(e)]))}])[0].groupId
  expect(l.readWorkspace(w.id).connections).toEqual([expect.objectContaining({id:second.id,fromKind:'group',fromId:group,explanation:'second'})])
  expect(l.removedConnections(w.id)).toContainEqual(expect.objectContaining({id:first.id,fromId:a.id,fromKind:'placement',explanation:'first'}))
  l.undo(w.id);expect(l.readWorkspace(w.id)).toEqual(before);expect(l.removedConnections(w.id)).toEqual([])
  l.redo(w.id);expect(l.removedConnections(w.id)).toHaveLength(1)
 }finally{l.close()}
})
it('duplicate consolidation archives the original and rejects stale merge choices',async()=>{
 const {l,w,a,b,c}=setup()
 try{
  const first=l.connect(a.id,c.id,'same'),second=l.connect(b.id,c.id,'same')
  const before=l.readWorkspace(w.id)
  l.group([a.id,b.id])
  expect(l.readWorkspace(w.id).connections).toHaveLength(1)
  expect(l.removedConnections(w.id)).toHaveLength(1)
  const lost=l.removedConnections(w.id)[0]
  expect(before.connections).toContainEqual(lost)
  l.undo(w.id);expect(l.readWorkspace(w.id)).toEqual(before);expect(l.removedConnections(w.id)).toEqual([])
  l.editConnection(second.id,'different')
  const {connectionFingerprint}=await import('../src/core/connectionGraph')
  expect(()=>l.group([a.id,b.id],[{survivorId:first.id,expected:Object.fromEntries(before.connections.map(e=>[e.id,connectionFingerprint(e)]))}])).toThrow(/changed|review/i)
 }finally{l.close()}
})
it('section deletion archives each explicitly chosen edge and restores the original on undo',()=>{
 const {l,w,a,c}=setup()
 try{
  const s=l.createSection(w.id,'Connected',{x:0,y:0,width:100,height:120},[a.id])
  const e=l.connect(s.id,c.id,'owner authored','section')
  const before=l.readWorkspace(w.id)
  expect(()=>l.deleteSection(s.id,true)).toThrow(/inherit|archive/i)
  l.deleteSection(s.id,true,{[e.id]:null})
  expect(l.readWorkspace(w.id).sections).toEqual([])
  expect(l.removedConnections(w.id)).toContainEqual(expect.objectContaining({id:e.id,fromKind:'section',fromId:s.id,explanation:e.explanation}))
  l.undo(w.id);expect(l.readWorkspace(w.id)).toEqual(before);expect(l.removedConnections(w.id)).toEqual([])
 }finally{l.close()}
})
it('an approved edge cannot silently rebind to changed destination membership',()=>{
 const {l,w,dest,a,b,c,d}=setup()
 try{
  const g=l.group([a.id,b.id])[0].groupId!,copy=l.pull(a.id,dest.id,{x:0,y:0,width:100},a.revisionId,true)
  l.pull(c.id,dest.id,{x:226,y:0,width:100},c.revisionId)
  const edge=l.connect(g,c.id,'typed','group')
  const [p]=l.push([],[dest.id],{connectionIds:[edge.id]})
  const token=l.review(p.id).token
  const extra=l.pull(d.id,dest.id,{x:339,y:0,width:100},d.revisionId)
  l.group([copy.id,extra.id])
  expect(l.review(p.id).token).not.toBe(token)
  expect(()=>l.accept(p.id,token)).toThrow(/review changed/i)
  expect(l.proposal(p.id).status).toBe('pending')
 }finally{l.close()}
})
it('a revised Push refreshes its typed owner snapshots after a structural change',()=>{
 const {l,w,dest,a,b,c,d}=setup()
 try{
  const edge=l.connect(a.id,d.id,'edge')
  const [p]=l.push([a.id,d.id],[dest.id],{connectionIds:[edge.id]})
  const group=l.group([a.id,b.id])[0].groupId!
  l.updatePush([p.id],{[p.id]:p.version})
  const updated=l.proposal(p.id)
  const change=updated.changes.find(c=>c.operation==='connect')!
  expect(change).toMatchObject({source:{fromKind:'group',fromId:group},sourceEndpoints:[group,d.id],sourceOwners:[expect.objectContaining({endpoint:{kind:'group',id:group}}),expect.objectContaining({endpoint:{kind:'placement',id:d.id}})]})
 }finally{l.close()}
})
it('a locked external endpoint prevents structural retargeting without partial mutation',()=>{
 const {l,w,a,b,c}=setup()
 try{
  l.connect(a.id,c.id,'protected');l.flags([c.id],{locked:true})
  const before=l.readWorkspace(w.id)
  expect(()=>l.group([a.id,b.id])).toThrow(/lock/i)
  expect(l.readWorkspace(w.id)).toEqual(before)
 }finally{l.close()}
})
it('command preview exposes the conflicting originals without writing history or geometry',async()=>{
 const {l,w,a,b,c}=setup()
 try{
  const {execute}=await import('../src/core/commands')
  const e1=l.connect(a.id,c.id,'first'),e2=l.connect(b.id,c.id,'second'),before=l.readWorkspace(w.id)
  const conflicts=execute(l,{type:'previewConnectionConflicts',request:{type:'group',ids:[a.id,b.id]}})
  expect(conflicts.flat().map(e=>e.id).sort()).toEqual([e1.id,e2.id].sort())
  expect(l.readWorkspace(w.id)).toEqual(before)
  expect(l.removedConnections(w.id)).toEqual([])
  l.undo(w.id);expect(l.readWorkspace(w.id).connections.map(e=>e.id)).toEqual([e1.id])
 }finally{l.close()}
})
it('ungroup accepts per-edge typed direct successors and keeps distinct metadata',()=>{
 const {l,w,a,b,c,d}=setup()
 try{
  const inner=l.group([a.id,b.id])[0].groupId!
  const outer=l.group([a.id,c.id])[0].groupId!
  const first=l.connect(outer,d.id,'first','group'),second=l.connect(d.id,outer,'second','placement','group')
  const before=l.readWorkspace(w.id)
  expect(()=>l.ungroup([a.id,b.id,c.id],undefined,{[first.id]:{kind:'placement',id:a.id},[second.id]:{kind:'placement',id:c.id}})).toThrow(/direct/i)
  expect(l.readWorkspace(w.id)).toEqual(before)
  l.ungroup([a.id,b.id,c.id],undefined,{[first.id]:{kind:'group',id:inner},[second.id]:{kind:'placement',id:c.id}})
  const after=l.readWorkspace(w.id)
  expect(after.connections).toContainEqual(expect.objectContaining({id:first.id,fromKind:'group',fromId:inner,explanation:'first'}))
  expect(after.connections).toContainEqual(expect.objectContaining({id:second.id,toKind:'placement',toId:c.id,explanation:'second'}))
  l.undo(w.id);expect(l.readWorkspace(w.id)).toEqual(before)
 }finally{l.close()}
})
it('historical group Pull uses the frozen graph even after live membership changes',()=>{
 const {l,w,dest,a,b,c}=setup()
 try{
  const {edge}=nested(l,a.id,b.id,c.id),commit=l.commitWorkspace(w.id,'Before changes')
  l.removeConnection(edge.id)
  l.pullFromCommit(commit.id,a.id,dest.id,{x:0,y:0,width:100},true)
  const copied=l.readWorkspace(dest.id),copyA=copied.placements.find(p=>p.originId===a.id)!,copyC=copied.placements.find(p=>p.originId===c.id)!
  expect(copied.placements).toHaveLength(3)
  expect(copied.connections).toContainEqual(expect.objectContaining({fromKind:'group',fromId:pathOf(copyA)[1].id,toId:copyC.id,originId:edge.id,label:'nested label'}))
  l.undo(dest.id);expect(l.readWorkspace(dest.id).placements).toHaveLength(0)
  l.redo(dest.id);expect(l.readWorkspace(dest.id)).toEqual(copied)
 }finally{l.close()}
})
it('partial collective portable export cannot fabricate a live edge for an incomplete group',()=>{
 const {l,w,a,b,c}=setup()
 try{
  const group=l.group([a.id,b.id])[0].groupId!
  l.connect(group,c.id,'collective meaning','group')
  expect(()=>l.exportPortable({workspaceIds:[w.id],placementIds:[a.id,c.id],outside:'preserve'})).toThrow(/complete|partial/i)
  const included=l.exportPortable({workspaceIds:[w.id],placementIds:[a.id,c.id],outside:'include'})
  expect(included.workspaces[0].placements).toHaveLength(3)
  expect(included.workspaces[0].connections).toHaveLength(1)
 }finally{l.close()}
})
it('merges reviewed fields only from the same conflict and undoes the result',async()=>{
 const {l,w,a,b,c}=setup()
 try{
  const first=l.connect(a.id,c.id,'first'),second=l.connect(b.id,c.id,'second')
  l.styleConnection(first.id,{direction:'both',route:'straight',fromAnchor:'right',toAnchor:'left'})
  l.styleConnection(second.id,{label:'Keep me'})
  const before=l.readWorkspace(w.id)
  const {connectionFingerprint}=await import('../src/core/connectionGraph')
  const decision={survivorId:second.id,expected:Object.fromEntries(before.connections.map(e=>[e.id,connectionFingerprint(e)]))}
  expect(()=>l.group([a.id,b.id],[{...decision,sources:{explanation:'unknown'}}])).toThrow(/field source/)
  expect(l.readWorkspace(w.id)).toEqual(before)
  expect(()=>l.group([a.id,b.id],[{...decision,sources:{originId:first.id} as never}])).toThrow(/field source/)
  expect(l.readWorkspace(w.id)).toEqual(before)
  expect(l.removedConnections(w.id)).toEqual([])
  l.group([a.id,b.id],[{...decision,sources:{explanation:first.id,direction:first.id,route:first.id,fromAnchor:first.id,toAnchor:first.id}}])
  const after=l.readWorkspace(w.id),archived=l.removedConnections(w.id)
  expect(after.connections).toMatchObject([{id:second.id,label:'Keep me',explanation:'first',direction:'both',route:'straight',fromAnchor:'right',toAnchor:'left'}])
  expect(archived).toEqual(before.connections.filter(e=>e.id===first.id))
  l.undo(w.id);expect(l.readWorkspace(w.id)).toEqual(before);expect(l.removedConnections(w.id)).toEqual([])
  l.redo(w.id);expect(l.readWorkspace(w.id)).toEqual(after);expect(l.removedConnections(w.id)).toEqual(archived)
 }finally{l.close()}
})

it('reviewed field selection also updates a stationary surviving section edge',async()=>{
 const {l,w,a,b,c}=setup()
 try{
  const section=l.createSection(w.id,'Existing section',{x:0,y:0,width:250,height:120},[a.id])
  const stationary=l.connect(section.id,c.id,'stationary','section'),incoming=l.connect(b.id,c.id,'incoming')
  l.styleConnection(stationary.id,{label:'Existing label'})
  const before=l.readWorkspace(w.id),{connectionFingerprint}=await import('../src/core/connectionGraph')
  const decision={survivorId:stationary.id,expected:Object.fromEntries(before.connections.map(e=>[e.id,connectionFingerprint(e)])),sources:{explanation:incoming.id}}
  l.transformSelection([b.id],{x:b.x,y:b.y},{x:0,y:0},1,section.id,undefined,undefined,undefined,undefined,[decision])
  const after=l.readWorkspace(w.id)
  expect(after.connections).toMatchObject([{id:stationary.id,fromId:section.id,fromKind:'section',label:'Existing label',explanation:'incoming'}])
  expect(l.removedConnections(w.id)).toEqual(before.connections.filter(e=>e.id===incoming.id))
  l.undo(w.id);expect(l.readWorkspace(w.id)).toEqual(before)
  l.redo(w.id);expect(l.readWorkspace(w.id)).toEqual(after)
 }finally{l.close()}
})
