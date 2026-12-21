import {test,expect} from 'vitest'
import {openLibrary} from '../src/core/library'
import {textDocument} from '../src/core/types'
test('workspace trash is recoverable and pauses cross-workspace reviews without deleting material',()=>{
 const l=openLibrary(':memory:'),a=l.createWorkspace('Universe','Duplicate'),b=l.createWorkspace('Canvas','Duplicate')
 const g={x:10,y:20,width:200},p=l.add(a.id,g,textDocument('original')),q=l.pull(p.id,b.id,g,p.revisionId)
 l.edit(q.id,textDocument('draft'));const [r]=l.push([q.id],[a.id]);const [dep]=l.push([q.id],[a.id],{dependencies:{[a.id]:[r.id]}})
 const fork=l.forkWorkspace(a.id,'Fork'),commit=l.commitWorkspace(a.id,'Before trash'),old=l.review(r.id)
 l.setSetting('activeWorkspace',a.id)
 const impact=l.workspaceTrashImpact(a.id);expect(impact.placements).toBe(1);expect(impact.pendingReviews).toBe(2)
 l.trashWorkspace(a.id,impact.token);l.trashWorkspace(a.id,impact.token)
 expect(l.listWorkspaces().map(x=>x.id)).not.toContain(a.id);expect(l.listTrashedWorkspaces()[0].id).toBe(a.id)
 expect(l.getSetting('activeWorkspace',null)).not.toBe(a.id);expect(l.placement(q.id).content).toEqual(textDocument('draft'))
 expect(l.readWorkspace(fork.id).forkOf).toBe(a.id);expect(l.search('original').flatMap(x=>x.locations).some(p=>p.workspaceId===a.id)).toBe(false)
 expect(()=>l.edit(p.id,textDocument('bad'))).toThrow(/Trash/);expect(()=>l.undo(a.id)).toThrow(/Trash/)
 expect(l.review(r.id).blocked.join(' ')).toMatch(/Trash/);expect(()=>l.accept(r.id,old.token)).toThrow();expect(()=>l.updatePush([r.id])).toThrow()
 l.trashWorkspace(b.id,l.workspaceTrashImpact(b.id).token);l.restoreWorkspace(a.id);expect(l.review(r.id).blocked.join(' ')).toMatch(/Trash/)
 l.restoreWorkspace(b.id);l.restoreWorkspace(b.id);expect(l.review(r.id).blocked).toEqual([]);expect(l.review(dep.id).blocked.length).toBeGreaterThan(0)
 expect(l.readWorkspace(a.id).placements[0].id).toBe(p.id);expect(l.readCommit(commit.id).placements[0].id).toBe(p.id)
 expect(l.listTrashedWorkspaces()).toEqual([]);expect(l.listWorkspaces().length).toBe(3);l.close()
})
test('impact token rechecks data and failed transaction cannot partially trash a workspace',()=>{
 const l=openLibrary(':memory:'),a=l.createWorkspace('Canvas','Last')
 const stale=l.workspaceTrashImpact(a.id);l.add(a.id,{x:0,y:0,width:200},textDocument('new'))
 expect(()=>l.trashWorkspace(a.id,stale.token)).toThrow(/changed/i)
 l.setSetting('activeWorkspace',a.id)
 l.db.exec("CREATE TRIGGER fail_trash BEFORE UPDATE ON metadata WHEN NEW.key='activeWorkspace' BEGIN SELECT RAISE(ABORT,'injected'); END")
 expect(()=>l.trashWorkspace(a.id,l.workspaceTrashImpact(a.id).token)).toThrow('injected');expect(l.listWorkspaces().length).toBe(1)
 l.db.exec('DROP TRIGGER fail_trash');l.trashWorkspace(a.id,l.workspaceTrashImpact(a.id).token);expect(l.listWorkspaces()).toEqual([]);expect(l.getSetting('activeWorkspace','x')).toBeNull();l.restoreWorkspace(a.id);expect(l.readWorkspace(a.id).placements.length).toBe(1);l.close()
})

test('old review token is invalid after trash and restore, even without text changes',()=>{
 const l=openLibrary(':memory:'),a=l.createWorkspace('Universe','A'),b=l.createWorkspace('Canvas','B'),p=l.add(a.id,{x:0,y:0,width:200},textDocument('original'))
 const [r]=l.push([p.id],[b.id]),old=l.review(r.id)
 l.trashWorkspace(a.id,l.workspaceTrashImpact(a.id).token)
 l.restoreWorkspace(a.id)
 expect(()=>l.accept(r.id,old.token)).toThrow(/changed/i)
 l.accept(r.id,l.review(r.id).token);expect(l.readWorkspace(b.id).placements).toHaveLength(1);l.close()
})
