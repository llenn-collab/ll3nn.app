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
