import type {SearchResult} from './search'
import type { Library,Commit,CaptureEntry,ArrangeMode } from './library'
import type { Proposal,ProposalReview,Resolutions,PushOptions } from './review'
import type { Document, Geometry, Placement, Workspace, WorkspaceKind, WorkspaceView, Crop, Connection, Section, SectionPatch, ConnectionStyle } from './types'
import {defaultUISettings,readUISettings,updateUISettings,type UISettings} from './preferences'
export {defaultUISettings,type UISettings} from './preferences'
export type Theme='system'|'light'|'dark'
export type Command =
  | {type:'list'}
  | {type:'listTrashedWorkspaces'}
  | {type:'workspaceTrashImpact';id:string}
  | {type:'trashWorkspace';id:string;token:string}
  | {type:'restoreWorkspace';id:string}
  | {type:'read';id:string}
  | {type:'create';kind:WorkspaceKind;name:string}
  | {type:'rename';id:string;name:string}
  | {type:'add';workspaceId:string;geometry:Geometry;content:Document}
  | {type:'edit';id:string;content:Document;groupTyping?:boolean;expectedRevisionId?:string}
  | {type:'librarySession'}
  | {type:'captureBatch';workspaceId:string;geometry:Geometry;entries:CaptureEntry[];requestId:string;session:string}
  | {type:'arrangeSelection';ids:string[];mode:ArrangeMode;dx?:number;dy?:number}
  | {type:'transformSelection';ids:string[];anchor:{x:number;y:number};delta:{x:number;y:number};scale:number;sectionId?:string|null}
  | {type:'createSection';workspaceId:string;title:string;geometry:Geometry&{height:number};ids?:string[];parentId?:string|null}
  | {type:'updateSection';id:string;patch:SectionPatch}
  | {type:'deleteSection';id:string;deleteContents?:boolean}
  | {type:'styleConnection';id:string;patch:Partial<ConnectionStyle>}
  | {type:'duplicateSelection';ids:string[]}
  | {type:'cameraState'}
  | {type:'setCamera';id:string;camera:{x:number;y:number;scale:number};session:string}
  | {type:'navigation'}
  | {type:'pinWorkspace';id:string}
  | {type:'arrange';id:string;geometry:Partial<Geometry>}
  | {type:'undo'|'redo';workspaceId:string}
  | {type:'pull';sourceId:string;destination:string;geometry:Geometry;expectedRevisionId:string}
  | {type:'push';sourceIds:string[];destinations:string[];options?:PushOptions}
  | {type:'proposals';workspaceId:string;direction?:'incoming'|'outgoing'|'all'}
  | {type:'review';id:string}
  | {type:'accept';id:string;token:string;choices?:Resolutions;acknowledgeDependencies?:boolean}
  | {type:'reject';id:string;token:string}
  | {type:'search';query:string}
  | {type:'flags';ids:string[];patch:{locked?:boolean;converted?:boolean;groupId?:string|null}}
  | {type:'group'|'tidy'|'breakSharing';ids:string[]}
  | {type:'connect';fromId:string;toId:string;explanation?:string}
  | {type:'removeConnection';id:string}
  | {type:'removedConnections';id:string}
  | {type:'trash'|'restoreBin';ids:string[]}
  | {type:'bin';id:string}|{type:'clearBin';id:string}|{type:'listCommits';id:string}
  | {type:'commit';id:string;label:string}
  | {type:'readCommit';id:string}
  | {type:'pullFromCommit';commitId:string;placementId:string;destination:string;geometry:Geometry}
  | {type:'fork';id:string;name:string;commitId?:string}
  | {type:'updatePush';ids:string[]}
  | {type:'withdraw';id:string}
  | {type:'addReference';workspaceId:string;geometry:Geometry;url:string;kind:'image'|'link'}
  | {type:'importImage';workspaceId:string;geometry:Geometry;bytes:Uint8Array;mime:string}
  | {type:'repairOriginal';id:string;bytes:Uint8Array;mime:string;session:string}
  | {type:'editConnection';id:string;explanation:string}
  | {type:'media';hash:string}
  | {type:'crop';id:string;crop:Crop|null}
  | {type:'storage'}
  | {type:'getPreferences'}
  | {type:'uiSettings'}
  | {type:'setUISettings';patch:Partial<UISettings>}
  | {type:'theme';value:Theme}
  | {type:'activeWorkspace';id:string}
export type CameraState=Record<string,{x:number;y:number;scale:number}>
export type Navigation={recent:string[];pinned:string[]}
export type Preferences={theme:Theme;activeWorkspace:string|null}
export type CommandResult<C extends Command> =
  C extends {type:'librarySession'}?string:
  C extends {type:'cameraState'|'setCamera'}?CameraState:
  C extends {type:'navigation'|'pinWorkspace'}?Navigation:
  C extends {type:'captureBatch'|'arrangeSelection'|'transformSelection'|'duplicateSelection'}?Placement[]:
  C extends {type:'list'|'listTrashedWorkspaces'}?Workspace[]:
  C extends {type:'workspaceTrashImpact'}?ReturnType<Library['workspaceTrashImpact']>:
  C extends {type:'trashWorkspace'|'restoreWorkspace'}?Workspace:
  C extends {type:'read'|'readCommit'}?WorkspaceView:
  C extends {type:'create'|'rename'|'fork'}?Workspace:
  C extends {type:'add'|'edit'|'arrange'|'pull'|'pullFromCommit'|'importImage'|'addReference'|'crop'|'repairOriginal'}?Placement:
  C extends {type:'push'|'proposals'|'updatePush'}?Proposal[]:
  C extends {type:'review'}?ProposalReview:
  C extends {type:'accept'|'reject'|'withdraw'}?Proposal:
  C extends {type:'search'}?SearchResult[]:
  C extends {type:'flags'|'group'|'tidy'|'breakSharing'|'bin'}?Placement[]:
  C extends {type:'connect'|'editConnection'|'styleConnection'}?Connection:
  C extends {type:'createSection'|'updateSection'}?Section:
  C extends {type:'removedConnections'}?Connection[]:
  C extends {type:'commit'}?Commit:
  C extends {type:'listCommits'}?Commit[]:
  C extends {type:'media'}?string|null:
  C extends {type:'storage'}?ReturnType<Library['storage']>:
  C extends {type:'undo'|'redo'|'trash'|'restoreBin'|'clearBin'|'removeConnection'|'deleteSection'}?boolean:
  C extends {type:'getPreferences'}?Preferences:
  C extends {type:'uiSettings'|'setUISettings'}?UISettings:
  C extends {type:'theme'}?Theme:
  C extends {type:'activeWorkspace'}?string:never
export function execute<C extends Command>(l:Library,command:C):CommandResult<C>{
  if(!command||typeof command!=='object'||typeof command.type!=='string')throw new Error('Invalid command')
  let value:unknown
  switch(command.type){
    case 'list': value=l.listWorkspaces();break
    case 'listTrashedWorkspaces':value=l.listTrashedWorkspaces();break
    case 'workspaceTrashImpact':value=l.workspaceTrashImpact(command.id);break
    case 'trashWorkspace':value=l.trashWorkspace(command.id,command.token);break
    case 'restoreWorkspace':value=l.restoreWorkspace(command.id);break
    case 'read': value=l.readWorkspace(command.id);break
    case 'create': value=l.createWorkspace(command.kind,command.name);break
    case 'rename': value=l.renameWorkspace(command.id,command.name);break
    case 'add': value=l.add(command.workspaceId,command.geometry,command.content);break
    case 'edit': value=l.edit(command.id,command.content,command.groupTyping===true,command.expectedRevisionId);break
    case 'librarySession':value=l.sessionId;break
    case 'captureBatch':value=l.captureBatch(command.workspaceId,command.geometry,command.entries,command.requestId,command.session);break
    case 'arrangeSelection':value=l.arrangeSelection(command.ids,command.mode,command.dx,command.dy);break
    case 'transformSelection':value=l.transformSelection(command.ids,command.anchor,command.delta,command.scale,command.sectionId);break
    case 'createSection':value=l.createSection(command.workspaceId,command.title,command.geometry,command.ids,command.parentId);break
    case 'updateSection':value=l.updateSection(command.id,command.patch);break
    case 'deleteSection':value=l.deleteSection(command.id,command.deleteContents===true);break
    case 'styleConnection':value=l.styleConnection(command.id,command.patch);break
    case 'duplicateSelection':value=l.duplicateSelection(command.ids);break
    case 'cameraState':value=l.getSetting<CameraState>('cameras',{});break
    case 'setCamera':{
      if(command.session!==l.sessionId)throw new Error('Library changed')
      l.workspace(command.id);const c=command.camera
      if(![c.x,c.y,c.scale].every(Number.isFinite)||c.scale<0.05||c.scale>5)throw new Error('Invalid camera')
      value=l.setSetting('cameras',{...l.getSetting<CameraState>('cameras',{}),[command.id]:c});break
    }
    case 'navigation':value=l.getSetting<Navigation>('navigation',{recent:[],pinned:[]});break
    case 'pinWorkspace':{
      l.workspace(command.id);const n=l.getSetting<Navigation>('navigation',{recent:[],pinned:[]})
      value=l.setSetting('navigation',{...n,pinned:n.pinned.includes(command.id)?n.pinned.filter(id=>id!==command.id):[...n.pinned,command.id]});break
    }
    case 'arrange': value=l.arrange(command.id,command.geometry);break
    case 'undo': value=l.undo(command.workspaceId);break
    case 'redo': value=l.redo(command.workspaceId);break
    case 'pull': value=l.pull(command.sourceId,command.destination,command.geometry,command.expectedRevisionId);break
    case 'push': value=l.push(command.sourceIds,command.destinations,command.options);break
    case 'proposals': value=l.listProposals(command.workspaceId,command.direction);break
    case 'review': value=l.review(command.id);break
    case 'accept': value=l.accept(command.id,command.token,command.choices,command.acknowledgeDependencies);break
    case 'reject': value=l.reject(command.id,command.token);break
    case 'search': value=l.search(command.query);break
    case 'flags': value=l.flags(command.ids,command.patch);break
    case 'group': value=l.group(command.ids);break
    case 'tidy': value=l.tidy(command.ids);break
    case 'breakSharing': value=l.breakSharing(command.ids);break
    case 'connect': value=l.connect(command.fromId,command.toId,command.explanation);break
    case 'removedConnections': value=l.removedConnections(command.id);break
    case 'removeConnection': value=l.removeConnection(command.id);break
    case 'trash': value=l.trash(command.ids);break
    case 'restoreBin': value=l.restoreBin(command.ids);break
    case 'bin': value=l.bin(command.id);break
    case 'clearBin': value=l.clearBin(command.id);break
    case 'commit': value=l.commitWorkspace(command.id,command.label);break
    case 'listCommits': value=l.listCommits(command.id);break
    case 'readCommit': value=l.readCommit(command.id);break
    case 'pullFromCommit': value=l.pullFromCommit(command.commitId,command.placementId,command.destination,command.geometry);break
    case 'fork': value=l.forkWorkspace(command.id,command.name,command.commitId);break
    case 'updatePush': value=l.updatePush(command.ids);break
    case 'withdraw': value=l.withdraw(command.id);break
    case 'addReference': value=l.addReference(command.workspaceId,command.geometry,command.url,command.kind);break
    case 'importImage': value=l.importImage(command.workspaceId,command.geometry,Buffer.from(command.bytes),command.mime);break
    case 'repairOriginal':value=l.repairOriginal(command.id,Buffer.from(command.bytes),command.mime,command.session);break
    case 'editConnection':value=l.editConnection(command.id,command.explanation);break
    case 'media': {const m=l.media(command.hash);value=m?'data:'+m.mime+';base64,'+m.bytes.toString('base64'):null;break}
    case 'crop': value=l.crop(command.id,command.crop);break
    case 'storage': value=l.storage();break
    case 'uiSettings':value=readUISettings(l.getSetting<Partial<UISettings>|null>('uiSettings',null));break
    case 'setUISettings': {
      const old=readUISettings(l.getSetting<Partial<UISettings>|null>('uiSettings',null))
      value=l.setSetting('uiSettings',updateUISettings(old,command.patch));break
    }
    case 'getPreferences': value={theme:l.getSetting<Theme>('theme','system'),activeWorkspace:l.getSetting<string|null>('activeWorkspace',null)};break
    case 'theme': if(!['system','light','dark'].includes(command.value))throw new Error('Invalid theme');value=l.setSetting('theme',command.value);break
    case 'activeWorkspace': {l.workspace(command.id);const n=l.getSetting<Navigation>('navigation',{recent:[],pinned:[]});l.setSetting('navigation',{...n,recent:[command.id,...n.recent.filter(id=>id!==command.id)].slice(0,50)});value=l.setSetting('activeWorkspace',command.id);break}
    default: throw new Error('Unknown command')
  }
  return value as CommandResult<C>
}
