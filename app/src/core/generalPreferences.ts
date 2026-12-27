import type {Workspace,WorkspaceKind} from './types'
import type {Navigation} from './commands'
export type GeneralPreferences={startup:'last'|'workspace'|'project';startupWorkspaceId:string|null;startupProjectId:string|null;defaultKind:WorkspaceKind;defaultProjectId:string|null;captureWorkspaceId:string|null;restoreCamera:boolean;startupPanel:'remember'|'sidebar'|'details'|'neither';defaultName:string;externalLinks:'preview'|'browser'}
const id=(v:unknown)=>typeof v==='string'&&v.trim()?v:null
export function normalizeGeneral(raw:unknown):GeneralPreferences{
 const p=raw&&typeof raw==='object'?raw as Partial<GeneralPreferences>:{}
 return {startup:p.startup==='workspace'||p.startup==='project'?p.startup:'last',startupWorkspaceId:id(p.startupWorkspaceId),startupProjectId:id(p.startupProjectId),defaultKind:p.defaultKind==='Universe'?'Universe':'Canvas',defaultProjectId:id(p.defaultProjectId),captureWorkspaceId:id(p.captureWorkspaceId),restoreCamera:typeof p.restoreCamera==='boolean'?p.restoreCamera:true,startupPanel:p.startupPanel==='sidebar'||p.startupPanel==='details'||p.startupPanel==='neither'?p.startupPanel:'remember',defaultName:typeof p.defaultName==='string'?p.defaultName.slice(0,200):'',externalLinks:p.externalLinks==='browser'?'browser':'preview'}
}
export function resolveStartup(p:GeneralPreferences,live:Workspace[],nav:Navigation,last:string|null):string|null{
 const has=(id:string|null)=>live.some(w=>w.id===id)
 if(p.startup==='workspace'&&has(p.startupWorkspaceId))return p.startupWorkspaceId
 if(p.startup==='project'&&nav.projects.some(q=>q.id===p.startupProjectId)){
  const members=live.filter(w=>nav.membership[w.id]===p.startupProjectId)
  const recent=nav.recent.find(id=>members.some(w=>w.id===id))
  if(recent)return recent
  if(members.length)return members[0].id
 }
 return has(last)?last:live[0]?.id??null
}
export function resolveCreationDefaults(p:GeneralPreferences,nav:Navigation,active:string|null,explicit?:Partial<{kind:WorkspaceKind;projectId:string|null;name:string}>){
 const current=active?nav.membership[active]??null:null
 const project=nav.projects.some(q=>q.id===p.defaultProjectId)?p.defaultProjectId:current
 return {kind:explicit?.kind??p.defaultKind,projectId:explicit?.projectId!==undefined?explicit.projectId:project,name:explicit?.name??p.defaultName}
}
export function resolveCaptureDestination(p:GeneralPreferences,live:Workspace[],active:string|null,explicit?:string):string|null{
 const has=(id:string|null|undefined)=>live.some(w=>w.id===id)
 if(explicit!==undefined)return has(explicit)?explicit:has(active)?active:live[0]?.id??null
 return has(p.captureWorkspaceId)?p.captureWorkspaceId:has(active)?active:live[0]?.id??null
}
