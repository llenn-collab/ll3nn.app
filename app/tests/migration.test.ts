import {test,expect} from 'vitest'
import Database from 'better-sqlite3'
import {mkdtempSync,rmSync,readdirSync,readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {openLibrary} from '../src/core/library'
import {SCHEMA_VERSION} from '../src/core/schema'
test('version one migration retains a pre-upgrade database and records authored changes',()=>{
 const dir=mkdtempSync(join(tmpdir(),'ll3nn-migration-')),path=join(dir,'library.sqlite')
 try{
 const old=new Database(path);old.exec(readFileSync('migrations/001.sql','utf8'));old.prepare('INSERT INTO workspaces VALUES(?,?,?,?,?)').run('original','Universe','Original',1,null);old.close()
 const l=openLibrary(path);expect(l.db.pragma('user_version',{simple:true})).toBe(SCHEMA_VERSION);expect(l.listWorkspaces()[0].id).toBe('original')
 const before=l.getSetting('changeSerial',0);l.renameWorkspace('original','Renamed');expect(l.getSetting('changeSerial',0)).toBeGreaterThan(before)
 const copies=readdirSync(dir).filter(n=>n.includes('.pre-upgrade-1-'));expect(copies).toHaveLength(1)
 const prior=new Database(join(dir,copies[0]),{readonly:true});expect(prior.pragma('user_version',{simple:true})).toBe(1);expect(prior.prepare('SELECT name FROM workspaces').get()).toEqual({name:'Original'});prior.close();l.close()
 }finally{rmSync(dir,{recursive:true,force:true})}
})
test('failed migration rolls back and retains pre-upgrade snapshot',()=>{
 const dir=mkdtempSync(join(tmpdir(),'ll3nn-migration-failure-')),path=join(dir,'library.sqlite')
 try{
 const old=new Database(path);old.exec(readFileSync('migrations/001.sql','utf8'));old.exec('CREATE TABLE removed_connections (unexpected TEXT)');old.close()
 expect(()=>openLibrary(path)).toThrow()
 const db=new Database(path);expect(db.pragma('user_version',{simple:true})).toBe(1);expect(db.prepare("SELECT name FROM sqlite_master WHERE type='trigger'").all()).toHaveLength(0);db.close()
 expect(readdirSync(dir).filter(n=>n.includes('.pre-upgrade-1-'))).toHaveLength(1)
 }finally{rmSync(dir,{recursive:true,force:true})}
})

test('v2 schema migration preserves records and retains a rollback copy',()=>{
 const dir=mkdtempSync(join(tmpdir(),'ll3nn-migrate-v2-')),path=join(dir,'library.sqlite')
 try{
 const old=new Database(path);old.exec(readFileSync('migrations/001.sql','utf8'));old.exec(readFileSync('migrations/002.sql','utf8'));old.prepare('INSERT INTO workspaces VALUES(?,?,?,?,?)').run('old','Canvas','Old',1,null);old.close()
 const l=openLibrary(path);expect(l.db.pragma('user_version',{simple:true})).toBe(SCHEMA_VERSION);expect(l.workspace('old').trashedAt).toBeNull();expect(l.workspace('old').id).toBe('old')
 const copy=readdirSync(dir).find(n=>n.includes('.pre-upgrade-2-'))!;expect(copy).toBeTruthy()
 const prior=new Database(join(dir,copy),{readonly:true});expect(prior.pragma('user_version',{simple:true})).toBe(2);prior.close();l.close()
 }finally{rmSync(dir,{recursive:true,force:true})}
})
test('schema 3 upgrade retains every legacy row and remains unchanged on repeated startup',()=>{
 const dir=mkdtempSync(join(tmpdir(),'ll3nn-migrate-v3-')),path=join(dir,'library.sqlite')
 try{
  const old=new Database(path);for(const n of [1,2,3])old.exec(readFileSync('migrations/00'+n+'.sql','utf8'))
  old.prepare('INSERT INTO workspaces(id,kind,name,createdAt,forkOf) VALUES(?,?,?,?,?)').run('old','Canvas','Legacy',1,null)
  old.prepare('INSERT INTO items VALUES(?)').run('item')
  old.prepare('INSERT INTO revisions VALUES(?,?,?,?)').run('rev','item',JSON.stringify({type:'doc',content:[{type:'paragraph',content:[{type:'text',text:'Legacy note'}]}]}),1)
  old.prepare('INSERT INTO placements(id,workspaceId,itemId,revisionId,sharedRevisionId,x,y,width,kind) VALUES(?,?,?,?,?,?,?,?,?)').run('box','old','item','rev','rev',10,20,200,'text')
  const names=(old.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name").all() as {name:string}[]).map(x=>x.name)
  const columns=names.map(name=>[name,(old.pragma('table_info('+name+')') as {name:string}[]).map(x=>x.name)] as const)
  const read=(db:Database.Database)=>columns.map(([name,cols])=>[name,db.prepare('SELECT '+cols.join(',')+' FROM '+name+' ORDER BY rowid').all()])
  const before=read(old);old.close()
  const l=openLibrary(path);expect(l.db.pragma('user_version',{simple:true})).toBe(SCHEMA_VERSION);expect(read(l.db)).toEqual(before);l.close()
  const backups=readdirSync(dir).filter(n=>n.includes('.pre-upgrade-3-'));expect(backups).toHaveLength(1)
  const prior=new Database(join(dir,backups[0]),{readonly:true});expect(prior.pragma('user_version',{simple:true})).toBe(3);expect(read(prior)).toEqual(before);prior.close()
  const again=openLibrary(path);expect(read(again.db)).toEqual(before);again.close();expect(readdirSync(dir).filter(n=>n.includes('.pre-upgrade-3-'))).toHaveLength(1)
 }finally{rmSync(dir,{recursive:true,force:true})}
})
