import {sanitizeRequests} from './requestRetention'
import {createCipheriv,createDecipheriv,createHash,createHmac,hkdfSync,randomBytes,randomUUID} from 'node:crypto'
import {existsSync,mkdirSync,mkdtempSync,readFileSync,writeFileSync,rmSync,linkSync,openSync,closeSync,fsyncSync} from 'node:fs'
import {join,dirname,isAbsolute} from 'node:path'
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {assertTestPath,testContext} from './testIsolation'
import {openLibrary,type Library} from './library'
import {verifyLibrary} from './backup'
import {SCHEMA_VERSION} from './schema'
import {documentText,type Document} from './types'
const exec=promisify(execFile)
const CHUNK=4*1024*1024,DEFAULT_QUOTA=500*1024*1024
const tables=['workspaces','items','revisions','sections','placements','connections','removed_connections','commits','proposals','agent_requests','metadata'] as const
type Table=typeof tables[number]
type Row=Record<string,string|number|null>
type Entry={path:string;bytes:number;hash:string;chunks:{id:string;bytes:number}[]}
type Manifest={format:'ll3nn-knowledge';version:1;schema:number;createdAt:number;serial:number;inventory:Entry[];counts:Record<string,number>}
export type KnowledgeBundle={schema:number;serial:number;createdAt:number;counts:Record<string,number>;files:Map<string,Buffer>}
const hash=(b:Buffer|string)=>createHash('sha256').update(b).digest('hex')
const safePath=(p:string)=>typeof p==='string'&&p.length<=240&&/^[A-Za-z0-9_.\/-]+$/.test(p)&&!p.startsWith('/')&&!p.split('/').some(s=>!s||s==='.'||s==='..')
export const portableMeta=(key:string)=>['uiSettings','theme','trashRetention','initialized','activeWorkspace','navigation','cameras','portableExtensions'].includes(key)||key.startsWith('rejectedPush:')||key.startsWith('portableOutsideRefs:')||key.startsWith('portableExtensions:')
export const preferenceSignature=(l:Library)=>hash(asJSON((l.db.prepare('SELECT * FROM metadata ORDER BY key').all() as Row[]).filter(r=>portableMeta(String(r.key))).map(canonical)))
const asJSON=(v:unknown)=>Buffer.from(JSON.stringify(v,null,2)+'\n')
const canonical=(r:Row)=>Object.fromEntries(Object.keys(r).sort().map(k=>[k,r[k]]))
const clean=(s:string)=>s.replace(/[\r\n]/g,' ').replace(/[\[\]<>]/g,'').slice(0,200)
export function freezeKnowledge(l:Library):KnowledgeBundle{
 return l.db.transaction(()=>{
  const files=new Map<string,Buffer>(),counts:Record<string,number>={}
  const rows=new Map<Table,Row[]>()
  const add=(path:string,value:Buffer|string)=>{if(!safePath(path)||files.has(path))throw new Error('Invalid knowledge path');files.set(path,Buffer.isBuffer(value)?value:Buffer.from(value))}
  const dirs:Record<Table,string>={workspaces:'workspaces',items:'elements',revisions:'revisions',sections:'workspaces',placements:'elements',connections:'relationships',removed_connections:'relationships',commits:'revisions',proposals:'requests',agent_requests:'requests',metadata:'preferences'}
  for(const table of tables){
   const rs=(l.db.prepare('SELECT * FROM '+table+' ORDER BY '+(table==='metadata'?'key':'id')).all() as Row[]).filter(r=>table!=='metadata'||portableMeta(String(r.key))).map(canonical)
   rows.set(table,rs);counts[table]=rs.length;add(dirs[table]+'/'+table+'.json',asJSON(rs))
  }
  const originals=l.db.prepare('SELECT hash,mime,bytes FROM originals ORDER BY hash').all() as {hash:string;mime:string;bytes:Buffer}[]
  const assetIndex=[];for(const a of originals){if(!/^[a-f0-9]{64}$/.test(a.hash)||hash(a.bytes)!==a.hash)throw new Error('Original checksum mismatch');const path='assets/'+a.hash+'.bin';add(path,a.bytes);assetIndex.push({hash:a.hash,mime:a.mime,path})}
  counts.originals=originals.length;add('assets/index.json',asJSON(assetIndex))
  add('AGENTS.md','# Knowledge bundle\n\nRead [CONTEXT.md](CONTEXT.md), then the appropriate directory CONTEXT.md. This is a generated snapshot, not an editable authority.\n')
  add('CONTEXT.md','# Knowledge reconstruction\n\nSQLite remains authoritative. This generated inventory preserves IDs, shared ownership, revisions, placements, relationships and requests. See [manifest.json](manifest.json) for schema and checksums.\n\n'+['workspaces','elements','relationships','revisions','requests','trash','preferences','assets'].map(d=>'- ['+d+']('+d+'/CONTEXT.md)').join('\n')+'\n')
  for(const d of ['workspaces','elements','relationships','revisions','requests','trash','preferences','assets'])add(d+'/CONTEXT.md','# '+d+'\n\nInput: consistent library snapshot. Output: generated records and indexes for this area. Verify the root manifest before reconstruction.\n\n'+[...files.keys()].filter(p=>p.startsWith(d+'/')).map(p=>'- ['+p.slice(d.length+1)+']('+p.slice(d.length+1)+')').join('\n')+'\n')
  const views=rows.get('workspaces')!,placements=rows.get('placements')!,revs=new Map(rows.get('revisions')!.map(r=>[r.id,r]))
  add('workspaces/index.md','# Workspaces\n\n'+views.map(w=>'- ['+clean(String(w.name))+'](../elements/placements.json) · '+String(w.id)+' · '+String(w.kind)+(w.trashedAt?' · Trash':'')).join('\n')+'\n')
  add('elements/index.md','# Current element content\n\n'+placements.filter(p=>!p.deleted).map(p=>{const r=revs.get(p.revisionId);let snippet='';try{snippet=clean(documentText(JSON.parse(String(r?.content??'{}')) as Document))}catch{}return '- '+String(p.id)+' · '+snippet+' · [revision records](../revisions/revisions.json)'}).join('\n')+'\n')
  add('trash/index.json',asJSON({workspaceIds:views.filter(w=>w.trashedAt).map(w=>w.id),placementIds:placements.filter(p=>p.deleted).map(p=>p.id)}))
  for(const d of ['workspaces','elements','relationships','revisions','requests','trash','preferences','assets'])files.set(d+'/CONTEXT.md',Buffer.from('# '+d+'\n\nInput: consistent SQLite snapshot. Outputs and indexes below. Verify the root manifest before reconstruction.\n\n'+[...files.keys()].filter(p=>p.startsWith(d+'/')&&p!==d+'/CONTEXT.md').map(p=>'- ['+p.slice(d.length+1)+']('+p.slice(d.length+1)+')').join('\n')+'\n'))
  const createdAt=Date.now(),serial=l.getSetting('changeSerial',0)
  add('manifest.json',asJSON({format:'ll3nn-knowledge',version:1,schema:SCHEMA_VERSION,createdAt,serial,counts,inventory:[...files].map(([path,b])=>({path,bytes:b.length,sha256:hash(b)}))}))
  return {schema:SCHEMA_VERSION,serial,createdAt,counts,files}
 })()
}
export const generateRecoveryKey=()=>randomBytes(32).toString('hex')
function keys(key:string){
 if(typeof key!=='string'||!/^[a-f0-9]{64}$/.test(key))throw new Error('Invalid recovery key')
 const raw=Buffer.from(key,'hex'),derived=Buffer.from(hkdfSync('sha256',raw,Buffer.from('ll3nn-knowledge-v1'),Buffer.from('encryption-and-addressing'),64))
 return {enc:derived.subarray(0,32),addr:derived.subarray(32)}
}
function seal(data:Buffer,key:Buffer,aad:string){
 const nonce=randomBytes(12),cipher=createCipheriv('aes-256-gcm',key,nonce);cipher.setAAD(Buffer.from(aad));const ciphertext=Buffer.concat([cipher.update(data),cipher.final()]);return Buffer.concat([Buffer.from('L3K1'),nonce,cipher.getAuthTag(),ciphertext])
}
function unseal(data:Buffer,key:Buffer,aad:string){
 if(data.length<32||data.subarray(0,4).toString()!=='L3K1')throw new Error('Invalid encrypted object')
 try{const d=createDecipheriv('aes-256-gcm',key,data.subarray(4,16));d.setAAD(Buffer.from(aad));d.setAuthTag(data.subarray(16,32));return Buffer.concat([d.update(data.subarray(32)),d.final()])}catch{throw new Error('Recovery key or encrypted object integrity check failed')}
}
const address=(data:Buffer,key:Buffer)=>createHmac('sha256',key).update(data).digest('hex')
export function encryptKnowledge(bundle:KnowledgeBundle,key:string,previous?:Map<string,Buffer>,quota=DEFAULT_QUOTA){
 const {enc,addr}=keys(key),out=new Map<string,Buffer>(),inventory:Entry[]=[];let total=0
 const put=(path:string,data:Buffer)=>{if(!out.has(path)){total+=data.length;if(total>quota)throw new Error('Encrypted snapshot exceeds quota; no upload performed');out.set(path,data)}}
 for(const [path,bytes] of bundle.files){
  if(!safePath(path))throw new Error('Invalid knowledge inventory path')
  const chunks:Entry['chunks']=[]
  for(let i=0;i<bytes.length;i+=CHUNK){const block=bytes.subarray(i,i+CHUNK),id=address(block,addr),p='objects/'+id
   const existing=previous?.get(p);if(existing){const decoded=unseal(existing,enc,id);if(!decoded.equals(block))throw new Error('Existing encrypted object mismatch');put(p,existing)}else put(p,seal(block,enc,id))
   chunks.push({id,bytes:block.length})
  }
  inventory.push({path,bytes:bytes.length,hash:hash(bytes),chunks})
 }
 const manifest:Manifest={format:'ll3nn-knowledge',version:1,schema:bundle.schema,createdAt:bundle.createdAt,serial:bundle.serial,inventory,counts:bundle.counts}
 const raw=asJSON(manifest);if(raw.length>CHUNK*4)throw new Error('Manifest exceeds size limit')
 put('manifest.enc',seal(raw,enc,'manifest-v1'));return out
}
export function decryptKnowledge(encrypted:Map<string,Buffer>,key:string):KnowledgeBundle{
 const {enc,addr}=keys(key),root=encrypted.get('manifest.enc');if(!root||root.length>CHUNK*4+32)throw new Error('Missing or oversized encrypted manifest')
 const m=JSON.parse(unseal(root,enc,'manifest-v1').toString('utf8')) as Manifest
 if(m.format!=='ll3nn-knowledge'||m.version!==1||![9,SCHEMA_VERSION].includes(m.schema)||!Array.isArray(m.inventory)||!Number.isSafeInteger(m.serial)||m.inventory.length>100000)throw new Error('Unsupported knowledge manifest')
 const files=new Map<string,Buffer>(),used=new Set(['manifest.enc']);let total=0
 for(const e of m.inventory){
  if(!safePath(e.path)||files.has(e.path)||!Number.isSafeInteger(e.bytes)||e.bytes<0||!Array.isArray(e.chunks)||!/^\w{64}$/.test(e.hash))throw new Error('Invalid knowledge inventory')
  total+=e.bytes;if(total>DEFAULT_QUOTA)throw new Error('Snapshot exceeds restore quota')
  const parts:Buffer[]=[]
  for(const c of e.chunks){if(!/^[a-f0-9]{64}$/.test(c.id)||!Number.isSafeInteger(c.bytes)||c.bytes<1||c.bytes>CHUNK)throw new Error('Invalid encrypted chunk')
   const p='objects/'+c.id,data=encrypted.get(p);if(!data||data.length!==c.bytes+32)throw new Error('Missing or invalid encrypted object');const plain=unseal(data,enc,c.id);if(address(plain,addr)!==c.id)throw new Error('Object address mismatch');parts.push(plain);used.add(p)
  }
  const value=Buffer.concat(parts);if(value.length!==e.bytes||hash(value)!==e.hash)throw new Error('Knowledge inventory checksum mismatch');files.set(e.path,value)
 }
 if(used.size!==encrypted.size)throw new Error('Unexpected encrypted objects')
 const manifest=JSON.parse(files.get('manifest.json')?.toString()??'null')
 if(!manifest||manifest.schema!==m.schema||manifest.serial!==m.serial||!Array.isArray(manifest.inventory)||manifest.inventory.length!==files.size-1)throw new Error('Inner manifest mismatch')
 const seen=new Set<string>()
 for(const e of manifest.inventory){const b=files.get(e.path);if(!b||seen.has(e.path)||b.length!==e.bytes||hash(b)!==e.sha256)throw new Error('Inner inventory mismatch');seen.add(e.path)}
 return {schema:m.schema,serial:m.serial,createdAt:m.createdAt,counts:m.counts,files}
}
export function restoreKnowledge(bundle:KnowledgeBundle,destination:string){
 assertTestPath(destination);if(existsSync(destination))throw new Error('Restore destination already exists');if(![9,SCHEMA_VERSION].includes(bundle.schema))throw new Error('Unsupported recovery schema')
 const temp=destination+'.partial-'+randomUUID();assertTestPath(temp);mkdirSync(dirname(temp),{recursive:true})
 const l=openLibrary(temp)
 try{
  const dirs:Record<Table,string>={workspaces:'workspaces',items:'elements',revisions:'revisions',sections:'workspaces',placements:'elements',connections:'relationships',removed_connections:'relationships',commits:'revisions',proposals:'requests',agent_requests:'requests',metadata:'preferences'}
  l.db.transaction(()=>{
   l.db.pragma('defer_foreign_keys = ON')
   for(const table of tables){
    const data=JSON.parse(bundle.files.get(dirs[table]+'/'+table+'.json')?.toString()??'null')
    if(!Array.isArray(data)||data.length!==bundle.counts[table])throw new Error('Record inventory mismatch: '+table)
    const cols=(l.db.pragma('table_info('+table+')') as {name:string}[]).map(c=>c.name),stmt=l.db.prepare('INSERT INTO '+table+'('+cols.join(',')+') VALUES('+cols.map(()=>'?').join(',')+')')
    const sourceCols=bundle.schema===9&&table==='placements'?cols.filter(k=>k!=='textRole'):cols
    for(const row of data){if(!row||typeof row!=='object'||Object.keys(row).length!==sourceCols.length||sourceCols.some(k=>!Object.hasOwn(row,k)||!['string','number'].includes(typeof row[k])&&row[k]!==null))throw new Error('Invalid record: '+table);if(table==='metadata'&&!portableMeta(String(row.key)))throw new Error('Nonportable metadata');stmt.run(...cols.map(k=>sourceCols.includes(k)?row[k]:null))}
   }
   const assets=JSON.parse(bundle.files.get('assets/index.json')?.toString()??'null');if(!Array.isArray(assets)||assets.length!==bundle.counts.originals)throw new Error('Original inventory mismatch')
   for(const a of assets){if(!/^[a-f0-9]{64}$/.test(a.hash)||a.path!=='assets/'+a.hash+'.bin'||typeof a.mime!=='string')throw new Error('Invalid original record');const b=bundle.files.get(a.path);if(!b||hash(b)!==a.hash)throw new Error('Original checksum mismatch');l.db.prepare('INSERT INTO originals VALUES(?,?,?)').run(a.hash,a.mime,b)}
   sanitizeRequests(l.db)
   l.setSetting('changeSerial',bundle.serial)
  })()
  l.db.pragma('wal_checkpoint(TRUNCATE)')
  l.close()
  const summary=verifyLibrary(temp),fd=openSync(temp,'r');try{fsyncSync(fd)}finally{closeSync(fd)}
  linkSync(temp,destination);return summary
 }finally{try{if(l.db.open)l.close()}catch{}for(const suffix of ['','-wal','-shm','-journal'])rmSync(temp+suffix,{force:true})}
}
type GitResult={stdout:string;stderr:string}
const githubCLI=existsSync('/opt/homebrew/bin/gh')?'/opt/homebrew/bin/gh':existsSync('/usr/local/bin/gh')?'/usr/local/bin/gh':'gh'
const git=async(cwd:string,args:string[],buffer=false):Promise<GitResult|{stdout:Buffer;stderr:Buffer}>=>{
 try{return await exec('git',['-c','core.hooksPath=/dev/null','-c','credential.helper=','-c','credential.helper=!'+githubCLI+' auth git-credential','-c','protocol.ext.allow=never',...args],{cwd,env:{...process.env,GIT_TERMINAL_PROMPT:'0'},encoding:buffer?'buffer':'utf8',maxBuffer:DEFAULT_QUOTA,timeout:120000}) as any}catch(e){throw new Error('Git operation failed: '+args[0]+'. Check remote access or retry after inspecting remote head.')}
}
export async function confirmKnowledgeRepository(repo:string){
 if(testContext())throw new Error('Live GitHub access disabled for test fixtures')
 if(!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(repo)||repo.toLowerCase().endsWith('/ll3nn.app'))throw new Error('Choose a separate knowledge repository')
 try{
  const {stdout:user}=await exec(githubCLI,['api','user','--jq','.login'],{timeout:15000})
  const {stdout:info}=await exec(githubCLI,['api','repos/'+repo,'--jq','{full_name,private,permissions,owner:.owner.login}'],{timeout:15000})
  const v=JSON.parse(info)
  if(v.private!==true||!v.permissions?.push||v.owner.toLowerCase()!==user.trim().toLowerCase()||v.full_name.toLowerCase()!==repo.toLowerCase())throw new Error()
  return {account:user.trim(),repository:v.full_name,remote:'https://github.com/'+v.full_name+'.git',private:true as const}
 }catch{throw new Error('Could not verify an authenticated owner and writable private knowledge repository using GitHub CLI')}
}
async function checkedRemote(remote:string){
 if(testContext()){assertTestPath(remote);if(!isAbsolute(remote)||!existsSync(remote))throw new Error('Disposable Git remote required');return}
 const match=remote.match(/^https:\/\/github\.com\/([A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+)\.git$/);if(!match)throw new Error('Verified private GitHub repository required');await confirmKnowledgeRepository(match[1])
}
const head=async(dir:string,remote:string)=>{
 const r=await git(dir,['ls-remote','--heads',remote,'refs/heads/knowledge']) as GitResult
 const id=r.stdout.trim().split(/\s+/)[0];if(!id)return null;if(!/^[a-f0-9]{40}$/.test(id))throw new Error('Invalid remote head');return id
}
async function getTree(dir:string,remote:string,id:string,quota=DEFAULT_QUOTA,allowHistorical=false){
 await git(dir,['fetch','--no-tags',remote,'refs/heads/knowledge'])
 const r=await git(dir,['rev-parse','FETCH_HEAD']) as GitResult;if(r.stdout.trim()!==id){if(!allowHistorical)throw new Error('Remote diverged during fetch');await git(dir,['merge-base','--is-ancestor',id,r.stdout.trim()])}
 const tree=await git(dir,['ls-tree','-r','-z',id]) as GitResult
 const result=new Map<string,Buffer>();let bytes=0
 for(const entry of tree.stdout.split('\0').filter(Boolean)){const m=entry.match(/^100644 blob ([a-f0-9]{40})\t(manifest\.enc|objects\/[a-f0-9]{64})$/);if(!m)throw new Error('Remote contains nonencrypted or unsafe paths')
  const size=Number((await git(dir,['cat-file','-s',m[1]]) as GitResult).stdout.trim());bytes+=size;if(!Number.isSafeInteger(size)||size<32||size>CHUNK*4+32||bytes>quota)throw new Error('Remote exceeds object quota')
  const b=(await git(dir,['cat-file','blob',m[1]],true)).stdout as Buffer;result.set(m[2],b)
 }
 return result
}
const scratch=(root:string)=>{assertTestPath(root);mkdirSync(root,{recursive:true,mode:0o700});const dir=mkdtempSync(join(root,'knowledge-'));assertTestPath(dir);return dir}
export async function fetchKnowledge(remote:string,key:string,root:string,commit?:string){
 await checkedRemote(remote);const dir=scratch(root)
 try{await git(dir,['init','-q']);const id=await head(dir,remote);if(!id)throw new Error('No knowledge snapshot found');const target=commit??id;if(!/^[a-f0-9]{40}$/.test(target))throw new Error('Invalid snapshot commit');const bundle=decryptKnowledge(await getTree(dir,remote,target,DEFAULT_QUOTA,!!commit),key);return {commit:target,bundle}}finally{rmSync(dir,{recursive:true,force:true})}
}
export async function syncKnowledge(l:Library,remote:string,key:string,expected:string|null,root:string,quota=DEFAULT_QUOTA,beforeUpload?:()=>void|Promise<void>,progress?:(stage:string)=>void){
 // Freeze before any network call. Later edits retain a different serial.
 progress?.('Freeze local snapshot');const frozen=freezeKnowledge(l);progress?.('Check private destination');await checkedRemote(remote);const dir=scratch(root)
 try{
  await git(dir,['init','-q']);const actual=await head(dir,remote);if(actual!==expected)throw new Error('Remote divergence: inspect and recover before syncing')
  const previous=actual?await getTree(dir,remote,actual,quota):undefined;if(previous)decryptKnowledge(previous,key)
  progress?.('Encrypt and validate objects');const encrypted=encryptKnowledge(frozen,key,previous,quota)
  if(actual){const counts=(await git(dir,['count-objects','-v']) as GitResult).stdout;const kb=Number(counts.match(/^size-pack: (\d+)/m)?.[1]??0)+Number(counts.match(/^size: (\d+)/m)?.[1]??0);const added=[...encrypted].filter(([p,b])=>!previous?.get(p)?.equals(b)).reduce((n,[,b])=>n+b.length,0);if(kb*1024+added>quota)throw new Error('Repository history and new objects exceed quota; no upload performed')}
  if(actual)await git(dir,['reset','--soft',actual])
  // Index only expected encrypted paths. No remote checkout or untrusted hooks.
  progress?.('Prepare encrypted commit');await git(dir,['read-tree','--empty'])
  mkdirSync(join(dir,'objects'),{recursive:true,mode:0o700})
  for(const [path,data] of encrypted)writeFileSync(join(dir,path),data,{mode:0o600})
  await git(dir,['add','--','manifest.enc','objects'])
  await git(dir,['-c','user.name=ll3nn knowledge','-c','user.email=knowledge@localhost','commit','-m','Encrypted knowledge snapshot','--quiet'])
  const commit=(await git(dir,['rev-parse','HEAD']) as GitResult).stdout.trim()
  if(beforeUpload){if(!testContext())throw new Error('Fault injection is fixture only');await beforeUpload()}
  if(await head(dir,remote)!==actual)throw new Error('Remote divergence: upload cancelled')
  progress?.('Upload encrypted objects');await git(dir,['push',remote,'HEAD:refs/heads/knowledge'])
  progress?.('Verify independent remote reconstruction');const verified=await fetchKnowledge(remote,key,root);if(verified.commit!==commit||verified.bundle.serial!==frozen.serial||verified.bundle.files.size!==frozen.files.size||[...frozen.files].some(([p,b])=>!verified.bundle.files.get(p)?.equals(b)))throw new Error('Remote verification failed; last verified state unchanged')
  return {commit,serial:frozen.serial,preferenceHash:hash(frozen.files.get('preferences/metadata.json')!),createdAt:frozen.createdAt,counts:frozen.counts,bytes:[...encrypted.values()].reduce((n,b)=>n+b.length,0)}
 }finally{rmSync(dir,{recursive:true,force:true})}
}

export async function knowledgeSnapshots(remote:string,key:string,root:string){
 await checkedRemote(remote);const dir=scratch(root)
 try{
  await git(dir,['init','-q']);const id=await head(dir,remote);if(!id)return []
  await git(dir,['fetch','--no-tags',remote,'refs/heads/knowledge'])
  const latest=(await git(dir,['rev-parse','FETCH_HEAD']) as GitResult).stdout.trim();if(latest!==id)throw new Error('Remote divergence')
  const log=(await git(dir,['log','--format=%H','-n','50',id]) as GitResult).stdout.trim().split('\n')
  const {enc}=keys(key),out:{commit:string;createdAt:number;counts:Record<string,number>}[]=[]
  for(const commit of log){const b=(await git(dir,['show',commit+':manifest.enc'],true)).stdout as Buffer;if(b.length>CHUNK*4+32)throw new Error('Oversized manifest');const m=JSON.parse(unseal(b,enc,'manifest-v1').toString()) as Manifest;if(m.format!=='ll3nn-knowledge'||m.version!==1)throw new Error('Unsupported snapshot');out.push({commit,createdAt:m.createdAt,counts:m.counts})}
  return out
 }finally{rmSync(dir,{recursive:true,force:true})}
}
