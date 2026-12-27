import {validateReflowMeasurement} from './arrangement'
import {validateRoleAssignment,validateRoleMeasurement,updateTypography,defaultTypography,type TypographyPatch} from './typography'
import type {Command} from './commands'
type Rule=(value:unknown)=>boolean
const string:Rule=v=>typeof v==='string'
const number:Rule=v=>typeof v==='number'&&Number.isFinite(v)
const boolean:Rule=v=>typeof v==='boolean'
const object:Rule=v=>v!==null&&typeof v==='object'&&!Array.isArray(v)&&Object.getPrototypeOf(v)===Object.prototype
const array:Rule=v=>Array.isArray(v)
const strings:Rule=v=>Array.isArray(v)&&v.every(string)
const bytes:Rule=v=>v instanceof Uint8Array
const nullable=(rule:Rule):Rule=>v=>v===null||rule(v)
const oneOf=(...values:string[]):Rule=>v=>typeof v==='string'&&values.includes(v)
type Fields={required?:Record<string,Rule>;optional?:Record<string,Rule>}
const validated=(validate:(v:unknown)=>unknown):Rule=>v=>{try{validate(v);return true}catch{return false}}
const fields=(required:Record<string,Rule>={},optional:Record<string,Rule>={}):Fields=>({required,optional})
const id=fields({id:string}),ids=fields({ids:strings}),workspace=fields({workspaceId:string}),empty=fields()
const duplicateTargets:Rule=v=>Array.isArray(v)&&v.length>0&&v.every(t=>object(t)&&Object.keys(t).length===2&&typeof t.id==='string'&&['placement','section'].includes(t.kind)&&t.kind===v[0].kind)
const duplicateHeights:Rule=v=>object(v)&&Object.values(v as object).every(h=>typeof h==='number'&&Number.isFinite(h)&&h>0&&h<=100000)
const validators={
 previewConnectionConflicts:fields({request:object}),
 interpretPaste:fields({source:string}),exportPortable:fields({scope:object,format:oneOf('ll3nn','json','markdown','csv','mermaid')}),
 previewPortable:fields({destination:nullable(string),document:object,offset:object,layout:string}),importPortable:fields({destination:nullable(string),document:object,offset:object,layout:string}),
 agentGrants:empty,agentGrant:fields({name:string,workspaceIds:strings,level:string}),agentRevoke:id,agentRequests:empty,agentPendingCount:empty,
 agentResolve:fields({id:string,version:number,accept:strings,reject:strings,feedback:string},{create:boolean,edits:object,rebased:object}),
 list:empty,trashEntries:empty,trashPlan:fields({scope:object}),purgeTrash:fields({scope:object,token:string}),retentionPreview:fields({policy:object}),setRetention:fields({policy:object,token:string}),
 listTrashedWorkspaces:empty,workspaceTrashImpact:id,trashWorkspace:fields({id:string,token:string}),restoreWorkspace:id,read:id,
 create:fields({kind:oneOf('Canvas','Universe'),name:string},{projectId:nullable(string)}),rename:fields({id:string,name:string}),add:fields({workspaceId:string,geometry:object,content:object}),
 discardEmptyText:fields({id:string,expectedRevisionId:string}),addAutoText:fields({workspaceId:string,point:object,content:object}),
 setTextRole:fields({ids:strings,assignment:validated(validateRoleAssignment)},{measurement:validated(validateRoleMeasurement)}),
 setTextStyle:fields({id:string,patch:object}),fitText:fields({id:string},{width:number}),edit:fields({id:string,content:object},{groupTyping:boolean,expectedRevisionId:string,measuredWidth:number,measurement:validated(validateReflowMeasurement)}),librarySession:empty,
 captureBatch:fields({workspaceId:string,geometry:object,entries:array,requestId:string,session:string}),applyLayout:fields({changes:array},{heights:object}),arrangeSelection:fields({ids:strings,mode:oneOf('nudge','left','top','distribute')},{dx:number,dy:number}),
 transformSelection:fields({ids:strings,anchor:object,delta:object,scale:number},{sectionId:nullable(string),exact:boolean,heights:object,scaledHeights:object,bypassSpacing:boolean,connectionChoices:array,membershipTarget:nullable(object)}),
 createSection:fields({workspaceId:string,title:string,geometry:object},{ids:strings,parentId:nullable(string),connectionChoices:array,exact:boolean}),updateSection:fields({id:string,patch:object},{heights:object,connectionChoices:array}),deleteSection:fields({id:string},{deleteContents:boolean,inheritance:object,connectionChoices:array}),styleConnection:fields({id:string,patch:object}),duplicateSelection:fields({ids:strings},{exact:boolean}),duplicateTargets:fields({targets:duplicateTargets},{exact:boolean,heights:duplicateHeights}),
 cameraState:empty,setCamera:fields({id:string,camera:object,session:string}),navigation:empty,createProject:fields({name:string}),renameProject:fields({id:string,name:string}),moveWorkspaceProject:fields({id:string,projectId:nullable(string)}),settleWorkspace:fields({id:string,settled:boolean}),snoozeWorkspace:fields({id:string,until:nullable(number)}),pinWorkspace:id,arrange:fields({id:string,geometry:object}),undo:workspace,redo:workspace,
 pull:fields({sourceId:string,destination:string,geometry:object,expectedRevisionId:string},{wholeGroup:boolean}),push:fields({sourceIds:strings,destinations:strings},{options:object}),proposals:fields({workspaceId:string},{direction:oneOf('incoming','outgoing','all')}),
 review:id,accept:fields({id:string,token:string},{choices:object,acknowledgeDependencies:boolean}),reject:fields({id:string,token:string}),search:fields({query:string}),flags:fields({ids:strings,patch:object}),group:fields({ids:strings},{connectionChoices:array,exact:boolean}),groupSections:ids,tidy:fields({ids:strings},{measured:object,exact:boolean}),breakSharing:ids,
 connect:fields({fromId:string,toId:string},{explanation:string,fromKind:oneOf('placement','group','section'),toKind:oneOf('placement','group','section')}),ungroup:fields({ids:strings},{inheritorId:string,inheritance:object,connectionChoices:array}),removeConnection:id,removedConnections:id,trash:ids,restoreBin:ids,bin:id,clearBin:id,listCommits:id,
 commit:fields({id:string,label:string}),readCommit:id,pullFromCommit:fields({commitId:string,placementId:string,destination:string,geometry:object},{wholeGroup:boolean}),fork:fields({id:string,name:string},{commitId:string}),updatePush:fields({ids:strings,versions:object}),withdraw:fields({id:string,version:number}),
 addReference:fields({workspaceId:string,geometry:object,url:string,kind:oneOf('image','link')}),importImage:fields({workspaceId:string,geometry:object,bytes,mime:string}),repairOriginal:fields({id:string,bytes,mime:string,session:string}),
 editConnection:fields({id:string,explanation:string}),media:fields({hash:string}),crop:fields({id:string,crop:nullable(object)}),storage:empty,getPreferences:empty,uiSettings:empty,setTypography:fields({patch:validated(v=>updateTypography(defaultTypography,v as TypographyPatch))}),setUISettings:fields({patch:v=>object(v)&&!Object.hasOwn(v as object,'typography')}),theme:fields({value:oneOf('system','light','dark')}),activeWorkspace:id
} satisfies Record<Command['type'],Fields>
export function validateRendererCommand(value:unknown):Command{
 const invalid=()=>{throw Error('Invalid renderer command')}
 if(!object(value))return invalid() as never
 const command=value as Record<string,unknown>,type=command.type
 if(typeof type!=='string'||!Object.hasOwn(validators,type))return invalid() as never
 const {required={},optional={}}:Fields=validators[type as Command['type']]
 for(const [key,rule] of Object.entries(required))if(!Object.hasOwn(command,key)||!rule(command[key]))return invalid() as never
 for(const key of Object.keys(command)){
  if(key==='type'||Object.hasOwn(required,key))continue
  if(!Object.hasOwn(optional,key)||(command[key]!==undefined&&!optional[key](command[key])))return invalid() as never
 }
 // Domain validation remains authoritative for nested documents, geometry, permissions, revisions and transactions.
 return value as Command
}
