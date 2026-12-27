import type {DuplicateTarget,DuplicateResult} from './duplicate'
import type {RoleAssignment,RoleMeasurement,TypographyPatch} from './typography'
import {ConnectionConflictError,type ConnectionMergeDecision} from './connectionGraph'
import {validateRendererCommand} from './commandBoundary'
import type {LayoutChange,ReflowMeasurement} from './arrangement'
import {randomUUID} from 'node:crypto'
import {AgentService,type Level,type Grant,type AgentRequest} from './agents'
import {interpretPaste,portableText,planPortableWorkspace,validatePortable,type PortableDocument,type PortableScope,type LayoutMode,type ImportInterpretation} from './portable'
import type {SearchResult} from './search'
import type { Library,Commit,CaptureEntry,ArrangeMode,TrashScope,RetentionPolicy } from './library'
import type { Proposal,ProposalReview,Resolutions,PushOptions } from './review'
import type { Document, Geometry, Placement, Workspace, WorkspaceKind, WorkspaceView, Crop, Connection, ConnectionKind, Section, SectionPatch, ConnectionStyle } from './types'
import {defaultUISettings,readUISettings,updateUISettings,type UISettings} from './preferences'
export {defaultUISettings,type UISettings} from './preferences'
export type Theme='system'|'light'|'dark'
export type MembershipCommand =
  | {type:'transformSelection';ids:string[];anchor:{x:number;y:number};delta:{x:number;y:number};scale:number;sectionId?:string|null;exact?:boolean;heights?:Record<string,number>;scaledHeights?:Record<string,number>;bypassSpacing?:boolean;connectionChoices?:ConnectionMergeDecision[];membershipTarget?:import('./membership').MembershipTarget}
  | {type:'createSection';workspaceId:string;title:string;geometry:Geometry&{height:number};ids?:string[];parentId?:string|null;connectionChoices?:ConnectionMergeDecision[];exact?:boolean}
  | {type:'updateSection';id:string;patch:SectionPatch;heights?:Record<string,number>;connectionChoices?:ConnectionMergeDecision[]}
  | {type:'deleteSection';id:string;deleteContents?:boolean;inheritance?:Record<string,import('./types').ConnectEndpoint|null>;connectionChoices?:ConnectionMergeDecision[]}
  | {type:'ungroup';ids:string[];inheritorId?:string;inheritance?:Record<string,import('./types').ConnectEndpoint>;connectionChoices?:ConnectionMergeDecision[]}
  | {type:'group';ids:string[];connectionChoices?:ConnectionMergeDecision[];exact?:boolean}
  | {type:'groupSections';ids:string[]}
export type Command =
  | MembershipCommand
  | {type:'previewConnectionConflicts';request:MembershipCommand}
  | {type:'interpretPaste';source:string}
  | {type:'exportPortable';scope:PortableScope;format:'ll3nn'|'json'|'markdown'|'csv'|'mermaid'}
  | {type:'previewPortable';destination:string|null;document:PortableDocument;offset:{x:number;y:number};layout:LayoutMode}
  | {type:'importPortable';destination:string|null;document:PortableDocument;offset:{x:number;y:number};layout:LayoutMode}
  | {type:'agentGrants'}
  | {type:'agentGrant';name:string;workspaceIds:string[];level:Level}
  | {type:'agentRevoke';id:string}
  | {type:'agentRequests'}
  | {type:'agentPendingCount'}
  | {type:'agentResolve';id:string;version:number;accept:string[];reject:string[];feedback:string;create?:boolean;edits?:Record<string,Document>;rebased?:Record<string,string>}
  | {type:'list'}
  | {type:'trashEntries'}
  | {type:'trashPlan';scope:TrashScope}
  | {type:'purgeTrash';scope:TrashScope;token:string}
  | {type:'retentionPreview';policy:RetentionPolicy}
  | {type:'setRetention';policy:RetentionPolicy;token:string}
  | {type:'listTrashedWorkspaces'}
  | {type:'workspaceTrashImpact';id:string}
  | {type:'trashWorkspace';id:string;token:string}
  | {type:'restoreWorkspace';id:string}
  | {type:'read';id:string}
  | {type:'create';kind:WorkspaceKind;name:string;projectId?:string|null}
  | {type:'rename';id:string;name:string}
  | {type:'add';workspaceId:string;geometry:Geometry;content:Document}
  | {type:'discardEmptyText';id:string;expectedRevisionId:string}
  | {type:'addAutoText';workspaceId:string;point:{x:number;y:number};content:Document}
  | {type:'setTextRole';ids:string[];assignment:RoleAssignment;measurement?:RoleMeasurement}
  | {type:'setTextStyle';id:string;patch:{widthMode?:'auto'|'manual';textSize?:number|null;width?:number}}
  | {type:'fitText';id:string;width?:number}
  | {type:'edit';id:string;content:Document;groupTyping?:boolean;expectedRevisionId?:string;measuredWidth?:number;measurement?:ReflowMeasurement}
  | {type:'librarySession'}
  | {type:'captureBatch';workspaceId:string;geometry:Geometry;entries:CaptureEntry[];requestId:string;session:string}
  | {type:'applyLayout';changes:LayoutChange[];heights?:Record<string,number>}
  | {type:'arrangeSelection';ids:string[];mode:ArrangeMode;dx?:number;dy?:number}




  | {type:'styleConnection';id:string;patch:Partial<ConnectionStyle>}
  | {type:'duplicateTargets';targets:DuplicateTarget[];exact?:boolean;heights?:Record<string,number>}
  | {type:'duplicateSelection';ids:string[];exact?:boolean}
  | {type:'cameraState'}
  | {type:'setCamera';id:string;camera:{x:number;y:number;scale:number};session:string}
  | {type:'navigation'}
  | {type:'createProject';name:string}
  | {type:'renameProject';id:string;name:string}
  | {type:'moveWorkspaceProject';id:string;projectId:string|null}
  | {type:'settleWorkspace';id:string;settled:boolean}
  | {type:'snoozeWorkspace';id:string;until:number|null}
  | {type:'pinWorkspace';id:string}
  | {type:'arrange';id:string;geometry:Partial<Geometry>}
  | {type:'undo'|'redo';workspaceId:string}
  | {type:'pull';wholeGroup?:boolean;sourceId:string;destination:string;geometry:Geometry;expectedRevisionId:string}
  | {type:'push';sourceIds:string[];destinations:string[];options?:PushOptions}
  | {type:'proposals';workspaceId:string;direction?:'incoming'|'outgoing'|'all'}
  | {type:'review';id:string}
  | {type:'accept';id:string;token:string;choices?:Resolutions;acknowledgeDependencies?:boolean}
  | {type:'reject';id:string;token:string}
  | {type:'search';query:string}
  | {type:'flags';ids:string[];patch:{locked?:boolean;converted?:boolean;groupId?:string|null}}
  | {type:'breakSharing';ids:string[]}

  | {type:'tidy';ids:string[];measured?:Record<string,number>;exact?:boolean}
  | {type:'connect';fromId:string;toId:string;explanation?:string;fromKind?:ConnectionKind;toKind?:ConnectionKind}
  | {type:'removeConnection';id:string}
  | {type:'removedConnections';id:string}
  | {type:'trash'|'restoreBin';ids:string[]}
  | {type:'bin';id:string}|{type:'clearBin';id:string}|{type:'listCommits';id:string}
  | {type:'commit';id:string;label:string}
  | {type:'readCommit';id:string}
  | {type:'pullFromCommit';commitId:string;placementId:string;destination:string;geometry:Geometry;wholeGroup?:boolean}
  | {type:'fork';id:string;name:string;commitId?:string}
  | {type:'updatePush';ids:string[];versions:Record<string,number>}
  | {type:'withdraw';id:string;version:number}
  | {type:'addReference';workspaceId:string;geometry:Geometry;url:string;kind:'image'|'link'}
  | {type:'importImage';workspaceId:string;geometry:Geometry;bytes:Uint8Array;mime:string}
  | {type:'repairOriginal';id:string;bytes:Uint8Array;mime:string;session:string}
  | {type:'editConnection';id:string;explanation:string}
  | {type:'media';hash:string}
  | {type:'crop';id:string;crop:Crop|null}
  | {type:'storage'}
  | {type:'getPreferences'}
  | {type:'setTypography';patch:TypographyPatch}
  | {type:'uiSettings'}
  | {type:'setUISettings';patch:Partial<UISettings>}
  | {type:'theme';value:Theme}
  | {type:'activeWorkspace';id:string}
export type CameraState=Record<string,{x:number;y:number;scale:number}>
export type Project={id:string;name:string;createdAt:number}
export type Navigation={recent:string[];pinned:string[];projects:Project[];membership:Record<string,string>;settled:string[];visitedAt?:Record<string,number>;snoozedUntil?:Record<string,number>}
function navigation(l:Library):Navigation{return {...{recent:[],pinned:[],projects:[],membership:{},settled:[]},...l.getSetting<Partial<Navigation>>('navigation',{})}}
function projectName(name:string){const value=name.trim();if(!value||value.length>160)throw Error('Project name must be 1–160 characters');return value}
function projectExists(n:Navigation,id:string|null|undefined){if(id!=null&&!n.projects.some(p=>p.id===id))throw Error('Unknown project')}

export type Preferences={theme:Theme;activeWorkspace:string|null}
export type CommandResult<C extends Command> =
  C extends {type:'previewConnectionConflicts'}?Connection[][]:
  C extends {type:'agentGrants'}?Grant[]:
  C extends {type:'agentGrant'}?{id:string;token:string}:
  C extends {type:'agentRevoke'}?boolean:
  C extends {type:'agentRequests'}?AgentRequest[]:
  C extends {type:'agentPendingCount'}?number:
  C extends {type:'agentResolve'}?AgentRequest:
  C extends {type:'interpretPaste'}?ImportInterpretation:
  C extends {type:'exportPortable'}?{text:string;losses:string[]}:
  C extends {type:'previewPortable'}?ReturnType<typeof planPortableWorkspace>:
  C extends {type:'importPortable'}?ReturnType<Library['importPortable']>:
  C extends {type:'discardEmptyText'}?boolean:
  C extends {type:'trashEntries'}?ReturnType<Library['trashEntries']>:
  C extends {type:'trashPlan'}?ReturnType<Library['trashPlan']>:
  C extends {type:'purgeTrash'}?ReturnType<Library['purgeTrash']>:
  C extends {type:'retentionPreview'}?ReturnType<Library['retentionPreview']>:
  C extends {type:'setRetention'}?RetentionPolicy:
  C extends {type:'librarySession'}?string:
  C extends {type:'cameraState'|'setCamera'}?CameraState:
  C extends {type:'navigation'|'pinWorkspace'|'createProject'|'renameProject'|'moveWorkspaceProject'|'settleWorkspace'|'snoozeWorkspace'}?Navigation:
  C extends {type:'duplicateTargets'}?DuplicateResult:
  C extends {type:'applyLayout'|'captureBatch'|'arrangeSelection'|'transformSelection'|'duplicateSelection'|'setTextRole'}?Placement[]:
  C extends {type:'list'|'listTrashedWorkspaces'}?Workspace[]:
  C extends {type:'workspaceTrashImpact'}?ReturnType<Library['workspaceTrashImpact']>:
  C extends {type:'trashWorkspace'|'restoreWorkspace'}?Workspace:
  C extends {type:'read'|'readCommit'}?WorkspaceView:
  C extends {type:'create'|'rename'|'fork'}?Workspace:
  C extends {type:'edit'}?ReturnType<Library['edit']>:
  C extends {type:'add'|'addAutoText'|'setTextStyle'|'fitText'|'arrange'|'pull'|'pullFromCommit'|'importImage'|'addReference'|'crop'|'repairOriginal'}?Placement:
  C extends {type:'push'|'proposals'|'updatePush'}?Proposal[]:
  C extends {type:'review'}?ProposalReview:
  C extends {type:'accept'|'reject'|'withdraw'}?Proposal:
  C extends {type:'search'}?SearchResult[]:
  C extends {type:'flags'|'group'|'tidy'|'breakSharing'|'bin'|'ungroup'}?Placement[]:
  C extends {type:'connect'|'editConnection'|'styleConnection'}?Connection:
  C extends {type:'createSection'|'updateSection'|'groupSections'}?Section:
  C extends {type:'removedConnections'}?Connection[]:
  C extends {type:'commit'}?Commit:
  C extends {type:'listCommits'}?Commit[]:
  C extends {type:'media'}?string|null:
  C extends {type:'storage'}?ReturnType<Library['storage']>:
  C extends {type:'undo'|'redo'|'trash'|'restoreBin'|'clearBin'|'removeConnection'|'deleteSection'}?boolean:
  C extends {type:'getPreferences'}?Preferences:
  C extends {type:'setTypography'}?ReturnType<Library['updateTypographyProfile']>:
  C extends {type:'setUISettings'}?ReturnType<Library['setUIPreferences']>:
  C extends {type:'uiSettings'}?UISettings:
  C extends {type:'theme'}?Theme:
  C extends {type:'activeWorkspace'}?string:never
export function execute<C extends Command>(l:Library,command:C):CommandResult<C>{
  if(!command||typeof command!=='object'||typeof command.type!=='string')throw new Error('Invalid command')
  let value:unknown
  switch(command.type){
    case 'previewConnectionConflicts':{const request=validateRendererCommand(command.request);if(!['group','ungroup','createSection','updateSection','deleteSection','transformSelection'].includes(request.type))throw new Error('Invalid membership preview');try{l.validateApproved(()=>execute(l,request));value=[]}catch(e){if(e instanceof ConnectionConflictError)value=e.conflicts;else throw e}break}
    case 'interpretPaste':value=interpretPaste(command.source);break
    case 'exportPortable':{const p=l.exportPortable(command.scope);value=command.format==='ll3nn'||command.format==='json'?{text:JSON.stringify(p,null,2),losses:['Portable copies exclude trash, commits, requests and earlier revisions. Use library backup for full recovery.']}:portableText(p,command.format);break}
    case 'previewPortable':{const pkg=validatePortable(command.document);value=planPortableWorkspace(pkg.workspaces[0],command.destination?l.readWorkspace(command.destination).placements:[],command.offset,command.layout,Array.isArray(pkg.extensions?.anchorIds)?pkg.extensions.anchorIds as string[]:undefined,l.preferredPlacementGap());break}
    case 'importPortable':value=l.importPortable(command.destination,command.document,command.offset,command.layout);break
    case 'agentGrants':value=new AgentService(l).grants();break
    case 'agentGrant':value=new AgentService(l).grant(command.name,command.workspaceIds,command.level);break
    case 'agentRevoke':value=new AgentService(l).revoke(command.id);break
    case 'agentRequests':value=new AgentService(l).requests();break
    case 'agentPendingCount':value=new AgentService(l).pendingCount();break
    case 'agentResolve':value=new AgentService(l).resolve(command.id,command.version,command.accept,command.reject,command.feedback,command.create,command.edits,command.rebased);break
    case 'list': value=l.listWorkspaces();break
    case 'trashEntries':value=l.trashEntries();break
    case 'trashPlan':value=l.trashPlan(command.scope);break
    case 'purgeTrash':value=l.purgeTrash(command.scope,command.token);break
    case 'retentionPreview':value=l.retentionPreview(command.policy);break
    case 'setRetention':value=l.setRetention(command.policy,command.token);break
    case 'listTrashedWorkspaces':value=l.listTrashedWorkspaces();break
    case 'workspaceTrashImpact':value=l.workspaceTrashImpact(command.id);break
    case 'trashWorkspace':value=l.trashWorkspace(command.id,command.token);break
    case 'restoreWorkspace':value=l.restoreWorkspace(command.id);break
    case 'read': value=l.readWorkspace(command.id);break
    case 'create': value=l.db.transaction(()=>{const n=navigation(l);projectExists(n,command.projectId);const w=l.createWorkspace(command.kind,command.name);if(command.projectId)l.setSetting('navigation',{...n,membership:{...n.membership,[w.id]:command.projectId}});return w})();break
    case 'rename': value=l.renameWorkspace(command.id,command.name);break
    case 'add': value=l.add(command.workspaceId,command.geometry,command.content);break
    case 'discardEmptyText':value=l.discardEmptyText(command.id,command.expectedRevisionId);break
    case 'addAutoText':value=l.addAutoText(command.workspaceId,command.point,command.content);break
    case 'setTextRole':value=l.setTextRole(command.ids,command.assignment,command.measurement);break
    case 'setTextStyle':value=l.setTextStyle(command.id,command.patch);break
    case 'fitText':value=l.fitText(command.id,command.width);break
    case 'edit': value=l.edit(command.id,command.content,command.groupTyping===true,command.expectedRevisionId,command.measuredWidth,command.measurement);break
    case 'librarySession':value=l.sessionId;break
    case 'captureBatch':value=l.captureBatch(command.workspaceId,command.geometry,command.entries,command.requestId,command.session);break
    case 'applyLayout':value=l.applyLayout(command.changes,command.heights);break
    case 'arrangeSelection':value=l.arrangeSelection(command.ids,command.mode,command.dx,command.dy);break
    case 'transformSelection':value=l.transformSelection(command.ids,command.anchor,command.delta,command.scale,command.sectionId,command.exact,command.heights,command.scaledHeights,command.bypassSpacing,command.connectionChoices,command.membershipTarget);break
    case 'createSection':value=l.createSection(command.workspaceId,command.title,command.geometry,command.ids,command.parentId,command.connectionChoices,command.exact);break
    case 'updateSection':value=l.updateSection(command.id,command.patch,command.heights,command.connectionChoices);break
    case 'deleteSection':value=l.deleteSection(command.id,command.deleteContents===true,command.inheritance,command.connectionChoices);break
    case 'styleConnection':value=l.styleConnection(command.id,command.patch);break
    case 'duplicateTargets':value=l.duplicateTargets(command.targets,command.exact,command.heights);break
    case 'duplicateSelection':value=l.duplicateSelection(command.ids,command.exact);break
    case 'cameraState':value=l.getSetting<CameraState>('cameras',{});break
    case 'setCamera':{
      if(command.session!==l.sessionId)throw new Error('Library changed')
      l.workspace(command.id);const c=command.camera
      if(![c.x,c.y,c.scale].every(Number.isFinite)||c.scale<0.05||c.scale>5)throw new Error('Invalid camera')
      value=l.setSetting('cameras',{...l.getSetting<CameraState>('cameras',{}),[command.id]:c});break
    }
    case 'navigation':value=navigation(l);break
    case 'createProject':{const n=navigation(l);value=l.setSetting('navigation',{...n,projects:[...n.projects,{id:randomUUID(),name:projectName(command.name),createdAt:Date.now()}]});break}
    case 'renameProject':{const n=navigation(l);projectExists(n,command.id);value=l.setSetting('navigation',{...n,projects:n.projects.map(p=>p.id===command.id?{...p,name:projectName(command.name)}:p)});break}
    case 'moveWorkspaceProject':{l.workspace(command.id);const n=navigation(l);projectExists(n,command.projectId);const membership={...n.membership};if(command.projectId===null)delete membership[command.id];else membership[command.id]=command.projectId;value=l.setSetting('navigation',{...n,membership});break}
    case 'snoozeWorkspace':{l.workspace(command.id);const n=navigation(l),snoozedUntil={...n.snoozedUntil};if(command.until===null)delete snoozedUntil[command.id];else{if(!Number.isFinite(command.until)||command.until<=Date.now())throw Error('Choose a future wake time');snoozedUntil[command.id]=command.until}value=l.setSetting('navigation',{...n,snoozedUntil});break}
    case 'settleWorkspace':{l.workspace(command.id);const n=navigation(l);value=l.setSetting('navigation',{...n,settled:command.settled?[...new Set([...n.settled,command.id])]:n.settled.filter(id=>id!==command.id),pinned:command.settled?n.pinned.filter(id=>id!==command.id):n.pinned});break}
    case 'pinWorkspace':{
      l.workspace(command.id);const n=navigation(l)
      value=l.setSetting('navigation',{...n,pinned:n.pinned.includes(command.id)?n.pinned.filter(id=>id!==command.id):[...n.pinned,command.id],settled:n.settled.filter(id=>id!==command.id)});break
    }
    case 'arrange': value=l.arrange(command.id,command.geometry);break
    case 'undo': value=l.undo(command.workspaceId);break
    case 'redo': value=l.redo(command.workspaceId);break
    case 'pull': value=l.pull(command.sourceId,command.destination,command.geometry,command.expectedRevisionId,command.wholeGroup);break
    case 'push': value=l.push(command.sourceIds,command.destinations,command.options);break
    case 'proposals': value=l.listProposals(command.workspaceId,command.direction);break
    case 'review': value=l.review(command.id);break
    case 'accept': value=l.accept(command.id,command.token,command.choices,command.acknowledgeDependencies);break
    case 'reject': value=l.reject(command.id,command.token);break
    case 'search': value=l.search(command.query);break
    case 'flags': value=l.flags(command.ids,command.patch);break
    case 'group': value=l.group(command.ids,command.connectionChoices,command.exact);break
    case 'groupSections': value=l.groupSections(command.ids);break
    case 'tidy': value=l.tidy(command.ids,command.measured,command.exact);break
    case 'breakSharing': value=l.breakSharing(command.ids);break
    case 'connect': value=l.connect(command.fromId,command.toId,command.explanation,command.fromKind,command.toKind);break
    case 'ungroup': value=l.ungroup(command.ids,command.inheritorId,command.inheritance,command.connectionChoices);break
    case 'removedConnections': value=l.removedConnections(command.id);break
    case 'removeConnection': value=l.removeConnection(command.id);break
    case 'trash': value=l.trash(command.ids);break
    case 'restoreBin': value=l.restoreBin(command.ids);break
    case 'bin': value=l.bin(command.id);break
    case 'clearBin': value=l.clearBin(command.id);break
    case 'commit': value=l.commitWorkspace(command.id,command.label);break
    case 'listCommits': value=l.listCommits(command.id);break
    case 'readCommit': value=l.readCommit(command.id);break
    case 'pullFromCommit': value=l.pullFromCommit(command.commitId,command.placementId,command.destination,command.geometry,command.wholeGroup);break
    case 'fork': value=l.forkWorkspace(command.id,command.name,command.commitId);break
    case 'updatePush': value=l.updatePush(command.ids,command.versions);break
    case 'withdraw': value=l.withdraw(command.id,command.version);break
    case 'addReference': value=l.addReference(command.workspaceId,command.geometry,command.url,command.kind);break
    case 'importImage': value=l.importImage(command.workspaceId,command.geometry,Buffer.from(command.bytes),command.mime);break
    case 'repairOriginal':value=l.repairOriginal(command.id,Buffer.from(command.bytes),command.mime,command.session);break
    case 'editConnection':value=l.editConnection(command.id,command.explanation);break
    case 'media': {const m=l.media(command.hash);value=m?'data:'+m.mime+';base64,'+m.bytes.toString('base64'):null;break}
    case 'crop': value=l.crop(command.id,command.crop);break
    case 'storage': value=l.storage();break
    case 'uiSettings':value=readUISettings(l.getSetting<Partial<UISettings>|null>('uiSettings',null));break
    case 'setTypography':value=l.updateTypographyProfile(command.patch);break
    case 'setUISettings':value=l.setUIPreferences(command.patch);break
    case 'getPreferences': value={theme:l.getSetting<Theme>('theme','system'),activeWorkspace:l.getSetting<string|null>('activeWorkspace',null)};break
    case 'theme': if(!['system','light','dark'].includes(command.value))throw new Error('Invalid theme');value=l.setSetting('theme',command.value);break
    case 'activeWorkspace': {l.workspace(command.id);const n=navigation(l),now=Date.now(),previous=l.getSetting<string|null>('activeWorkspace',null),visitedAt={...n.visitedAt,...(previous?{[previous]:now}:{}),[command.id]:now},snoozedUntil={...n.snoozedUntil};delete snoozedUntil[command.id];l.setSetting('navigation',{...n,recent:[command.id,...n.recent.filter(id=>id!==command.id)].slice(0,50),visitedAt,...(n.snoozedUntil?{snoozedUntil}:{})});value=l.setSetting('activeWorkspace',command.id);break}
    default: throw new Error('Unknown command')
  }
  return value as CommandResult<C>
}
