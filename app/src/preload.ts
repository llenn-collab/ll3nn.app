import { contextBridge, ipcRenderer } from 'electron'
import type { Command, CommandResult } from './core/commands'
const api={
  freeze:()=>ipcRenderer.invoke('developer:freeze'),
  drafts:()=>ipcRenderer.invoke('developer:load'),
  saveDrafts:(notes:unknown)=>ipcRenderer.invoke('developer:save',notes),
  exportNotes:(notes:unknown)=>ipcRenderer.invoke('developer:export',notes),
  recordDiagnostic:(event:unknown)=>ipcRenderer.invoke('diagnostics:record',event),
  execute<C extends Command>(command:C):CommandResult<C>{
    const result=ipcRenderer.sendSync('library:execute',command)
    if(!result?.ok)throw new Error(result?.error??'Library unavailable')
    return result.value
  },
  knowledgeStatus:()=>ipcRenderer.invoke('knowledge:status'),
  verifyKnowledgeRepo:(repo:string)=>ipcRenderer.invoke('knowledge:verify',repo),
  generateKnowledgeKey:(token:string)=>ipcRenderer.invoke('knowledge:generate-key',token),
  configureKnowledge:(token:string,key:string,confirmed:boolean,existing:boolean)=>ipcRenderer.invoke('knowledge:configure',token,key,confirmed,existing),
  syncKnowledge:()=>ipcRenderer.invoke('knowledge:sync'),
  knowledgeSnapshots:()=>ipcRenderer.invoke('knowledge:snapshots'),
  restoreKnowledge:(commit?:string)=>ipcRenderer.invoke('knowledge:restore',commit),
  savePortable:(text:string,extension:string)=>ipcRenderer.invoke('portable:save',text,extension),
  agentHostStatus:()=>ipcRenderer.invoke('agent:host-status'),
  startAgentHost:()=>ipcRenderer.invoke('agent:start-host'),
  stopAgentHost:()=>ipcRenderer.invoke('agent:stop-host'),
  toggleFullscreen:()=>ipcRenderer.invoke('view:fullscreen'),
  chooseFile:()=>ipcRenderer.invoke('library:choose-file'),
  previewMedia:(url:string,youtube:boolean,refresh=false)=>ipcRenderer.invoke('media:preview',url,youtube,refresh),
  keepOffline:(id:string)=>ipcRenderer.invoke('media:offline',id),
  openExternal:(url:string)=>ipcRenderer.invoke('media:external',url),
  recoveryStatus:()=>ipcRenderer.invoke('recovery:status'),
  chooseBackup:()=>ipcRenderer.invoke('recovery:choose-backup'),
  manualBackup:()=>ipcRenderer.invoke('recovery:manual'),
  retryBackup:()=>ipcRenderer.invoke('recovery:retry'),
  prepareRestore:()=>ipcRenderer.invoke('recovery:prepare-restore'),
  inspectRestore:(token:string)=>ipcRenderer.invoke('recovery:inspect',token),
  candidateMedia:(token:string,hash:string)=>ipcRenderer.invoke('recovery:candidate-media',token,hash),
  returnPrevious:()=>ipcRenderer.invoke('recovery:return'),
  cancelRestore:(token:string)=>ipcRenderer.invoke('recovery:cancel',token),
  switchRestore:(token:string)=>ipcRenderer.invoke('recovery:switch',token),
  moveLibrary:()=>ipcRenderer.invoke('recovery:move'),
  clearPreviews:()=>ipcRenderer.invoke('media:clear-previews')
}
contextBridge.exposeInMainWorld('ll3nn',api)
