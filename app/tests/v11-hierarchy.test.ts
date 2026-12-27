import {seedLegacyGeometry} from './helpers/legacyGeometry'
import {test,expect,afterEach} from 'vitest'
import {openLibrary} from '../src/core/library'
const zero={x:0,y:0},box={...zero,width:200,height:140}
function setup(){
 const l=openLibrary(':memory:'),w=l.createWorkspace('Canvas','Source').id
 const [a,b,c,d]=seedLegacyGeometry(l,()=>[0,300,600,900].map(x=>l.add(w,{...box,x}).id))
 return {l,w,a,b,c,d}
}
let f:ReturnType<typeof setup>
afterEach(()=>f.l.close())
test('grouping a representative preserves inner identity and positions through undo and redo',()=>{
 const {l,w,a,b,c}=f=setup()
 l.group([a,b]);const inner=l.placement(a).groupId
 l.group([b,c]);const outer=l.placement(c).groupId
 expect(l.placement(a).groupId).toBe(outer)
 l.flags([c],{groupId:null})
 expect(l.placement(b)).toMatchObject({groupId:inner,x:300})
 expect(l.placement(c).groupId).toBeNull()
 l.undo(w);expect(l.placement(a).groupId).toBe(outer)
 l.redo(w);expect(l.placement(a).groupId).toBe(inner)
})
test('independent locks survive group lock, duplication and fork with only internal edges copied',()=>{
 const {l,w,a,b,c,d}=f=setup()
 l.group([a,b]);l.group([a,c]);l.connect(a,c);l.connect(b,d)
 l.flags([a],{locked:true});l.flags([a,b,c],{locked:true})
 expect(()=>l.edit(b,textDocument("changed"))).toThrow(/lock/i)
 l.flags([a,b,c],{locked:false})
 expect(l.placement(a).locked).toBe(true)
 const copies=l.duplicateSelection([b])
 expect(copies).toHaveLength(3);expect(copies.filter(p=>p.locked)).toHaveLength(0)
 expect(l.readWorkspace(w).connections).toHaveLength(3)
 const fork=l.readWorkspace(l.forkWorkspace(w,'Fork').id)
 expect(fork.placements.filter(p=>p.locked)).toHaveLength(1)
 expect(fork.placements.every(p=>!p.groupId||p.groupId!==l.placement(a).groupId)).toBe(true)
})
test('wrap only, grow, contract, remove last on exit, undo and trash',()=>{
 const {l,w,a,b}=f=setup()
 expect(()=>l.createSection(w,'Empty',box,[])).toThrow(/select/i)
 const s=l.createSection(w,'Wrap',box,[a])
 const current=()=>l.readWorkspace(w).sections![0]
 l.transformSelection([b],zero,zero,1,s.id)
 expect(current().width).toBeGreaterThanOrEqual(500)
 l.transformSelection([b],zero,zero,1,null)
 expect(current().width).toBeLessThan(500);expect(l.placement(a).x).toBe(0)
 l.transformSelection([a],zero,zero,1,null);expect(current()).toBeUndefined()
 l.undo(w);expect(current().id).toBe(s.id);expect(l.placement(a).sectionId).toBe(s.id)
 l.trash([a]);expect(current()).toBeUndefined()
})
import {pathOf} from '../src/core/groups'
import {textDocument} from '../src/core/types'
test('explicit member edits wrap independently, group transforms scale contents and offsets',()=>{
 const {l,a,b,w}=f=setup()
 l.group([a,b])
 l.transformSelection([a],zero,zero,1.5,undefined,true)
 expect(l.placement(a)).toMatchObject({width:300,contentScale:1})
 expect(l.placement(b).x).toBe(300)
 l.transformSelection([a],zero,zero,2)
 expect(l.placement(b)).toMatchObject({x:600,width:400,contentScale:2})
 l.undo(w);expect(l.placement(b).x).toBe(300)
 expect(l.duplicateSelection([b],true).map(p=>p.groupId)).toEqual([l.placement(b).groupId])
})
test('Pull and reviewed Push transfer individual material and leave source hierarchy local',()=>{
 const {l,w,a,b,c,d}=f=setup()
 l.group([a,b]);l.group([a,c]);l.connect(a,c);l.connect(a,d)
 const before=l.readWorkspace(w)
 const dest=l.createWorkspace('Canvas','Pull').id,other=l.createWorkspace('Canvas','Push').id
 expect(()=>l.pull(a,dest,box,l.placement(a).revisionId,true)).toThrow(/individual material/)
 l.pull(a,dest,box,l.placement(a).revisionId)
 const [proposal]=l.push([a,b,c],[other])
 l.accept(proposal.id,l.review(proposal.id).token)
 expect(l.readWorkspace(dest).placements).toHaveLength(1)
 expect(l.readWorkspace(other).placements).toHaveLength(3)
 for(const id of [dest,other]){
  const v=l.readWorkspace(id)
  expect(v.placements.every(p=>!p.groupId&&!p.groupPath&&!p.sectionId&&!p.locked)).toBe(true)
  expect(v.connections).toEqual([])
 }
 expect(l.readWorkspace(w)).toEqual(before)
})
test('portable preserves old flat IDs as inner units and validates paths',()=>{
 const {l,w,a,b,c}=f=setup()
 l.db.prepare('UPDATE placements SET groupId=? WHERE id IN (?,?)').run('legacy',a,b)
 l.group([a,c])
 expect(pathOf(l.placement(b))[1].id).toBe('legacy')
 const pkg=l.exportPortable({workspaceIds:[w],outside:'omit'}),id=l.createWorkspace('Canvas','Imported').id
 l.importPortable(id,pkg,zero,'freeform')
 const copy=l.readWorkspace(id).placements.find(p=>p.x===300)!
 expect(pathOf(copy)).toHaveLength(2);expect(pathOf(copy)[1].id).not.toBe('legacy')
 pkg.workspaces[0].placements[0].groupPath='[]'
 expect(()=>l.importPortable(null,pkg,zero,'freeform')).toThrow(/group/i)
})
import {selectionUnit} from '../src/core/groups'
test('selection descends and steps back one level, locked groups stay directly inspectable',()=>{
 const {l,w,a,b,c,d}=f=setup()
 l.group([a,b]);l.group([a,c])
 const v=l.readWorkspace(w).placements,p=l.placement(a),[outer,inner]=pathOf(p)
 expect(selectionUnit(v,p,null)).toEqual([a,b,c])
 expect(selectionUnit(v,p,outer.id)).toEqual([a,b])
 expect(selectionUnit(v,p,inner.id)).toEqual([a])
 expect(selectionUnit(v,l.placement(d),inner.id)).toEqual([d])
 l.flags([a,b,c],{locked:true})
 expect(()=>l.trash([a])).toThrow(/lock/i)
 l.undo(w);l.transformSelection([a],zero,{x:1,y:1},1)
 expect(l.placement(c).x).toBe(601) // Legacy exterior gap 100 -> nearest permitted 89.
 expect(l.placement(c).x-l.placement(a).x).toBe(600)
})
test('nested Section growth uses measured content, collapsed targets reject drop and final exit cascades',()=>{
 const {l,w,a,b}=f=setup()
 const parent=l.createSection(w,'Parent',box,[a]),s=l.createSection(w,'Child',box,[a],parent.id)
 l.updateSection(s.id,{collapsed:true})
 expect(()=>l.transformSelection([b],zero,zero,1,s.id)).toThrow(/expand/i)
 l.updateSection(s.id,{collapsed:false})
 l.transformSelection([b],zero,zero,1,s.id,false,{[b]:800})
 expect(l.readWorkspace(w).sections!.every(s=>s.y+s.height>=800)).toBe(true)
 l.transformSelection([a,b],zero,zero,1,null)
 expect(l.readWorkspace(w).sections).toEqual([])
 l.undo(w);expect(l.readWorkspace(w).sections).toHaveLength(2)
})
test('unlocked copies undo and redo without weakening source locks',()=>{
 const {l,w,a,b}=f=setup()
 l.group([a,b]);l.flags([a],{locked:true});l.flags([a,b],{locked:true})
 const [copy]=l.duplicateSelection([a])
 l.undo(w);expect(l.readWorkspace(w).placements).toHaveLength(4)
 expect(()=>l.trash([a])).toThrow(/lock/i)
 l.redo(w);expect(l.placement(copy.id).locked).toBe(false)
})
test('inner lock protects descendants only and survives an outer lock cycle',()=>{
 const {l,a,b,c}=f=setup()
 l.group([a,b]);l.group([a,c])
 l.flags([a,b],{locked:true})
 expect(l.placement(a).locked).toBe(false)
 expect(pathOf(l.placement(a)).map(g=>g.locked)).toEqual([false,true])
 l.flags([a,b,c],{locked:true});l.flags([a,b,c],{locked:false})
 expect(()=>l.edit(a,textDocument('blocked'))).toThrow(/lock/i)
 l.edit(c,textDocument('allowed'))
 l.flags([a,b],{locked:false});l.edit(a,textDocument('allowed'))
})
test('tidy treats an outer selection as rigid units',()=>{
 const {l,a,b,c}=f=setup()
 l.group([a,b]);l.tidy([a,b,c])
 expect(l.placement(b).x-l.placement(a).x).toBe(300)
 expect(l.placement(a).y).toBe(l.placement(b).y)
})
test('restoring a trashed member cannot bypass a group lock or revive a removed parent',()=>{
 const {l,a,b,c}=f=setup()
 l.group([a,b]);l.group([a,c]);l.trash([a])
 l.flags([b,c],{locked:true})
 expect(()=>l.restoreBin([a])).toThrow(/lock/i)
 l.flags([b,c],{locked:false})
 l.flags([b,c],{groupId:null})
 l.restoreBin([a])
 expect(l.placement(a).groupId).toBe(l.placement(b).groupId)
 expect(pathOf(l.placement(a))).toHaveLength(1)
})
test('a direct member exits its group and target growth ignores unrelated overflow',()=>{
 const {l,w,a,b,c}=f=setup()
 l.group([a,b])
 const s=l.createSection(w,'Source',box,[a,b])
 const target=l.createSection(w,'Target',{...box,x:400},[c])
 l.transformSelection([a],zero,{x:1,y:0},1,target.id,true)
 expect(l.placement(a).sectionId).toBe(target.id)
 expect(l.placement(a).groupId).toBeNull()
 expect(l.placement(b).sectionId).toBe(s.id)
 // The existing frame ends at x=600; the incoming left edge is x=1-24.
 // The unrelated overflow (c ends at x=800) must not expand the target.
 const grown=l.readWorkspace(w).sections!.find(q=>q.id===target.id)!
 expect(grown.x).toBe(-23)
 expect(grown.x+grown.width).toBe(600)
 expect(l.placement(c).x).toBe(600)
})
test('member-only push stays ungrouped and copies no edge even after proposal refresh',()=>{
 const {l,a,b}=f=setup()
 l.group([a,b]);l.connect(a,b)
 const id=l.createWorkspace('Canvas','Member').id
 const [p]=l.push([a],[id])
 l.updatePush([p.id])
 l.accept(p.id,l.review(p.id).token)
 expect(l.readWorkspace(id).placements.map(p=>p.groupId)).toEqual([null])
 expect(l.readWorkspace(id).connections).toEqual([])
})
