import {join} from 'node:path'
import {existsSync} from 'node:fs'
import {randomUUID} from 'node:crypto'
import type {LibraryManager} from './libraryManager'
import {assertTestPath,testContext} from './testIsolation'
import {confirmKnowledgeRepository,generateRecoveryKey,syncKnowledge,fetchKnowledge,knowledgeSnapshots,preferenceSignature} from './knowledge'
import {loadRecoveryKey,saveRecoveryKey} from './recoveryKey'
type Repo={account:string;repository:string;remote:string;private:true}
type Verified=Awaited<ReturnType<typeof syncKnowledge>>
type Config={repo:Repo;verified:Verified|null}
export class KnowledgeController{
 private checked:{repo:Repo;token:string;session:string}|null=null
 private keyPending:{key:string;token:string;session:string}|null=null
 private running=false
 private progress:string|null=null
 private failure:string|null=null
 constructor(private manager:()=>LibraryManager,private root:string){}
 private get l(){return this.manager().library}
 private config(){return this.l.getSetting<Config|null>('knowledgeConfig',null)}
 status(){const config=this.config(),serial=this.l.getSetting('changeSerial',0);return {config,busy:this.running,progress:this.progress,error:this.failure,pending:!!config&&(!config.verified||config.verified.serial!==serial||config.verified.preferenceHash!==preferenceSignature(this.l))}}
 private idle(){if(this.running)throw new Error('Knowledge operation already running')}
 async verify(repository:string){
  this.idle();const session=this.l.sessionId
  let repo:Repo
  if(testContext()){
   if(!/^[a-zA-Z0-9_.-]{1,100}$/.test(repository)||repository==='.'||repository==='..')throw new Error('Disposable repository name required')
   const dir=process.env.LL3NN_TEST_GIT_REMOTES;if(!dir)throw new Error('Test remote root required')
   const remote=join(dir,repository);assertTestPath(remote);if(!existsSync(remote))throw new Error('Disposable remote unavailable')
   repo={account:'fixture',repository,remote,private:true}
  }else repo=await confirmKnowledgeRepository(repository)
  if(this.l.sessionId!==session)throw new Error('Library changed')
  this.checked={repo,token:randomUUID(),session};this.keyPending=null
  return {account:repo.account,repository:repo.repository,token:this.checked.token,private:repo.private}
 }
 private checkedRepo(token:string){if(!this.checked||this.checked.token!==token||this.checked.session!==this.l.sessionId)throw new Error('Repository confirmation expired');return this.checked.repo}
 generate(token:string){this.idle();this.checkedRepo(token);const key=generateRecoveryKey();this.keyPending={key,token,session:this.l.sessionId};return key}
 async configure(token:string,key:string,confirmed:boolean,existing:boolean){
  this.idle();const repo=this.checkedRepo(token),l=this.l
  if(!confirmed||!existing&&(!this.keyPending||this.keyPending.token!==token||this.keyPending.key!==key||this.keyPending.session!==l.sessionId))throw new Error('Confirm independently saved recovery key')
  if(!/^[a-f0-9]{64}$/.test(key))throw new Error('Invalid recovery key')
  this.running=true;try{
   if(existing){await fetchKnowledge(repo.remote,key,this.root)}else{const snapshots=await knowledgeSnapshots(repo.remote,key,this.root);if(snapshots.length)throw new Error('Existing snapshots require recovery with their original key')}
   if(this.l!==l)throw new Error('Library changed')
   await saveRecoveryKey(repo.remote,key)
   if(this.l!==l)throw new Error('Library changed')
   // Existing remote must be recovered before any upload. Do not adopt its head for the current library.
   l.setSetting<Config>('knowledgeConfig',{repo,verified:null});this.checked=null;this.keyPending=null;this.failure=null;return this.status()
  }catch(e){this.failure=String(e);throw e}finally{this.running=false;this.progress=null}
 }
 async sync(){
  this.idle();const config=this.config();if(!config)throw new Error('Configure a verified private repository and saved recovery key first')
  const l=this.l;this.running=true;this.failure=null;this.progress='Preparing operation'
  try{const key=await loadRecoveryKey(config.repo.remote);if(this.l!==l)throw new Error('Library changed');const verified=await syncKnowledge(l,config.repo.remote,key,config.verified?.commit??null,this.root,undefined,undefined,stage=>{this.progress=stage});if(this.l!==l)throw new Error('Library changed during sync; remote must be inspected before retry');l.setSetting<Config>('knowledgeConfig',{repo:config.repo,verified});return verified}
  catch(e){this.failure=String(e);throw e}finally{this.running=false;this.progress=null}
 }
 async snapshots(){this.idle();const c=this.config();if(!c)throw new Error('Configure repository first');return knowledgeSnapshots(c.repo.remote,await loadRecoveryKey(c.repo.remote),this.root)}
 async restore(commit?:string){
  this.idle();const c=this.config();if(!c)throw new Error('Configure repository first');const l=this.l;this.running=true;this.failure=null;this.progress='Preparing operation'
  try{
   const decoded=await fetchKnowledge(c.repo.remote,await loadRecoveryKey(c.repo.remote),this.root,commit)
   if(this.l!==l)throw new Error('Library changed')
   const candidate=this.manager().prepareKnowledgeRestore(decoded.bundle)
   // A restored snapshot's verified head is only adopted by the separate restored library.
   const {openLibrary}=await import('./library');const r=openLibrary(candidate.path)
   try{r.setSetting<Config>('knowledgeConfig',{repo:c.repo,verified:{commit:decoded.commit,serial:decoded.bundle.serial,preferenceHash:preferenceSignature(r),createdAt:decoded.bundle.createdAt,counts:decoded.bundle.counts,bytes:0}})}finally{r.close()}
   return candidate
  }catch(e){this.failure=String(e);throw e}finally{this.running=false;this.progress=null}
 }
}
