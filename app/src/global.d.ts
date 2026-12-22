import type { Command,CommandResult } from './core/commands'
import type {Candidate,RecoveryStatus} from './core/libraryManager'
import type {Library,Commit} from './core/library'
import type {WorkspaceView,Placement} from './core/types'
import type {Proposal} from './core/review'
declare global{
  const MAIN_WINDOW_VITE_DEV_SERVER_URL:string|undefined
  const MAIN_WINDOW_VITE_NAME:string
  interface Window{
    ll3nn:{execute<C extends Command>(command:C):CommandResult<C>;toggleFullscreen():Promise<void>;chooseFile():Promise<null>;previewMedia(url:string,youtube:boolean,refresh?:boolean):Promise<string|null>;keepOffline(id:string):Promise<void>;openExternal(url:string):Promise<void>;
    recoveryStatus():Promise<RecoveryStatus&{previewBytes:number;storage:ReturnType<Library['storage']>}>;
    chooseBackup():Promise<RecoveryStatus>;manualBackup():Promise<string>;retryBackup():Promise<string|null>;
    prepareRestore():Promise<Candidate|null>;inspectRestore(token:string):Promise<(WorkspaceView&{bin:Placement[];commits:Commit[];proposals:Proposal[]})[]>;
    candidateMedia(token:string,hash:string):Promise<string|null>;returnPrevious():Promise<RecoveryStatus>;cancelRestore(token:string):Promise<RecoveryStatus>;switchRestore(token:string):Promise<RecoveryStatus>;moveLibrary():Promise<RecoveryStatus|null>;clearPreviews():Promise<void>}
  }
}
export {}
