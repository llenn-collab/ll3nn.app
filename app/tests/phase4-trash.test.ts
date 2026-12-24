import {test,expect,vi} from 'vitest'
import {openLibrary} from '../src/core/library'
import {textDocument} from '../src/core/types'
test('unified trash previews exact scope and retains historical copies and other owners',()=>{
 const l=openLibrary(':memory:')
 try{
  const a=l.createWorkspace('Canvas','A'),b=l.createWorkspace('Universe','B'),p=l.add(a.id,{x:0,y:0,width:200},textDocument('original')),q=l.pull(p.id,b.id,p,p.revisionId)
  const commit=l.commitWorkspace(a.id,'Before');l.trash([p.id])
  const entries=l.trashEntries();expect(entries.elements[0].placement.id).toBe(p.id)
  expect(entries.elements[0].placement.deletedAt).toBeGreaterThan(0)
  const stale=l.trashPlan({elements:[p.id],workspaces:[]})
  l.restoreBin([p.id]);expect(()=>l.purgeTrash(stale.scope,stale.token)).toThrow()
  l.trash([p.id]);const plan=l.trashPlan({elements:[p.id],workspaces:[]});expect(plan.elements).toBe(1)
  l.purgeTrash(plan.scope,plan.token);expect(l.trashEntries().elements).toEqual([])
  expect(l.placement(q.id).content).toEqual(textDocument('original'));expect(l.readCommit(commit.id).placements[0].id).toBe(p.id)
  l.trashWorkspace(a.id,l.workspaceTrashImpact(a.id).token)
  const wp=l.trashPlan({elements:[],workspaces:[a.id]});l.purgeTrash(wp.scope,wp.token)
  expect(l.listTrashedWorkspaces()).toEqual([]);expect(()=>l.restoreWorkspace(a.id)).toThrow(/permanent/i)
  expect(l.readCommit(commit.id).placements[0].id).toBe(p.id)
 }finally{l.close()}
})
test('retention is independently opt-in, previewed, exact at expiry, idempotent and protects undated legacy entries',()=>{
 const l=openLibrary(':memory:')
 try{
  const a=l.createWorkspace('Canvas','A'),b=l.createWorkspace('Universe','B'),p=l.add(a.id,{x:0,y:0,width:200}),q=l.add(a.id,{x:300,y:0,width:200}),start=1_000_000_000,day=86400000
  vi.spyOn(Date,'now').mockReturnValue(start)
  l.trash([p.id,q.id]);l.db.prepare('UPDATE placements SET deletedAt=NULL WHERE id=?').run(q.id)
  l.trashWorkspace(b.id,l.workspaceTrashImpact(b.id).token)
  expect(l.expireTrash(start+90*day)).toEqual({elements:0,workspaces:0})
  const preview=l.retentionPreview({elements:7,workspaces:15},start)
  l.setRetention(preview.policy,preview.token,start)
  expect(l.expireTrash(start+7*day-1)).toEqual({elements:0,workspaces:0})
  expect(l.expireTrash(start+7*day)).toEqual({elements:1,workspaces:0})
  expect(l.expireTrash(start+15*day)).toEqual({elements:0,workspaces:1})
  expect(l.expireTrash(start+15*day)).toEqual({elements:0,workspaces:0})
  expect(l.trashEntries().elements.map(e=>e.placement.id)).toEqual([q.id])
 }finally{vi.restoreAllMocks();l.close()}
})
