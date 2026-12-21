import type { Library } from './library'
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
  | {type:'getPreferences'}
  | {type:'theme';value:Theme}
  | {type:'activeWorkspace';id:string}
export type Preferences={theme:Theme;activeWorkspace:string|null}
export type CommandResult<C extends Command> =
  C extends {type:'list'}?Workspace[]:
  C extends {type:'read'}?WorkspaceView:
  C extends {type:'create'|'rename'}?Workspace:
  C extends {type:'add'|'edit'|'arrange'}?Placement:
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
    case 'getPreferences': value={theme:l.getSetting<Theme>('theme','system'),activeWorkspace:l.getSetting<string|null>('activeWorkspace',null)};break
    case 'theme': if(!['system','light','dark'].includes(command.value))throw new Error('Invalid theme');value=l.setSetting('theme',command.value);break
    case 'activeWorkspace': l.workspace(command.id);value=l.setSetting('activeWorkspace',command.id);break
    default: throw new Error('Unknown command')
  }
  return value as CommandResult<C>
}
