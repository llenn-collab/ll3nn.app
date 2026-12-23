import {createHash} from 'node:crypto'
import type {Library} from './library'
import type {Command} from './commands'
import type {Placement,Section,WorkspaceView} from './types'
import {validatePortable} from './portable'
import {imageMime} from './media'
export const materialLevels={
 addReference:1,importImage:1,importPortable:1,pull:1,duplicateSelection:1,createSection:1,
 setTextStyle:2,arrangeSelection:2,transformSelection:2,group:2,tidy:2,updateSection:2,styleConnection:2,editConnection:2,crop:2,
 deleteSection:3,removeConnection:3,flags:3,breakSharing:3
} as const
export type MaterialName=keyof typeof materialLevels
export type MaterialCommand={type:MaterialName;[key:string]:unknown}
const fields:Record<MaterialName,string[]>={
 addReference:['workspaceId','geometry','url','kind'],importImage:['workspaceId','geometry','bytes','mime'],importPortable:['destination','document','offset','layout'],pull:['sourceId','destination','geometry','expectedRevisionId'],duplicateSelection:['ids'],createSection:['workspaceId','title','geometry','ids','parentId'],
 setTextStyle:['id','patch'],arrangeSelection:['ids','mode','dx','dy'],transformSelection:['ids','anchor','delta','scale','sectionId'],group:['ids'],tidy:['ids'],updateSection:['id','patch'],styleConnection:['id','patch'],editConnection:['id','explanation'],crop:['id','crop'],
 deleteSection:['id','deleteContents'],removeConnection:['id'],flags:['ids','patch'],breakSharing:['ids']
}
const fingerprint=(v:unknown)=>createHash('sha256').update(JSON.stringify(v)).digest('hex')
function isRecord(v:unknown):v is Record<string,unknown>{return !!v&&typeof v==='object'&&!Array.isArray(v)}
export function materialScope(l:Library,workspaceId:string,command:unknown,allowed:string[]){
 if(!isRecord(command)||typeof command.type!=='string'||!Object.hasOwn(materialLevels,command.type))throw new Error('Unsupported or owner-only material command')
 const name=command.type as MaterialName
 if(Object.keys(command).some(k=>k!=='type'&&!fields[name].includes(k)))throw new Error('Unknown material command field')
 const c=command as MaterialCommand
 const w=l.readWorkspace(workspaceId),placements=new Map(w.placements.map(p=>[p.id,p])),sections=new Map((w.sections??[]).map(s=>[s.id,s])),edges=new Map(w.connections.map(e=>[e.id,e]))
 const selected=new Map<string,Placement>(),selectedSections=new Map<string,Section>(),relatedEdges=new Map<string,unknown>(),external:Placement[]=[]
 const workspace=(id:unknown)=>{if(id!==workspaceId)throw new Error('Material command outside destination workspace')}
 const section=(id:unknown,descendants=false)=>{
  if(id==null)return
  if(typeof id!=='string'||!sections.has(id))throw new Error('Section outside destination workspace')
  const s=sections.get(id)!;if(!selectedSections.has(id)){selectedSections.set(id,s);section(s.parentId)}
  if(descendants){const all=new Set([id]);let changed=true;while(changed){changed=false;for(const s of sections.values())if(s.parentId&&all.has(s.parentId)&&!all.has(s.id)){all.add(s.id);changed=true}}
   for(const key of all)selectedSections.set(key,sections.get(key)!)
   for(const p of placements.values())if(p.sectionId&&all.has(p.sectionId))select(p.id)
  }
 }
 const select=(id:unknown)=>{
  if(typeof id!=='string'||!placements.has(id))throw new Error('Element outside destination workspace')
  if(selected.has(id))return
  const p=placements.get(id)!;selected.set(id,p);section(p.sectionId)
  if(p.groupId)for(const q of placements.values())if(q.groupId===p.groupId)select(q.id)
 }
 const list=(ids:unknown,optional=false)=>{if(optional&&ids===undefined)return;if(!Array.isArray(ids)||!ids.length||ids.length>1000)throw new Error('Invalid material selection');ids.forEach(select)}
 const patch=(v:unknown,keys:string[])=>{if(!isRecord(v)||Object.keys(v).some(k=>!keys.includes(k)))throw new Error('Invalid material patch');return v}
 switch(name){
  case 'addReference':case 'importImage':workspace(c.workspaceId);break
  case 'importPortable':{
   workspace(c.destination);const p=validatePortable(c.document);if(p.workspaces.length!==1)throw new Error('Propose one destination at a time')
   // Agent imports cannot replace owner metadata; only validated anchor information travels with the proposal.
   const anchors=p.extensions?.anchorIds
   c.document={...p,extensions:Array.isArray(anchors)?{anchorIds:anchors}:undefined}
   break
  }
  case 'pull':{
   workspace(c.destination);if(typeof c.sourceId!=='string')throw new Error('Invalid source')
   const p=l.placement(c.sourceId);if(!allowed.includes(p.workspaceId))throw new Error('Source outside permission scope');if(p.revisionId!==c.expectedRevisionId)throw new Error('Stale source revision');external.push(p);break
  }
  case 'createSection':workspace(c.workspaceId);if(c.ids!==undefined&&!(Array.isArray(c.ids)&&!c.ids.length))list(c.ids,true);section(c.parentId);break
  case 'updateSection':section(c.id,true);section(patch(c.patch,['title','x','y','width','height','color','parentId','collapsed','locked']).parentId);break
  case 'deleteSection':section(c.id,true);break
  case 'styleConnection':case 'editConnection':case 'removeConnection':{
   if(typeof c.id!=='string'||!edges.has(c.id))throw new Error('Relationship outside destination workspace')
   relatedEdges.set(c.id,edges.get(c.id));if(name==='styleConnection')patch(c.patch,['label','direction','route','fromAnchor','toAnchor']);break
  }
  case 'setTextStyle':select(c.id);patch(c.patch,['textSize','widthMode']);break
  case 'crop':select(c.id);break
  case 'transformSelection':list(c.ids);section(c.sectionId);break
  case 'flags':list(c.ids);patch(c.patch,['locked','converted','groupId']);if(isRecord(c.patch)&&c.patch.groupId!==undefined&&c.patch.groupId!==null)throw new Error('Use group to create a new group');break
  default:list(c.ids)
 }
 return {command:c,base:fingerprint({workspaceId,lifecycle:w.lifecycle??0,placements:[...selected.values()].sort((a,b)=>a.id.localeCompare(b.id)),sections:[...selectedSections.values()].sort((a,b)=>a.id.localeCompare(b.id)),edges:[...relatedEdges.values()],external})}
}
export function applyMaterial(l:Library,raw:MaterialCommand){
 const c=raw as unknown as Command
 // This switch deliberately does not dispatch arbitrary owner commands.
 switch(c.type){
  case 'addReference':return l.addReference(c.workspaceId,c.geometry,c.url,c.kind).id
  case 'importImage':{
   const encoded=raw.bytes;if(typeof encoded!=='string'||encoded.length>12*1024*1024||!/^[A-Za-z0-9+/]*={0,2}$/.test(encoded))throw new Error('Invalid image payload')
   const bytes=Buffer.from(encoded,'base64');if(bytes.toString('base64')!==encoded||imageMime(bytes)!==c.mime)throw new Error('Image checksum or type mismatch')
   return l.importImage(c.workspaceId,c.geometry,bytes,c.mime).id
  }
  case 'importPortable':l.importPortable(c.destination,c.document,c.offset,c.layout);return
  case 'pull':return l.pull(c.sourceId,c.destination,c.geometry,c.expectedRevisionId).id
  case 'duplicateSelection':l.duplicateSelection(c.ids);return
  case 'createSection':return l.createSection(c.workspaceId,c.title,c.geometry,c.ids,c.parentId).id
  case 'updateSection':return l.updateSection(c.id,c.patch).id
  case 'deleteSection':l.deleteSection(c.id,c.deleteContents===true);return
  case 'setTextStyle':return l.setTextStyle(c.id,c.patch).id
  case 'arrangeSelection':l.arrangeSelection(c.ids,c.mode,c.dx,c.dy);return
  case 'transformSelection':l.transformSelection(c.ids,c.anchor,c.delta,c.scale,c.sectionId);return
  case 'group':l.group(c.ids);return
  case 'tidy':l.tidy(c.ids);return
  case 'flags':l.flags(c.ids,c.patch);return
  case 'breakSharing':l.breakSharing(c.ids);return
  case 'crop':return l.crop(c.id,c.crop).id
  case 'styleConnection':return l.styleConnection(c.id,c.patch).id
  case 'editConnection':return l.editConnection(c.id,c.explanation).id
  case 'removeConnection':l.removeConnection(c.id);return
  default:throw new Error('Unsupported material command')
 }
}
