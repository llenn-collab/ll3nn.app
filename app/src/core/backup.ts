import {sanitizeRequests} from './requestRetention'
import Database from 'better-sqlite3'
import {createHash,randomUUID} from 'node:crypto'
import {existsSync,fsyncSync,openSync,closeSync,linkSync,unlinkSync,readdirSync,statSync} from 'node:fs'
import {join,dirname} from 'node:path'
import {SCHEMA_VERSION} from './schema'
import type {Library} from './library'
import {assertTestPath} from './testIsolation'
export type LibrarySummary={workspaces:number;placements:number;originals:number;commits:number;proposals:number;names:string[];trashedWorkspaces:number}
export function verifyLibrary(path:string):LibrarySummary{
 assertTestPath(path)
 const db=new Database(path,{readonly:true,fileMustExist:true})
 try{
  const version=Number(db.pragma('user_version',{simple:true}))
  if(!Number.isInteger(version)||version<1||version>SCHEMA_VERSION)throw new Error('Unsupported library schema')
  if(db.pragma('integrity_check',{simple:true})!=='ok'||(db.pragma('foreign_key_check') as unknown[]).length)throw new Error('Library integrity check failed')
  if(version>=4){
   const sections=db.prepare('SELECT id,workspaceId,parentId FROM sections').all() as {id:string;workspaceId:string;parentId:string|null}[]
   const byId=new Map(sections.map(s=>[s.id,s]))
   for(const s of sections){const seen=new Set([s.id]);let parent=s.parentId;while(parent){const p=byId.get(parent);if(!p||p.workspaceId!==s.workspaceId||seen.has(parent))throw new Error('Invalid section ancestry');seen.add(parent);parent=p.parentId}}
   if(db.prepare('SELECT 1 FROM placements p JOIN sections s ON p.sectionId=s.id WHERE p.workspaceId<>s.workspaceId LIMIT 1').get())throw new Error('Invalid section membership')
  }
  const count=(table:string)=>(db.prepare('SELECT count(*) n FROM '+table).get() as {n:number}).n
  for(const r of db.prepare('SELECT hash,bytes FROM originals').iterate() as Iterable<{hash:string;bytes:Buffer}>){if(createHash('sha256').update(r.bytes).digest('hex')!==r.hash)throw new Error('Original image checksum mismatch')}
  const missing=db.prepare('SELECT count(*) n FROM placements WHERE mediaHash IS NOT NULL AND mediaHash NOT IN (SELECT hash FROM originals)').get() as {n:number}
  if(missing.n)throw new Error('Original image missing')
  const historyMissing=db.prepare(`SELECT count(*) n FROM (
    SELECT json_extract(p.value,'$.mediaHash') hash FROM commits c,json_each(c.snapshot,'$.placements') p
    UNION ALL SELECT json_extract(p.value,'$.source.mediaHash') hash FROM proposals c,json_each(c.changes) p
  ) WHERE hash IS NOT NULL AND hash NOT IN (SELECT hash FROM originals)`).get() as {n:number}
  if(historyMissing.n)throw new Error('Historical original image missing')
  return {trashedWorkspaces:Number(db.pragma('user_version',{simple:true}))>=3?(db.prepare('SELECT count(*) n FROM workspaces WHERE trashedAt IS NOT NULL'+(version>=6?' AND purgedAt IS NULL':'')).get() as {n:number}).n:0,workspaces:count('workspaces'),placements:count('placements'),originals:count('originals'),commits:count('commits'),proposals:count('proposals'),names:(db.prepare('SELECT name FROM workspaces').all() as {name:string}[]).map(w=>w.name)}
 }finally{db.close()}
}
function publish(temp:string,destination:string){
 const fd=openSync(temp,'r');try{fsyncSync(fd)}finally{closeSync(fd)}
 linkSync(temp,destination);unlinkSync(temp)
 const folder=openSync(dirname(destination),'r');try{fsyncSync(folder)}finally{closeSync(folder)}
}
export function snapshotTo(l:Library,destination:string){
 assertTestPath(l.path);assertTestPath(destination)
 if(existsSync(destination))throw new Error('Destination already exists')
 const temp=destination+'.partial-'+randomUUID()
 try{l.db.prepare('VACUUM INTO ?').run(temp);const summary=verifyLibrary(temp);publish(temp,destination);return summary}
 finally{if(existsSync(temp))unlinkSync(temp)}
}
export function backup(l:Library,folder:string,automatic=false){
 assertTestPath(l.path);assertTestPath(folder)
 if(!statSync(folder).isDirectory())throw new Error('Backup folder unavailable')
 const name=(automatic?'auto-':'manual-')+new Date().toISOString().replace(/[:.]/g,'-')+'-'+randomUUID()+'.sqlite'
 const dest=join(folder,name)
 const automaticFiles=()=>readdirSync(folder).filter(n=>/^auto-\d{4}-\d\d-\d\dT\d\d-\d\d-\d\d-\d{3}Z-[a-f0-9-]{36}\.sqlite$/.test(n)).filter(n=>n!==name).sort((a,b)=>statSync(join(folder,b)).mtimeMs-statSync(join(folder,a)).mtimeMs||b.localeCompare(a))
 for(;;){
  try{snapshotTo(l,dest);break}catch(e){
   const error=e as {code?:string;message?:string}
   if(!['ENOSPC','SQLITE_FULL'].includes(error.code??'')&&!/database or disk is full/i.test(error.message??''))throw e
   const files=automaticFiles();if(files.length<=1)throw e // Never sacrifice the final recovery point.
   const oldest=files.at(-1)!
   unlinkSync(join(folder,oldest))
  }
 }
 if(automatic)for(const old of automaticFiles().slice(4))unlinkSync(join(folder,old))
 return dest
}
export function restore(source:string,destination:string){
 assertTestPath(source);assertTestPath(destination)
 if(existsSync(destination))throw new Error('Destination already exists')
 verifyLibrary(source)
 const temp=destination+'.partial-'+randomUUID()
 try{const src=new Database(source,{readonly:true,fileMustExist:true});try{src.prepare('VACUUM INTO ?').run(temp)}finally{src.close()}
 const copy=new Database(temp)
 try{sanitizeRequests(copy)}finally{copy.close()}
 const summary=verifyLibrary(temp);publish(temp,destination);return summary}
 finally{if(existsSync(temp))unlinkSync(temp)}
}
