import {test,expect} from 'vitest'
import Database from 'better-sqlite3'
import {mkdtempSync,rmSync,readdirSync,readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import {openLibrary} from '../src/core/library'
import {textDocument,type Document} from '../src/core/types'
import {initialStructured,structuredDocument} from '../src/core/structured'
import {effectiveRole,normalizeStoredRole} from '../src/core/typography'
import {validatePortable} from '../src/core/portable'
import {freezeKnowledge,restoreKnowledge,encryptKnowledge,decryptKnowledge,generateRecoveryKey} from '../src/core/knowledge'
test('schema 9 migration preserves exact legacy rows, commits, revisions and a verified backup',()=>{
 const dir=mkdtempSync(join(tmpdir(),'ll3nn-role-v9-')),path=join(dir,'library.sqlite')
 try{
  const old=new Database(path)
  for(let n=1;n<=9;n++)old.exec(readFileSync('migrations/'+String(n).padStart(3,'0')+'.sql','utf8'))
  old.prepare("INSERT INTO workspaces(id,kind,name,createdAt) VALUES('w','Canvas','Legacy',1)").run()
  const docs=[{type:'doc',content:[{type:'paragraph',content:[{type:'text',text:'Legacy',marks:[{type:'bold'}]}]}]} as Document,initialStructured('code'),initialStructured('table')]
  for(const [i,doc] of docs.entries()){
   const id='p'+i
   old.prepare('INSERT INTO items VALUES(?)').run(id)
   old.prepare('INSERT INTO revisions VALUES(?,?,?,?)').run(id,id,JSON.stringify(doc),1)
   old.prepare('INSERT INTO placements(id,workspaceId,itemId,revisionId,sharedRevisionId,x,y,width,kind,textSize,contentScale) VALUES(?,?,?,?,?,?,?,?,?,?,?)').run(id,'w',id,id,id,i*600,10,300,'text',18,1.5)
  }
  const before=old.prepare('SELECT * FROM placements ORDER BY id').all(),revs=old.prepare('SELECT * FROM revisions ORDER BY id').all()
  const snapshot=JSON.stringify({id:'w',name:'Legacy',kind:'Canvas',createdAt:1,forkOf:null,placements:[],connections:[]})
  old.prepare('INSERT INTO commits VALUES(?,?,?,?,?)').run('c','w','Old commit',1,snapshot);old.close()
  const l=openLibrary(path)
  expect(l.db.pragma('user_version',{simple:true})).toBe(10)
  expect(l.db.prepare('SELECT * FROM placements ORDER BY id').all()).toEqual(before.map(p=>({...p as object,textRole:null})))
  expect(l.db.prepare('SELECT * FROM revisions ORDER BY id').all()).toEqual(revs)
  expect(l.db.prepare('SELECT snapshot FROM commits WHERE id=?').get('c')).toEqual({snapshot})
  expect(l.readWorkspace('w').placements.map(effectiveRole)).toEqual(['body','code',null])
  expect(l.placement('p0')).toMatchObject({textSize:18,contentScale:1.5,textRole:null,content:docs[0]})
  const copy=readdirSync(dir).find(n=>n.includes('.pre-upgrade-9-'))!
  const prior=new Database(join(dir,copy),{readonly:true});expect(prior.pragma('integrity_check',{simple:true})).toBe('ok');expect(prior.pragma('user_version',{simple:true})).toBe(9);expect(prior.prepare('SELECT * FROM placements ORDER BY id').all()).toEqual(before);prior.close()
  l.close()
  const reopened=openLibrary(path);expect(effectiveRole(reopened.placement('p0'))).toBe('body');reopened.close()
 }finally{rmSync(dir,{recursive:true,force:true})}
})
test('local roles persist in snapshots, duplication, fork, portable v1 and knowledge restore; old fields normalize',()=>{
 const dir=mkdtempSync(join(tmpdir(),'ll3nn-role-copy-')),l=openLibrary(':memory:')
 try{
  const w=l.createWorkspace('Canvas','A'),p=l.add(w.id,{x:0,y:0,width:200},textDocument('Example'))
  l.db.prepare('UPDATE placements SET textRole=? WHERE id=?').run('heading',p.id)
  expect(effectiveRole(l.placement(p.id))).toBe('heading')
  const commit=l.commitWorkspace(w.id,'Role');expect(l.readCommit(commit.id).placements[0].textRole).toBe('heading')
  expect(l.duplicateSelection([p.id])[0].textRole).toBe('heading')
  expect(l.readWorkspace(l.forkWorkspace(w.id,'Fork').id).placements[0].textRole).toBe('heading')
  const pkg=l.exportPortable({workspaceIds:[w.id],outside:'preserve'})
  expect(validatePortable(pkg).workspaces[0].placements[0].textRole).toBe('heading')
  const result=l.importPortable(null,pkg,{x:0,y:0},'freeform');expect(l.placement(result.placementIds[0]).textRole).toBe('heading')
  const old=JSON.parse(JSON.stringify(pkg));for(const x of old.workspaces[0].placements)delete x.textRole
  const legacy=l.importPortable(null,old,{x:0,y:0},'freeform');expect(l.placement(legacy.placementIds[0]).textRole).toBeNull()
  const oldCommit=JSON.parse(JSON.stringify(l.readCommit(commit.id)));delete oldCommit.placements[0].textRole
  l.db.prepare('UPDATE commits SET snapshot=? WHERE id=?').run(JSON.stringify(oldCommit),commit.id);expect(l.readCommit(commit.id).placements[0].textRole).toBeNull()
  expect(()=>l.db.prepare('UPDATE placements SET textRole=? WHERE id=?').run('bogus',p.id)).toThrow()
  expect(()=>normalizeStoredRole('bogus')).toThrow()
  expect(normalizeStoredRole(undefined)).toBeNull()
  const bad=JSON.parse(JSON.stringify(pkg));bad.workspaces[0].placements[0].textRole='bogus';expect(()=>validatePortable(bad)).toThrow(/role/i)
  const bundle=freezeKnowledge(l),restoredPath=join(dir,'restored.sqlite');restoreKnowledge(bundle,restoredPath)
  const restored=openLibrary(restoredPath);expect(restored.placement(p.id).textRole).toBe('heading');restored.close()
 }finally{l.close();rmSync(dir,{recursive:true,force:true})}
})
test('effective role derived from content; stored roles cannot turn a structured or media box into prose',()=>{
 const p={kind:'text' as const,content:textDocument('Text'),textRole:'principle' as const}
 expect(effectiveRole(p)).toBe('principle')
 expect(effectiveRole({...p,content:initialStructured('code')})).toBe('code')
 expect(effectiveRole({...p,content:initialStructured('table')})).toBeNull()
 expect(effectiveRole({...p,content:initialStructured('checklist')})).toBeNull()
 expect(effectiveRole({...p,kind:'image'})).toBeNull()
})

test('schema 9 encrypted recovery snapshots remain independently restorable',()=>{
 const dir=mkdtempSync(join(tmpdir(),'ll3nn-role-recovery-')),l=openLibrary(':memory:')
 try{
  const w=l.createWorkspace('Universe','Recovery'),p=l.add(w.id,{x:0,y:0,width:200},textDocument('Legacy recovery'))
  const bundle=freezeKnowledge(l);bundle.schema=9
  const name='elements/placements.json',rows=JSON.parse(bundle.files.get(name)!.toString())
  for(const row of rows)delete row.textRole
  const bytes=Buffer.from(JSON.stringify(rows,null,2)+'\n');bundle.files.set(name,bytes)
  const manifest=JSON.parse(bundle.files.get('manifest.json')!.toString());manifest.schema=9
  Object.assign(manifest.inventory.find((entry:{path:string})=>entry.path===name),{bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')})
  bundle.files.set('manifest.json',Buffer.from(JSON.stringify(manifest,null,2)+'\n'))
  const key=generateRecoveryKey(),decoded=decryptKnowledge(encryptKnowledge(bundle,key),key)
  expect(decoded.schema).toBe(9)
  const path=join(dir,'restored.sqlite');restoreKnowledge(decoded,path)
  const restored=openLibrary(path);expect(restored.placement(p.id)).toEqual({...p,textRole:null});expect(restored.db.pragma('user_version',{simple:true})).toBe(10);restored.close()
 }finally{l.close();rmSync(dir,{recursive:true,force:true})}
})
