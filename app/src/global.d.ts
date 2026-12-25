import type {Note} from './developer'
import type {KnowledgeController} from './core/knowledgeController'
import type { Command,CommandResult } from './core/commands'
import type {Candidate,RecoveryStatus} from './core/libraryManager'
import type {Library,Commit} from './core/library'
import type {WorkspaceView,Placement} from './core/types'
import type {Proposal} from './core/review'
declare global{
  const MAIN_WINDOW_VITE_DEV_SERVER_URL:string|undefined
  const MAIN_WINDOW_VITE_NAME:string
  interface Window{
    ll3nn:{
      freeze():Promise<string>
      drafts():Promise<Note[]>
      saveDrafts(notes:Note[]):Promise<void>
      exportNotes(notes:Note[]):Promise<string|null>
      recordDiagnostic(event:unknown):Promise<boolean>;knowledgeStatus():Promise<ReturnType<KnowledgeController['status']>>;
      verifyKnowledgeRepo(repo:string):ReturnType<KnowledgeController['verify']>;
      generateKnowledgeKey(token:string):Promise<string>;
      configureKnowledge(token:string,key:string,confirmed:boolean,existing:boolean):ReturnType<KnowledgeController['configure']>;
      syncKnowledge():ReturnType<KnowledgeController['sync']>;
      knowledgeSnapshots():ReturnType<KnowledgeController['snapshots']>;
      restoreKnowledge(commit?:string):ReturnType<KnowledgeController['restore']>;
      savePortable(text:string,extension:string):Promise<boolean>;
      agentHostStatus():Promise<{path:string|null;active:boolean}>;startAgentHost():Promise<{path:string|null;active:boolean}>;stopAgentHost():Promise<{path:string|null;active:boolean}>;execute<C extends Command>(command:C):CommandResult<C>;toggleFullscreen():Promise<void>;chooseFile():Promise<null>;previewMedia(url:string,youtube:boolean,refresh?:boolean):Promise<string|null>;keepOffline(id:string):Promise<void>;openExternal(url:string):Promise<void>;
    recoveryStatus():Promise<RecoveryStatus&{previewBytes:number;storage:ReturnType<Library['storage']>}>;
    chooseBackup():Promise<RecoveryStatus>;manualBackup():Promise<string>;retryBackup():Promise<string|null>;
    prepareRestore():Promise<Candidate|null>;inspectRestore(token:string):Promise<(WorkspaceView&{bin:Placement[];commits:Commit[];proposals:Proposal[]})[]>;
    candidateMedia(token:string,hash:string):Promise<string|null>;returnPrevious():Promise<RecoveryStatus>;cancelRestore(token:string):Promise<RecoveryStatus>;switchRestore(token:string):Promise<RecoveryStatus>;moveLibrary():Promise<RecoveryStatus|null>;clearPreviews():Promise<void>}
  }
}
export {}
