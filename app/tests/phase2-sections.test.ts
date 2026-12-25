import {test,expect} from 'vitest'
import {openLibrary} from '../src/core/library'
import {SCHEMA_VERSION} from '../src/core/schema'
import Database from 'better-sqlite3'
import {mkdtempSync,readFileSync,readdirSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {textDocument} from '../src/core/types'
const box={x:100,y:100,width:200}
const outer={x:0,y:0,width:800,height:700}
const inner={x:50,y:60,width:450,height:300}
test('schema 3 migrates additively, keeps a checked pre-upgrade copy and reads old snapshots',()=>{
 const dir=mkdtempSync(join(tmpdir(),'sections-migrate-')),path=join(dir,'library.sqlite')
 try{
  const old=new Database(path)
  for(const n of ['001','002','003'])old.exec(readFileSync('migrations/'+n+'.sql','utf8'))
  old.prepare('INSERT INTO workspaces(id,kind,name,createdAt) VALUES(?,?,?,?)').run('w','Canvas','Original',1)
  old.prepare('INSERT INTO items VALUES(?)').run('i');old.prepare('INSERT INTO revisions VALUES(?,?,?,?)').run('r','i',JSON.stringify(textDocument('original')),1)
  old.prepare('INSERT INTO placements(id,workspaceId,itemId,revisionId,sharedRevisionId,x,y,width,kind) VALUES(?,?,?,?,?,?,?,?,?)').run('p','w','i','r','r',3,4,200,'text')
  old.close()
  const l=openLibrary(path)
  expect(l.db.pragma('user_version',{simple:true})).toBe(SCHEMA_VERSION)
  expect(l.placement('p')).toMatchObject({id:'p',x:3,y:4,width:200,sectionId:null,content:textDocument('original')})
  expect(l.readWorkspace('w').sections).toEqual([])
  l.close()
  const backup=readdirSync(dir).find(n=>n.includes('.pre-upgrade-3-'))!
  const prior=new Database(join(dir,backup),{readonly:true});expect(prior.pragma('user_version',{simple:true})).toBe(3);expect(prior.pragma('integrity_check',{simple:true})).toBe('ok');prior.close()
 }finally{rmSync(dir,{recursive:true,force:true})}
})
test.each(['Canvas','Universe'] as const)('%s nesting, moves, collapse, lock, unwrap, undo and fork preserve placement identities',kind=>{
 const l=openLibrary(':memory:')
 try{
  const w=l.createWorkspace(kind,'Sections'),p=l.add(w.id,box,textDocument('child'))
  const a=l.createSection(w.id,'Outer',outer,[p.id]),b=l.createSection(w.id,'Inner',inner,[p.id],a.id)
  expect(l.placement(p.id).sectionId).toBe(b.id)
  expect(()=>l.updateSection(a.id,{parentId:b.id})).toThrow(/cycle/i)
  l.updateSection(a.id,{x:50,y:20});expect(l.placement(p.id)).toMatchObject({x:150,y:120,sectionId:b.id})
  expect(l.readWorkspace(w.id).sections!.find(s=>s.id===b.id)).toMatchObject({x:100,y:80})
  l.updateSection(a.id,{collapsed:true});expect(l.placement(p.id).id).toBe(p.id)
  l.updateSection(a.id,{locked:true});expect(()=>l.edit(p.id,textDocument('blocked'))).toThrow(/lock/i)
  expect(()=>l.updateSection(b.id,{x:120})).toThrow(/lock/i)
  expect(()=>l.deleteSection(a.id)).toThrow(/lock/i)
  l.updateSection(a.id,{locked:false});l.updateSection(a.id,{collapsed:false})
  l.deleteSection(b.id);expect(l.placement(p.id)).toMatchObject({sectionId:a.id,x:150,y:120})
  l.undo(w.id);expect(l.placement(p.id).sectionId).toBe(b.id)
  const fork=l.forkWorkspace(w.id,'Fork'),v=l.readWorkspace(fork.id)
  expect(v.sections).toHaveLength(2);expect(v.sections!.some(s=>s.id===v.placements[0].sectionId)).toBe(true);expect(v.placements[0].sectionId).not.toBe(b.id)
  l.deleteSection(a.id,true);expect(l.readWorkspace(w.id).sections).toEqual([]);expect(l.bin(w.id)[0].id).toBe(p.id)
  l.undo(w.id);expect(l.placement(p.id).sectionId).toBe(b.id)
 }finally{l.close()}
})
test('connection presentation is persisted and undoable independently of locked endpoints',()=>{
 const l=openLibrary(':memory:')
 try{
  const w=l.createWorkspace('Universe','Links'),p=l.add(w.id,box),q=l.add(w.id,{...box,x:450})
  l.flags([p.id],{locked:true})
  const edge=l.connect(p.id,q.id,'explanation')
  expect(edge).toMatchObject({label:'',direction:'none',route:'curved',fromAnchor:'auto',toAnchor:'auto'})
  l.styleConnection(edge.id,{label:'requires',direction:'both',route:'orthogonal',fromAnchor:'right',toAnchor:'left'})
  expect(l.readWorkspace(w.id).connections[0]).toMatchObject({label:'requires',direction:'both',route:'orthogonal',fromAnchor:'right',toAnchor:'left'})
  l.undo(w.id);expect(l.readWorkspace(w.id).connections[0]).toEqual(edge)
  l.redo(w.id);l.removeConnection(edge.id);expect(l.removedConnections(w.id)[0]).toMatchObject({label:'requires',direction:'both'})
 }finally{l.close()}
})
test('section and connection commands cannot change record identity or bypass ancestor lock',()=>{
 const l=openLibrary(':memory:')
 try{
  const w=l.createWorkspace('Canvas','One'),other=l.createWorkspace('Canvas','Two'),p=l.add(w.id,box,textDocument('inside')),q=l.add(w.id,{...box,x:400}),s=l.createSection(w.id,'Locked',outer,[p.id]),outside=l.createSection(other.id,'Outside',outer,[l.add(other.id,box).id])
  expect(()=>l.updateSection(s.id,{workspaceId:other.id} as never)).toThrow(/invalid/i)
  expect(()=>l.updateSection(s.id,{parentId:outside.id})).toThrow(/another workspace/i)
  const e=l.connect(p.id,q.id)
  expect(()=>l.styleConnection(e.id,{id:'different'} as never)).toThrow(/invalid/i)
  l.updateSection(s.id,{locked:true})
  expect(()=>l.flags([p.id],{locked:true})).toThrow(/lock/i)
  expect(()=>l.transformSelection([p.id],{x:0,y:0},{x:1,y:0},1,null)).toThrow(/lock/i)
  l.styleConnection(e.id,{label:'allowed'})
  expect(l.readWorkspace(w.id).connections[0].label).toBe('allowed')
 }finally{l.close()}
})
