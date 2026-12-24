import {test,expect} from 'vitest'
import {join} from 'node:path'
import {randomUUID} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import {testContext} from '../src/core/testIsolation'
import {openLibrary} from '../src/core/library'
import {AgentService} from '../src/core/agents'
import {textDocument} from '../src/core/types'
import {freezeKnowledge,encryptKnowledge,decryptKnowledge,restoreKnowledge,generateRecoveryKey,syncKnowledge,fetchKnowledge} from '../src/core/knowledge'
const root=()=>testContext()!.root
const path=(suffix:string)=>join(root(),randomUUID()+suffix)
test('encrypted ICM snapshot preserves canonical data and assets, excludes capability hashes, rejects corruption and wrong keys',()=>{
 const l=openLibrary(':memory:')
 try{
 const w=l.createWorkspace('Canvas','PRIVATE-MARKER-7'),p=l.add(w.id,{x:0,y:0,width:220},textDocument('SECRET CONTENT 74'));l.commitWorkspace(w.id,'historical');l.trash([p.id])
 const a=l.createWorkspace('Universe','A'),q=l.importImage(a.id,{x:0,y:0,width:200},Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLbtAAAAABJRU5ErkJggg==','base64'),'image/png')
 const svc=new AgentService(l),g=svc.grant('agent',[a.id],'Create');svc.dispatch(g.token,{type:'submit',requestId:'one',title:'proposal',workspaceId:a.id,changes:[{id:'a',operation:'add',geometry:{x:0,y:0,width:120},content:textDocument('staged'),dependencies:[]}]})
 l.setSetting('theme','dark');l.setSetting('localSecret','DO-NOT-SYNC')
 const key=generateRecoveryKey(),frozen=freezeKnowledge(l),encrypted=encryptKnowledge(frozen,key)
 expect([...encrypted.values()].map(b=>b.toString()).join('')).not.toContain('PRIVATE-MARKER-7')
 expect([...encrypted.values()].map(b=>b.toString()).join('')).not.toContain(g.token)
 const decoded=decryptKnowledge(encrypted,key);expect(decoded.files.has('AGENTS.md')).toBe(true);expect(decoded.files.has('CONTEXT.md')).toBe(true)
 expect(()=>decryptKnowledge(encrypted,generateRecoveryKey())).toThrow()
 const damaged=new Map(encrypted),file=[...damaged.keys()].find(x=>x.startsWith('objects/'))!;damaged.set(file,Buffer.from('tampered'));expect(()=>decryptKnowledge(damaged,key)).toThrow()
 damaged.delete(file);expect(()=>decryptKnowledge(damaged,key)).toThrow()
 const target=path('.sqlite');restoreKnowledge(decoded,target);const r=openLibrary(target)
 try{expect(r.readWorkspace(a.id)).toEqual(l.readWorkspace(a.id));expect(r.bin(w.id)).toEqual(l.bin(w.id));expect(r.listCommits(w.id)).toEqual(l.listCommits(w.id));expect(r.media(q.mediaHash!)!.bytes).toEqual(l.media(q.mediaHash!)!.bytes);expect(new AgentService(r).requests()).toEqual(svc.requests());expect(new AgentService(r).grants()).toEqual([]);expect(r.getSetting('theme','')).toBe('dark');expect(r.getSetting('localSecret',null)).toBe(null)}finally{r.close()}
 }finally{l.close()}
})
test('manual Git fixture sync verifies remote head, independent restore, divergence and quota',async()=>{
 const remote=path('.git');execFileSync('git',['init','--bare',remote]);const l=openLibrary(':memory:')
 try{
 const w=l.createWorkspace('Canvas','PRIVATE-GIT-MARKER'),p=l.add(w.id,{x:0,y:0,width:200},textDocument('hidden'));const key=generateRecoveryKey()
 await expect(syncKnowledge(l,remote,key,null,root(),10)).rejects.toThrow(/quota/i)
 const one=await syncKnowledge(l,remote,key,null,root());expect(one.commit).toMatch(/^[a-f0-9]{40}$/)
 const remoteTree=execFileSync('git',['--git-dir='+remote,'ls-tree','-r','--name-only',one.commit],{encoding:'utf8'})
 expect(remoteTree).not.toContain('PRIVATE-GIT-MARKER');expect(remoteTree).toContain('manifest.enc');expect(remoteTree).not.toContain('.sqlite')
 const decoded=await fetchKnowledge(remote,key,root());const target=path('.sqlite');restoreKnowledge(decoded.bundle,target)
 const r=openLibrary(target);try{expect(r.readWorkspace(w.id)).toEqual(l.readWorkspace(w.id))}finally{r.close()}
 l.edit(p.id,textDocument('later'))
 await expect(syncKnowledge(l,remote,key,null,root())).rejects.toThrow(/diverg/i)
 const two=await syncKnowledge(l,remote,key,one.commit,root());expect(two.commit).not.toBe(one.commit)
 await expect(fetchKnowledge(remote,generateRecoveryKey(),root())).rejects.toThrow()
 }finally{l.close()}
},30000)

test('interruption preserves verified head; edits after freeze remain pending; historical restore works',async()=>{
 const remote=path('.git');execFileSync('git',['init','--bare',remote]);const l=openLibrary(':memory:')
 try{
  const w=l.createWorkspace('Canvas','Frozen'),p=l.add(w.id,{x:1,y:2,width:200},textDocument('first')),key=generateRecoveryKey()
  const one=await syncKnowledge(l,remote,key,null,root())
  l.edit(p.id,textDocument('second'))
  await expect(syncKnowledge(l,remote,key,one.commit,root(),undefined,()=>{throw new Error('injected interruption')})).rejects.toThrow('injected interruption')
  expect((await fetchKnowledge(remote,key,root())).commit).toBe(one.commit)
  const two=await syncKnowledge(l,remote,key,one.commit,root(),undefined,()=>{l.edit(p.id,textDocument('third'))})
  expect(two.serial).toBeLessThan(l.getSetting('changeSerial',0))
  const latest=await fetchKnowledge(remote,key,root()),old=await fetchKnowledge(remote,key,root(),one.commit)
  for(const [snapshot,expected] of [[latest,'second'],[old,'first']] as const){
   const target=path('.sqlite');restoreKnowledge(snapshot.bundle,target);const r=openLibrary(target)
   try{expect(r.placement(p.id).content).toEqual(textDocument(expected))}finally{r.close()}
  }
 }finally{l.close()}
},30000)

test('controller requires independent key confirmation and explicit sync, restores into separate profile',async()=>{
 const {LibraryManager}=await import('../src/core/libraryManager'),{KnowledgeController}=await import('../src/core/knowledgeController')
 const {spawnSync}=await import('node:child_process')
 const name=randomUUID()+'.git',remote=join(process.env.LL3NN_TEST_GIT_REMOTES!,name);execFileSync('git',['init','--bare',remote])
 const a=new LibraryManager(path('-profile')),b=new LibraryManager(path('-profile'))
 try{
  const w=a.library.createWorkspace('Canvas','Recoverable'),c=new KnowledgeController(()=>a,root())
  const verified=await c.verify(name),key=c.generate(verified.token)
  await expect(c.configure(verified.token,key,false,false)).rejects.toThrow(/confirm/i)
  await c.configure(verified.token,key,true,false)
  expect(spawnSync('git',['--git-dir='+remote,'show-ref']).status).toBe(1)
  const uploaded=await c.sync();expect(c.status().pending).toBe(false)
  const fresh=new KnowledgeController(()=>b,root()),remoteVerified=await fresh.verify(name)
  await fresh.configure(remoteVerified.token,key,true,true)
  expect(b.library.listWorkspaces()).toEqual([])
  const candidate=await fresh.restore(uploaded.commit)
  expect(b.library.listWorkspaces()).toEqual([])
  expect(b.inspectCandidate(candidate.token).map(x=>x.id)).toEqual([w.id])
  b.switchRestore(candidate.token);expect(b.library.listWorkspaces().map(x=>x.id)).toEqual([w.id])
  b.returnPrevious();expect(b.library.listWorkspaces()).toEqual([])
 }finally{a.close();b.close()}
},30000)
