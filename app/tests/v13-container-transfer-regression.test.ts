import {describe,expect,it} from 'vitest'
import {openLibrary} from '../src/core/library'
import {textDocument} from '../src/core/types'
const setup=()=>{
 const l=openLibrary(':memory:'),w=l.createWorkspace('Canvas','Transfer')
 const a=l.add(w.id,{x:0,y:0,width:100},textDocument('a'))
 const b=l.add(w.id,{x:113,y:0,width:100},textDocument('b'))
 const c=l.add(w.id,{x:400,y:0,width:100},textDocument('outside'))
 return {l,w,a,b,c}
}
describe('typed endpoint transfer regressions (#21)',()=>{
 it('consolidates section external edges and restores them on undo/redo',()=>{
  const {l,w,a,b,c}=setup()
  try{
   const external=l.connect(a.id,c.id,'external')
   l.connect(a.id,b.id,'internal')
   const s=l.createSection(w.id,'Section',{x:-24,y:-44,width:261,height:180},[a.id,b.id])
   expect(l.readWorkspace(w.id).connections.find(e=>e.id===external.id)).toMatchObject({fromKind:'section',fromId:s.id,toId:c.id,explanation:''})
   expect(l.readWorkspace(w.id).connections.find(e=>e.explanation==='internal')).toMatchObject({fromKind:'placement',fromId:a.id,toId:b.id})
   l.undo(w.id)
   expect(l.readWorkspace(w.id).connections.find(e=>e.id===external.id)).toMatchObject({fromKind:'placement',fromId:a.id,explanation:'external'})
   l.redo(w.id)
   expect(l.readWorkspace(w.id).connections.find(e=>e.id===external.id)).toMatchObject({fromKind:'section',fromId:s.id})
  }finally{l.close()}
 })
 it('fork remaps section and group endpoints with provenance',()=>{
  const {l,w,a,b,c}=setup()
  try{
   const g=l.group([a.id,b.id])[0].groupId!
   const s=l.createSection(w.id,'Section',{x:-24,y:-44,width:261,height:180},[a.id,b.id])
   l.connect(g,c.id,'group','group')
   l.connect(s.id,c.id,'section','section')
   const original=l.readWorkspace(w.id),f=l.forkWorkspace(w.id,'Fork'),view=l.readWorkspace(f.id)
   expect(view.connections).toHaveLength(2)
   const copy=view.placements.find(p=>p.originId===c.id)!
   for(const e of original.connections){
    const next=view.connections.find(c=>c.originId===e.id)!
    expect(next).toMatchObject({fromKind:e.fromKind,toKind:e.toKind,toId:copy.id,explanation:e.explanation})
    expect(next.fromId).not.toBe(e.fromId)
    expect(next.fromId).toBe(e.fromKind==='section'?view.sections![0].id:view.placements.find(p=>p.groupId)?.groupId)
   }
  }finally{l.close()}
 })
 it('portable full-workspace round trip retains collective endpoints and metadata',()=>{
  const {l,w,a,b,c}=setup()
  try{
   const g=l.group([a.id,b.id])[0].groupId!
   const s=l.createSection(w.id,'Section',{x:-24,y:-44,width:261,height:180},[a.id,b.id])
   l.connect(g,c.id,'group','group')
   l.connect(s.id,c.id,'section','section')
   const pkg=l.exportPortable({workspaceIds:[w.id],outside:'preserve'})
   expect(pkg.workspaces[0].connections).toHaveLength(2)
   const imported=l.importPortable(null,pkg,{x:0,y:0},'freeform')
   const view=l.readWorkspace(imported.workspaceIds[0])
   expect(view.connections.map(e=>e.fromKind).sort()).toEqual(['group','section'])
   expect(view.connections.find(e=>e.fromKind==='section')?.fromId).toBe(view.sections![0].id)
   expect(view.connections.find(e=>e.fromKind==='group')?.fromId).toBe(view.placements.find(p=>p.groupId)?.groupId)
  }finally{l.close()}
 })
 it('keeps connected group endpoints on duplicate',()=>{
  const {l,w,a,b,c}=setup()
  try{
   const g=l.group([a.id,b.id])[0].groupId!
   l.connect(g,c.id,'group','group')
   const copies=l.duplicateSelection([a.id,b.id,c.id])
   const copiedGroup=copies.find(p=>p.groupId)!.groupId
   const copiedOutside=copies.find(p=>!p.groupId)!
   expect(l.readWorkspace(w.id).connections).toContainEqual(expect.objectContaining({fromKind:'group',fromId:copiedGroup,toId:copiedOutside.id,explanation:'group'}))
  }finally{l.close()}
 })
 it('includes connected container members in a portable selection',()=>{
  const {l,w,a,b,c}=setup()
  try{
   const g=l.group([a.id,b.id])[0].groupId!
   l.connect(g,c.id,'group','group')
   const pkg=l.exportPortable({workspaceIds:[w.id],placementIds:[c.id],outside:'include'})
   expect(pkg.workspaces[0].placements.map(p=>p.id).sort()).toEqual([a.id,b.id,c.id].sort())
   expect(pkg.workspaces[0].connections).toHaveLength(1)
  }finally{l.close()}
 })
 it('preserves unresolved edges for a selected group on import and re-export',()=>{
  const {l,w,a,b,c}=setup()
  try{
   const g=l.group([a.id,b.id])[0].groupId!
   l.connect(g,c.id,'group','group')
   const pkg=l.exportPortable({workspaceIds:[w.id],placementIds:[a.id,b.id],outside:'preserve'})
   expect(pkg.outsideRefs).toContainEqual(expect.objectContaining({from:g,to:c.id,kind:'edge'}))
   const imported=l.importPortable(null,pkg,{x:0,y:0},'freeform')
   const view=l.readWorkspace(imported.workspaceIds[0])
   const exported=l.exportPortable({workspaceIds:[view.id],outside:'preserve'})
   expect(exported.outsideRefs).toContainEqual(expect.objectContaining({from:view.placements[0].groupId,kind:'edge',label:'group'}))
  }finally{l.close()}
 })
})
