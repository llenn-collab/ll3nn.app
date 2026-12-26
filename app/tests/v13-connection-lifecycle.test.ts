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
it('Pull from nested group is independent and leaves source graph unchanged',()=>{
 const {l,w,dest,a,b,c}=setup()
 try{
  nested(l,a.id,b.id,c.id);const before=l.readWorkspace(w.id)
  expect(()=>l.pull(a.id,dest.id,{x:0,y:0,width:100},a.revisionId,true)).toThrow(/individual material/)
  const copy=l.pull(a.id,dest.id,{x:0,y:0,width:100},a.revisionId)
  expect(copy).toMatchObject({originId:a.id,groupId:null,groupPath:null,sectionId:null,locked:false})
  const copied=l.readWorkspace(dest.id);expect(copied.placements).toHaveLength(1);expect(copied.connections).toEqual([])
  l.undo(dest.id);expect(l.readWorkspace(dest.id).placements).toEqual([])
  l.redo(dest.id);expect(l.readWorkspace(dest.id)).toEqual(copied)
  expect(l.readWorkspace(w.id)).toEqual(before)
 }finally{l.close()}
})

it('Push of complete nested groups sends only independent material and no connections',()=>{
 const {l,w,dest,a,b,c}=setup()
 try{
  nested(l,a.id,b.id,c.id)
  const before=l.readWorkspace(w.id)
  const [p]=l.push([a.id,b.id,c.id],[dest.id])
  expect(p.changes).toHaveLength(3)
  expect(p.changes.every(c=>c.operation==='upsert'&&c.source.groupId===null&&c.source.groupPath===null&&c.source.sectionId===null)).toBe(true)
  l.accept(p.id,l.review(p.id).token)
  const copied=l.readWorkspace(dest.id)
  expect(copied.placements).toHaveLength(3)
  expect(copied.placements.every(p=>!p.groupId&&!p.groupPath&&!p.sectionId)).toBe(true)
  expect(copied.connections).toEqual([]);expect(l.readWorkspace(w.id)).toEqual(before)
 }finally{l.close()}
})

it('explicit connection-only and mixed transfer requests are rejected atomically',()=>{
 const {l,w,dest,a,b,c}=setup()
 try{
  const g=l.group([a.id,b.id])[0].groupId!
  const edge=l.connect(g,c.id,'typed','group')
  const before=l.readWorkspace(w.id)
  expect(()=>l.push([],[dest.id],{connectionIds:[edge.id]})).toThrow(/material only/)
  expect(()=>l.push([a.id],[dest.id],{disconnectIds:[edge.id]})).toThrow(/material only/)
  expect(l.listProposals(w.id)).toEqual([]);expect(l.readWorkspace(w.id)).toEqual(before)
 }finally{l.close()}
})

it('last-member exit transfers a disappearing section edge atomically and supports undo/redo',()=>{
 const {l,w,a,c}=setup()
 try{
  const s=l.createSection(w.id,'Connected',{x:0,y:0,width:100,height:120},[a.id])
  const edge=l.connect(s.id,c.id,'owner authored','section')
  const before=l.readWorkspace(w.id)
  l.transformSelection([a.id],{x:0,y:0},{x:0,y:0},1,null)
  const after=l.readWorkspace(w.id)
  expect(after.sections).toEqual([])
  expect(after.connections).toMatchObject([{id:edge.id,fromId:a.id,fromKind:'placement',toId:c.id,explanation:'owner authored'}])
  l.undo(w.id);expect(l.readWorkspace(w.id)).toEqual(before)
  l.redo(w.id);expect(l.readWorkspace(w.id)).toEqual(after)
 }finally{l.close()}
})

it('section unwrap transfers to its direct group successor and preserves edge identity through history',()=>{
 const {l,w,a,b,c}=setup()
 try{
  const g=l.group([a.id,b.id])[0].groupId!
  const s=l.createSection(w.id,'Connected',{x:0,y:0,width:250,height:120},[a.id,b.id])
  const e=l.connect(s.id,c.id,'owner authored','section')
  const before=l.readWorkspace(w.id)
  l.deleteSection(s.id)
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
it('conflicting external payloads consolidate deterministically and archive exact originals',()=>{
 const {l,w,a,b,c}=setup()
 try{
  const first=l.connect(a.id,c.id,'first'),second=l.connect(b.id,c.id,'second')
  const before=l.readWorkspace(w.id)
  const [survivor,loser]=[first,second].sort((x,y)=>x.id.localeCompare(y.id))
  const group=l.group([a.id,b.id])[0].groupId
  expect(l.readWorkspace(w.id).connections).toEqual([expect.objectContaining({id:survivor.id,fromKind:'group',fromId:group,explanation:survivor.explanation})])
  expect(l.removedConnections(w.id)).toEqual([loser])
  l.undo(w.id);expect(l.readWorkspace(w.id)).toEqual(before);expect(l.removedConnections(w.id)).toEqual([])
  l.redo(w.id);expect(l.removedConnections(w.id)).toEqual([loser])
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
it('section deletion archives its collective edge and restores the original on undo',()=>{
 const {l,w,a,c}=setup()
 try{
  const s=l.createSection(w.id,'Connected',{x:0,y:0,width:100,height:120},[a.id])
  const e=l.connect(s.id,c.id,'owner authored','section')
  const before=l.readWorkspace(w.id)
  l.deleteSection(s.id,true)
  expect(l.readWorkspace(w.id).sections).toEqual([])
  expect(l.removedConnections(w.id)).toContainEqual(expect.objectContaining({id:e.id,fromKind:'section',fromId:s.id,explanation:e.explanation}))
  l.undo(w.id);expect(l.readWorkspace(w.id)).toEqual(before);expect(l.removedConnections(w.id)).toEqual([])
 }finally{l.close()}
})
it('legacy pending connection proposals stay intact but cannot be accepted or refreshed',()=>{
 const {l,w,dest,a,b,c}=setup()
 try{
  const edge=l.connect(a.id,c.id,'legacy')
  const [p]=l.push([a.id],[dest.id])
  const changes=[...p.changes,{id:'legacy-edge',operation:'connect',source:edge,targetId:null,sourceEndpoints:[a.id,c.id]}]
  l.db.prepare('UPDATE proposals SET changes=? WHERE id=?').run(JSON.stringify(changes),p.id)
  const before=l.readWorkspace(dest.id),r=l.review(p.id)
  expect(r.blocked.join(' ')).toMatch(/material-only/)
  expect(()=>l.accept(p.id,r.token)).toThrow(/material-only/)
  expect(()=>l.updatePush([p.id])).toThrow(/material-only/)
  expect(l.proposal(p.id).changes).toEqual(changes);expect(l.readWorkspace(dest.id)).toEqual(before)
  expect(l.withdraw(p.id).status).toBe('withdrawn')
 }finally{l.close()}
})

it('revised Push does not transmit source membership or connections',()=>{
 const {l,w,dest,a,b,c,d}=setup()
 try{
  l.connect(a.id,d.id,'edge')
  const [p]=l.push([a.id,d.id],[dest.id])
  l.group([a.id,b.id])
  l.updatePush([p.id],{[p.id]:p.version})
  const updated=l.proposal(p.id)
  expect(updated.changes.every(c=>c.operation==='upsert'&&c.source.groupId===null&&c.source.sectionId===null)).toBe(true)
  l.accept(updated.id,l.review(updated.id).token)
  expect(l.readWorkspace(dest.id).connections).toEqual([])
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
it('legacy conflict preview remains rollback-only with automatic consolidation',async()=>{
 const {l,w,a,b,c}=setup()
 try{
  const {execute}=await import('../src/core/commands')
  const e1=l.connect(a.id,c.id,'first');l.connect(b.id,c.id,'second');const before=l.readWorkspace(w.id)
  expect(execute(l,{type:'previewConnectionConflicts',request:{type:'group',ids:[a.id,b.id]}})).toEqual([])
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
it('historical Pull uses one frozen material revision but never copies source membership',()=>{
 const {l,w,dest,a,b,c}=setup()
 try{
  const {edge}=nested(l,a.id,b.id,c.id),commit=l.commitWorkspace(w.id,'Before changes')
  l.removeConnection(edge.id)
  expect(()=>l.pullFromCommit(commit.id,a.id,dest.id,{x:0,y:0,width:100},true)).toThrow(/individual material/)
  l.pullFromCommit(commit.id,a.id,dest.id,{x:0,y:0,width:100})
  const copied=l.readWorkspace(dest.id)
  expect(copied.placements).toMatchObject([{originId:a.id,groupId:null,sectionId:null}]);expect(copied.connections).toEqual([])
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
