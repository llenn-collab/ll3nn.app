import type { Library } from './library'
import type { Proposal,ProposalReview,Resolutions,PushOptions } from './review'
import type { Document, Geometry, Placement, Workspace, WorkspaceKind, WorkspaceView } from './types'
export type Theme='system'|'light'|'dark'
export type Command =
  | {type:'list'}
  | {type:'read';id:string}
  | {type:'create';kind:WorkspaceKind;name:string}
  | {type:'rename';id:string;name:string}
  | {type:'add';workspaceId:string;geometry:Geometry;content:Document}
  | {type:'edit';id:string;content:Document;groupTyping?:boolean}
  | {type:'arrange';id:string;geometry:Partial<Geometry>}
  | {type:'undo'|'redo';workspaceId:string}
  | {type:'pull';sourceId:string;destination:string;geometry:Geometry;expectedRevisionId:string}
  | {type:'push';sourceIds:string[];destinations:string[];options?:PushOptions}
  | {type:'proposals';workspaceId:string;direction?:'incoming'|'outgoing'|'all'}
  | {type:'review';id:string}
  | {type:'accept';id:string;token:string;choices?:Resolutions}
  | {type:'reject';id:string;token:string}
  | {type:'getPreferences'}
  | {type:'theme';value:Theme}
  | {type:'activeWorkspace';id:string}
export type Preferences={theme:Theme;activeWorkspace:string|null}
export type CommandResult<C extends Command> =
  C extends {type:'list'}?Workspace[]:
  C extends {type:'read'}?WorkspaceView:
  C extends {type:'create'|'rename'}?Workspace:
  C extends {type:'add'|'edit'|'arrange'|'pull'}?Placement:
  C extends {type:'push'|'proposals'}?Proposal[]:
  C extends {type:'review'}?ProposalReview:
  C extends {type:'accept'|'reject'}?Proposal:
  C extends {type:'undo'|'redo'}?boolean:
  C extends {type:'getPreferences'}?Preferences:
  C extends {type:'theme'}?Theme:
  C extends {type:'activeWorkspace'}?string:never
export function execute<C extends Command>(l:Library,command:C):CommandResult<C>{
  if(!command||typeof command!=='object'||typeof command.type!=='string')throw new Error('Invalid command')
  let value:unknown
  switch(command.type){
    case 'list': value=l.listWorkspaces();break
    case 'read': value=l.readWorkspace(command.id);break
    case 'create': value=l.createWorkspace(command.kind,command.name);break
    case 'rename': value=l.renameWorkspace(command.id,command.name);break
    case 'add': value=l.add(command.workspaceId,command.geometry,command.content);break
    case 'edit': value=l.edit(command.id,command.content,command.groupTyping===true);break
    case 'arrange': value=l.arrange(command.id,command.geometry);break
    case 'undo': value=l.undo(command.workspaceId);break
    case 'redo': value=l.redo(command.workspaceId);break
    case 'pull': value=l.pull(command.sourceId,command.destination,command.geometry,command.expectedRevisionId);break
    case 'push': value=l.push(command.sourceIds,command.destinations,command.options);break
    case 'proposals': value=l.listProposals(command.workspaceId,command.direction);break
    case 'review': value=l.review(command.id);break
    case 'accept': value=l.accept(command.id,command.token,command.choices);break
    case 'reject': value=l.reject(command.id,command.token);break
    case 'getPreferences': value={theme:l.getSetting<Theme>('theme','system'),activeWorkspace:l.getSetting<string|null>('activeWorkspace',null)};break
    case 'theme': if(!['system','light','dark'].includes(command.value))throw new Error('Invalid theme');value=l.setSetting('theme',command.value);break
    case 'activeWorkspace': l.workspace(command.id);value=l.setSetting('activeWorkspace',command.id);break
    default: throw new Error('Unknown command')
  }
  return value as CommandResult<C>
}
