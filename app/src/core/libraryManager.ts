import {restoreKnowledge,type KnowledgeBundle} from './knowledge'
import {existsSync,mkdirSync,readFileSync,writeFileSync,renameSync,openSync,closeSync,fsyncSync,unlinkSync} from 'node:fs'
import {join,dirname,resolve} from 'node:path'
import {randomUUID} from 'node:crypto'
import {openLibrary,type Library} from './library'
import {assertTestPath} from './testIsolation'
import {backup,restore,snapshotTo,verifyLibrary,type LibrarySummary} from './backup'
type State={libraryPath:string;previousLibraryPath?:string;backupFolder:string|null;lastAutomatic:number|null;lastSerial:number|null;lastBackup:string|null;lastError:string|null}
export type RecoveryStatus=State & {changeSerial:number}
export type Candidate={token:string;path:string;summary:LibrarySummary}
export class LibraryManager{
 private state:State
 private readonly locator:string
 private readonly home:string
 private candidate:Candidate|null=null
 library:Library
 constructor(home:string,override?:string){
  assertTestPath(home);if(override!==undefined)assertTestPath(override)
  this.home=home;mkdirSync(home,{recursive:true})
  this.locator=join(home,'library-location.json')
  this.state={libraryPath:resolve(override??join(home,'library.sqlite')),backupFolder:null,lastAutomatic:null,lastSerial:null,lastBackup:null,lastError:null}
  assertTestPath(this.locator)
  if(!override&&existsSync(this.locator)){
   const saved=JSON.parse(readFileSync(this.locator,'utf8')) as Partial<State>
   if(typeof saved.libraryPath!=='string')throw new Error('Saved library path is invalid')
   assertTestPath(saved.libraryPath)
   if(!existsSync(saved.libraryPath))throw new Error('Saved library is unavailable: '+saved.libraryPath)
   this.state={...this.state,...saved}
  }
  if(override)this.locator=join(dirname(resolve(override)),'.test-library-location.json')
  assertTestPath(this.locator)
  this.library=openLibrary(this.state.libraryPath)
 }
 private persist(next:State=this.state){
  assertTestPath(this.locator)
  const temporary=this.locator+'.'+randomUUID()+'.partial'
  try{
   writeFileSync(temporary,JSON.stringify(next,null,2),{mode:0o600})
   const fd=openSync(temporary,'r');try{fsyncSync(fd)}finally{closeSync(fd)}
   renameSync(temporary,this.locator)
   this.state=next
  }finally{if(existsSync(temporary))unlinkSync(temporary)}
 }
 status():RecoveryStatus{return {...this.state,changeSerial:this.library.getSetting('changeSerial',0)}}
 chooseBackup(folder:string){assertTestPath(folder);this.persist({...this.state,backupFolder:resolve(folder),lastAutomatic:null,lastSerial:null,lastError:null});return this.status()}
 manual(){return this.runBackup(false)}
 automatic(now=Date.now(),force=false){
  if(!this.state.backupFolder)return null
  const serial=this.library.getSetting('changeSerial',0)
  if(serial===this.state.lastSerial)return null
  if(!force&&this.state.lastAutomatic!==null&&now-this.state.lastAutomatic<86400000)return null
  try{return this.runBackup(true,now)}catch{return null}
 }
 private runBackup(automatic:boolean,now=Date.now()){
  if(!this.state.backupFolder)throw new Error('Choose a backup folder first')
  try{
   const path=backup(this.library,this.state.backupFolder,automatic)
   this.persist({...this.state,lastBackup:path,lastError:null,...(automatic?{lastAutomatic:now,lastSerial:this.library.getSetting('changeSerial',0)}:{})})
   return path
  }catch(e){this.persist({...this.state,lastError:e instanceof Error?e.message:String(e)});throw e}
 }
 prepareKnowledgeRestore(bundle:KnowledgeBundle):Candidate{
  const folder=join(this.home,'restored-libraries','knowledge-'+randomUUID());assertTestPath(folder);mkdirSync(folder,{recursive:true,mode:0o700})
  const path=join(folder,'library.sqlite'),summary=restoreKnowledge(bundle,path)
  this.candidate={token:randomUUID(),path,summary};return this.candidate
 }
 prepareRestore(source:string):Candidate{
  assertTestPath(source)
  const folder=join(this.home,'restored-libraries',new Date().toISOString().replace(/[:.]/g,'-')+'-'+randomUUID())
  assertTestPath(folder);mkdirSync(folder,{recursive:true})
  const path=join(folder,'library.sqlite'),summary=restore(source,path)
  const test=openLibrary(path);test.close()
  this.candidate={token:randomUUID(),path,summary};return this.candidate
 }
 inspectCandidate(token:string){
  if(this.candidate?.token!==token)throw new Error('Restore candidate expired')
  const l=openLibrary(this.candidate.path);try{return [...l.listWorkspaces(),...l.listTrashedWorkspaces()].map(w=>({...l.readWorkspace(w.id,true),bin:l.bin(w.id,true),commits:l.listCommits(w.id,true),proposals:l.listProposals(w.id,'all',true)}))}finally{l.close()}
 }
 candidateMedia(token:string,hash:string){
  if(this.candidate?.token!==token)throw new Error('Restore candidate expired')
  const l=openLibrary(this.candidate.path);try{const m=l.media(hash);return m?'data:'+m.mime+';base64,'+m.bytes.toString('base64'):null}finally{l.close()}
 }
 returnPrevious(){
  const path=this.state.previousLibraryPath;if(path)assertTestPath(path);if(!path||!existsSync(path))throw new Error('Previous library unavailable')
  verifyLibrary(path);this.switchPath(path);return this.status()
 }
 cancelRestore(token:string){if(this.candidate?.token===token)this.candidate=null;return this.status()}
 switchRestore(token:string){
  if(this.candidate?.token!==token)throw new Error('Restore candidate expired')
  this.switchPath(this.candidate.path);this.candidate=null;return this.status()
 }
 move(folder:string){
  const target=join(resolve(folder),'ll3nn-library.sqlite')
  snapshotTo(this.library,target);this.switchPath(target);return this.status()
 }
 private switchPath(path:string){
  const next=openLibrary(path)
  try{this.persist({...this.state,libraryPath:path,previousLibraryPath:this.state.libraryPath,lastSerial:null,lastAutomatic:null,lastError:null})}catch(e){next.close();throw e}
  const old=this.library;this.library=next;old.close()
 }
 close(){this.library.close()}
}
