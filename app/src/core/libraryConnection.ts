import {sanitizeRequests} from './requestRetention'
import Database from 'better-sqlite3'
import {randomUUID} from 'node:crypto'
import { mkdirSync, existsSync, unlinkSync, renameSync, openSync, fsyncSync, closeSync, realpathSync } from 'node:fs'
import { dirname, basename, join } from 'node:path'
import { schema, SCHEMA_VERSION, migration2, migration3, migration4, migration5, migration6, migration7, migration8, migration9, migration10 } from './schema'
import {assertTestPath} from './testIsolation'

/** Owns SQLite setup, exclusive writer lock and verified pre-migration backups. */
export function openLibraryConnection(path:string){
  let writerLock:Database.Database|null=null
  let db:Database.Database
    assertTestPath(path)
    if(path!==':memory:')for(const suffix of ['-wal','-shm','-journal'])assertTestPath(path+suffix)
    if(path!==':memory:')mkdirSync(dirname(path),{recursive:true})
    if(path!==':memory:'){
      // SQLite owns the OS advisory lock; a crash releases it without stale PID cleanup.
      const canonical=existsSync(path)?realpathSync(path):join(realpathSync(dirname(path)),basename(path))
      const lockPath=canonical+'.writer-lock.sqlite'
      for(const suffix of ['', '-wal','-shm','-journal'])assertTestPath(lockPath+suffix)
      const lock=new Database(lockPath)
      try{lock.pragma('busy_timeout = 0');lock.exec('BEGIN EXCLUSIVE');writerLock=lock}
      catch(e){lock.close();throw new Error('Library is already open in another writer. Close it before opening again.',{cause:e})}
    }
    try{db=new Database(path)}catch(e){writerLock?.close();throw e}
    try {
      db.pragma('foreign_keys = ON')
      db.pragma('busy_timeout = 5000')
      const version=Number(db.pragma('user_version',{simple:true}))
      if(version>SCHEMA_VERSION)throw new Error('This library needs a newer app')
      if(version!==0&&version<SCHEMA_VERSION&&path!==':memory:'){
        const dest=path+'.pre-upgrade-'+version+'-'+randomUUID()+'.sqlite',temp=dest+'.partial'
        try{
          db.prepare('VACUUM INTO ?').run(temp)
          const copy=new Database(temp,{readonly:true});try{if(copy.pragma('integrity_check',{simple:true})!=='ok')throw new Error('Pre-upgrade backup integrity check failed')}finally{copy.close()}
          const fd=openSync(temp,'r');try{fsyncSync(fd)}finally{closeSync(fd)};renameSync(temp,dest)
        }finally{if(existsSync(temp))unlinkSync(temp)}
      }
      if(version<SCHEMA_VERSION)db.transaction(()=>{if(version===0)db.exec(schema);if(version<=1)db.exec(migration2);if(version<=2)db.exec(migration3);if(version<=3)db.exec(migration4);if(version<=4)db.exec(migration5);if(version<=5)db.exec(migration6);if(version<=6)db.exec(migration7);if(version<=7)db.exec(migration8);if(version<=8)db.exec(migration9);if(version<=9)db.exec(migration10)})()
      if(path!==':memory:')db.pragma('journal_mode = WAL')
      db.pragma('synchronous = FULL')
      sanitizeRequests(db)
    }catch(e){try{db.close()}finally{writerLock?.close()}throw e}
  return {db,writerLock}
}
