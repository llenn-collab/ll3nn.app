import {test,expect} from 'vitest'
import {openLibrary} from '../src/core/library'
import {textDocument} from '../src/core/types'
import {validateRendererCommand} from '../src/core/commandBoundary'
import {execute} from '../src/core/commands'
import {pathOf} from '../src/core/groups'
test('nested duplicate commits independent content and typed edges, preserves enclosing context, undo/redo',()=>{
 const l=openLibrary(':memory:')
 try{
  const w=l.createWorkspace('Canvas','Duplicate fixture'),a=l.add(w.id,{x:80,y:120,width:100},textDocument('alpha')),b=l.add(w.id,{x:200,y:120,width:100},textDocument('beta')),c=l.add(w.id,{x:350,y:120,width:100},textDocument('gamma')),z=l.add(w.id,{x:900,y:120,width:100},textDocument('outside'))
  l.setTextRole([a.id],{role:'heading'})
  const parent=l.createSection(w.id,'Parent',{x:0,y:0,width:600,height:400},[a.id,b.id,c.id])
  l.group([a.id,b.id])
  const child=l.createSection(w.id,'Child',{x:30,y:60,width:300,height:240},[a.id,b.id],parent.id)
  const group=l.placement(a.id).groupId!
  l.connect(a.id,b.id,'internal')
  l.connect(child.id,c.id,'typed','section')
  l.connect(parent.id,z.id,'external','section')
  l.flags([a.id,b.id],{locked:true});l.updateSection(child.id,{locked:true});l.updateSection(parent.id,{locked:true})
  const before=l.readWorkspace(w.id)
  const result=execute(l,{type:'duplicateTargets',targets:[{kind:'section',id:parent.id}]})
  expect(result.placements).toHaveLength(3);expect(result.sectionIds).toHaveLength(1)
  const after=l.readWorkspace(w.id),root=after.sections!.find(s=>s.id===result.sectionIds[0])!,nested=after.sections!.find(s=>s.parentId===root.id)!
  expect(root.locked).toBe(false);expect(nested.locked).toBe(false)
  const a2=result.placements.find(p=>p.textRole==='heading')!,b2=result.placements.find(p=>p.content.content?.[0]?.content?.[0]?.text==='beta')!
  expect(a2.itemId).not.toBe(a.itemId);expect(a2.revisionId).not.toBe(a.revisionId)
  expect(a2.sectionId).toBe(nested.id);expect(a2.groupId).not.toBe(group);expect(a2.groupId).toBe(b2.groupId)
  expect(result.placements.every(p=>!p.locked&&pathOf(p).every(g=>!g.locked)&&p.originId===null)).toBe(true)
  expect(after.placements.filter(p=>before.placements.some(q=>q.id===p.id))).toEqual(before.placements)
  expect(after.connections.filter(e=>!before.connections.some(c=>c.id===e.id)).map(e=>e.explanation).sort()).toEqual(['internal','typed'])
  l.undo(w.id);expect(l.readWorkspace(w.id)).toEqual(before)
  l.redo(w.id);expect(l.readWorkspace(w.id)).toEqual(after)
  l.edit(a2.id,textDocument('changed'));expect(l.placement(a.id).content).toEqual(a.content)
  const pkg=l.exportPortable({workspaceIds:[w.id],outside:'omit'}),dest=l.createWorkspace('Canvas','Imported')
  l.importPortable(dest.id,pkg,{x:0,y:0},'freeform')
  expect(l.readWorkspace(dest.id).sections).toHaveLength(4)
  expect(l.readWorkspace(dest.id).connections).toHaveLength(5)
  const frozen=l.readWorkspace(w.id)
  expect(()=>l.duplicateTargets([{kind:'section',id:child.id}])).toThrow(/lock/i)
  expect(()=>l.duplicateTargets([{kind:'section',id:root.id}],false,{[a2.id]:Infinity})).toThrow()
  expect(()=>l.duplicateTargets([{kind:'section',id:root.id},{kind:'section',id:'missing'}])).toThrow()
  expect(l.readWorkspace(w.id)).toEqual(frozen)
 }finally{l.close()}
})

test('exact member duplicate retains unlocked enclosure, expands frame and rejects mixed workspaces',()=>{
 const l=openLibrary(':memory:')
 try{
  const w=l.createWorkspace('Canvas','Context'),a=l.add(w.id,{x:80,y:80,width:100},textDocument('a')),b=l.add(w.id,{x:200,y:80,width:100},textDocument('b'))
  l.group([a.id,b.id])
  const s=l.createSection(w.id,'S',{x:0,y:0,width:340,height:220},[a.id,b.id])
  const before=l.readWorkspace(w.id),group=l.placement(a.id).groupId
  const [copy]=l.duplicateTargets([{kind:'placement',id:a.id}],true,{[a.id]:110}).placements
  expect(copy.groupId).toBe(group);expect(copy.sectionId).toBe(s.id)
  const expanded=l.readWorkspace(w.id).sections!.find(t=>t.id===s.id)!
  expect(expanded.x+expanded.width).toBeGreaterThanOrEqual(copy.x+copy.width+24)
  l.undo(w.id);expect(l.readWorkspace(w.id)).toEqual(before)
  const other=l.createWorkspace('Canvas','Other'),q=l.add(other.id,{x:0,y:0,width:100},textDocument('q'))
  expect(()=>l.duplicateTargets([{kind:'placement',id:a.id},{kind:'placement',id:q.id}])).toThrow(/workspace/i)
  expect(l.readWorkspace(w.id)).toEqual(before)
 }finally{l.close()}
})
test('renderer validates typed duplicate payloads',()=>{
 const valid={type:'duplicateTargets',targets:[{kind:'section',id:'s'}],heights:{a:100},exact:false}
 expect(validateRendererCommand(valid)).toBe(valid)
 for(const targets of [[],[{kind:'group',id:'g'}],[{kind:'section',id:3}],[{kind:'placement',id:'a'},{kind:'section',id:'s'}]])expect(()=>validateRendererCommand({...valid,targets})).toThrow()
 expect(()=>validateRendererCommand({...valid,heights:{a:-1}})).toThrow()
})
test('failure after section and item inserts rolls back all rows; successful duplicate survives reopen',()=>{
 const file=process.env.LL3NN_TEST_ROOT+'/duplicate-reopen.sqlite'
 let l=openLibrary(file)
 try{
  const w=l.createWorkspace('Canvas','Persistent duplicate'),a=l.add(w.id,{x:100,y:100,width:100},textDocument('persist')),s=l.createSection(w.id,'Source',{x:20,y:20,width:240,height:240},[a.id])
  const before=l.readWorkspace(w.id),counts=()=>['items','revisions','placements','sections','connections'].map(t=>(l.db.prepare('SELECT count(*) AS n FROM '+t).get() as {n:number}).n)
  const originalCounts=counts()
  l.db.exec("CREATE TRIGGER fixture_duplicate_failure BEFORE INSERT ON placements BEGIN SELECT RAISE(ABORT,'fixture rollback'); END;")
  expect(()=>l.duplicateTargets([{kind:'section',id:s.id}])).toThrow(/fixture rollback/)
  expect(counts()).toEqual(originalCounts);expect(l.readWorkspace(w.id)).toEqual(before)
  l.db.exec('DROP TRIGGER fixture_duplicate_failure')
  const result=l.duplicateTargets([{kind:'section',id:s.id}]),after=l.readWorkspace(w.id)
  l.close();l=openLibrary(file)
  expect(l.readWorkspace(w.id)).toEqual(after)
  expect(l.placement(result.placements[0].id).content).toEqual(a.content)
 }finally{l.close()}
})
