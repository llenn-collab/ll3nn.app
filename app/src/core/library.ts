import {createConnectionGraph,edgeEndpoints,endpointKey,incident,remapConnection,resolveTransferredOwner,ownerFingerprint,withEndpoints,membershipRedirects,sameEndpoint,planConnectionConsolidation,graphTopologyChanged,type ConnectionMergeDecision,type OwnerSnapshot} from './connectionGraph'
import {frame,pathOf,groupLocked,membership,remap} from './groups'
import {requestLanding} from './requestLanding'
import {tidyUnits,reflowAround,planCollectiveScale,compactGrid,nearestFreeOrigin,type LayoutRect,type LayoutChange,type ReflowMeasurement} from './arrangement'
import {openLibraryConnection} from './libraryConnection'
import {validatePortable,planPortableWorkspace,estimatePortableHeight,type PortableDocument,type PortableScope,type LayoutMode} from './portable'
import Database from 'better-sqlite3'
import { randomUUID, createHash } from 'node:crypto'
import {readStructured} from './structured'
import {readUISettings,canvasSizes,spacingPolicy} from './preferences'
import {buildSpatialScopes,unitRects,evaluateSpatial,type SpatialScope} from './spatialGrammar'
import {planTextWidth,type SizingBox} from './textSizing'
import {describePlanFailure,planNormalize,planSpacing,planIndependentGeometry,planBatchTranslation} from './planner'
import {planRootTranslation,planRootSectionTranslation,spatialInput,isRootTranslationSelection} from './spatialMutation'
import { History } from './history'
import {searchMaterial} from './search'
import {imageMime,webURL} from './media'
import { isPlacementChange, type Change, type PlacementChange, type Proposal, type ProposalReview, type Resolutions, type PushOptions } from './review'
import { type Document, type Workspace, type WorkspaceKind, type Geometry, type Placement, type WorkspaceView, type Connection, type ConnectEndpoint, type ConnectionKind, type Crop, type Section, type SectionPatch, type ConnectionStyle, defaultConnectionStyle, textDocument, documentText } from './types'
type Row = Omit<Placement,'content'|'crop'|'locked'|'converted'|'deleted'> & {crop:string|null;locked:number;converted:number;deleted:number}
export type CaptureEntry={kind:'text';content:Document}|{kind:'link'|'imageReference';url:string}|{kind:'image';bytes:Uint8Array;mime:string;aspectRatio?:number}
export type TrashScope={elements:string[];workspaces:string[]}
export type RetentionPolicy={elements:number|null;workspaces:number|null}
export type ArrangeMode='nudge'|'left'|'top'|'distribute'
export type Commit={id:string;workspaceId:string;label:string;createdAt:number}
type SectionRow=Omit<Section,'locked'|'collapsed'>&{locked:number;collapsed:number}
type Snapshot = {placements:Row[];connections:Connection[];sections?:SectionRow[];removed?:Connection[]}
const columns='id,workspaceId,itemId,revisionId,sharedRevisionId,originId,originWorkspaceId,x,y,width,kind,mediaHash,url,crop,locked,converted,groupId,deleted,sectionId,widthMode,textSize,deletedAt,groupPath,contentScale'
const bindings=columns.split(',').map(c=>'@'+c).join(',')
const edgeColumns='id,workspaceId,fromId,toId,explanation,originId,label,direction,route,fromAnchor,toAnchor,fromKind,toKind'
const edgeBindings=edgeColumns.split(',').map(c=>'@'+c).join(',')
const sectionColumns='id,workspaceId,parentId,title,x,y,width,height,color,collapsed,locked'
const sectionBindings=sectionColumns.split(',').map(c=>'@'+c).join(',')
const unpackSection=(r:SectionRow):Section=>({...r,locked:!!r.locked,collapsed:!!r.collapsed})
const validName=(v:string)=>{if(typeof v!=='string'||!v.trim()||v.length>300)throw new Error('Enter a workspace name');return v.trim()}
function geometry(g:Geometry){if(!Number.isFinite(g.x)||!Number.isFinite(g.y)||!Number.isFinite(g.width)||g.width<80||g.width>100000)throw new Error('Invalid placement geometry');return g}
function assertUnlocked(rows:Row[]){if(rows.some(r=>r.locked||groupLocked(r)))throw new Error('Unlock protected material before making this change')}
function validateDoc(doc:Document){
  if(!doc||doc.type!=='doc'||!Array.isArray(doc.content))throw new Error('Invalid text document')
  readStructured(doc)
  const serialized=JSON.stringify(doc)
  if(serialized.length>8_000_000)throw new Error('Text document exceeds 8 MB')
  return serialized
}
export class Library {
  readonly db:Database.Database
  readonly path:string
  readonly sessionId=randomUUID()
  private history=new History<Snapshot>()
  private freshEmptyText=new Map<string,string>()
  private writerLock:Database.Database|null=null
  constructor(path:string){
    this.path=path
    const connection=openLibraryConnection(path)
    this.db=connection.db
    this.writerLock=connection.writerLock
  }
  close(){this.history.clear();try{this.db.close()}finally{this.writerLock?.close();this.writerLock=null}}
  listWorkspaces():Workspace[]{return this.db.prepare('SELECT * FROM workspaces WHERE trashedAt IS NULL AND purgedAt IS NULL ORDER BY createdAt,rowid').all() as Workspace[]}
  workspace(id:string,historical=false):Workspace{
    const w=this.db.prepare('SELECT * FROM workspaces WHERE id=?').get(id) as Workspace|undefined
    if(!w)throw new Error('Workspace not found')
    if(w.purgedAt!=null&&!historical)throw new Error('Workspace permanently deleted')
    if(w.trashedAt!=null&&!historical)throw new Error('Workspace is in Trash')
    return w
  }
  createWorkspace(kind:WorkspaceKind,name:string,forkOf:string|null=null):Workspace{
    if(kind!=='Universe'&&kind!=='Canvas')throw new Error('Invalid workspace kind')
    if(forkOf)this.workspace(forkOf)
    const w={id:randomUUID(),kind,name:validName(name),createdAt:Date.now(),forkOf,trashedAt:null,purgedAt:null,lifecycle:0}
    this.db.prepare('INSERT INTO workspaces(id,kind,name,createdAt,forkOf,trashedAt,lifecycle) VALUES(@id,@kind,@name,@createdAt,@forkOf,@trashedAt,@lifecycle)').run(w);return w
  }
  listTrashedWorkspaces():Workspace[]{return this.db.prepare('SELECT * FROM workspaces WHERE trashedAt IS NOT NULL AND purgedAt IS NULL ORDER BY trashedAt DESC,rowid DESC').all() as Workspace[]}
  workspaceTrashImpact(id:string){
    const workspace=this.workspace(id,true)
    const snapshot=this.snapshot(id)
    const pending=this.db.prepare("SELECT id,version FROM proposals WHERE status='pending' AND (fromWorkspaceId=? OR toWorkspaceId=?) ORDER BY id").all(id,id)
    const placements=snapshot.placements.filter(p=>!p.deleted).length
    return {workspace,placements,pendingReviews:pending.length,token:createHash('sha256').update(JSON.stringify({workspace,snapshot,pending})).digest('hex')}
  }
  trashWorkspace(id:string,token:string){
    return this.db.transaction(()=>{
      const w=this.workspace(id,true);if(w.purgedAt!=null)throw new Error('Workspace permanently deleted');if(w.trashedAt!=null)return w
      if(this.workspaceTrashImpact(id).token!==token)throw new Error('Workspace changed; review the updated impact before moving to Trash')
      this.assertWritable(this.rows(id).filter(p=>!p.deleted));if(this.sectionRows(id).some(s=>s.locked))throw new Error('Unlock protected sections first')
      this.db.prepare('UPDATE workspaces SET trashedAt=?,lifecycle=lifecycle+1 WHERE id=?').run(Date.now(),id)
      if(this.getSetting<string|null>('activeWorkspace',null)===id){const live=this.listWorkspaces(),recent=this.getSetting<{recent:string[]}>('navigation',{recent:[]}).recent;this.setSetting('activeWorkspace',recent.find(x=>live.some(w=>w.id===x))??live.at(-1)?.id??null)}
      return this.workspace(id,true)
    })()
  }
  restoreWorkspace(id:string){
    return this.db.transaction(()=>{
      const w=this.workspace(id,true);if(w.purgedAt!=null)throw new Error('Workspace permanently deleted');if(w.trashedAt==null)return w
      this.db.prepare('UPDATE workspaces SET trashedAt=NULL,lifecycle=lifecycle+1 WHERE id=?').run(id)
      if(!this.getSetting('activeWorkspace',null))this.setSetting('activeWorkspace',id)
      return this.workspace(id)
    })()
  }
  private paused(p:Proposal){return p.status==='pending'&&[p.fromWorkspaceId,p.toWorkspaceId].some(id=>this.workspace(id,true).trashedAt!=null)}
  private assertProposalActive(p:Proposal){if(this.paused(p))throw new Error('Review paused: a workspace is in Trash')}
  renameWorkspace(id:string,name:string){this.workspace(id);this.db.prepare('UPDATE workspaces SET name=? WHERE id=?').run(validName(name),id);return this.workspace(id)}
  private rows(id:string):Row[]{return this.db.prepare('SELECT * FROM placements WHERE workspaceId=? ORDER BY rowid').all(id) as Row[]}
  private sectionRows(id:string):SectionRow[]{return this.db.prepare('SELECT * FROM sections WHERE workspaceId=? ORDER BY rowid').all(id) as SectionRow[]}
  private snapshot(id:string):Snapshot{return {placements:this.rows(id),connections:this.db.prepare('SELECT * FROM connections WHERE workspaceId=? ORDER BY rowid').all(id) as Connection[],sections:this.sectionRows(id),removed:this.db.prepare('SELECT * FROM removed_connections WHERE workspaceId=? ORDER BY rowid').all(id) as Connection[]}}
  private restoreSnapshot(id:string,s:Snapshot,previous:Snapshot){
    this.db.transaction(()=>{
      const live=new Map(this.rows(id).map(p=>[p.id,p])),before=new Map(previous.placements.map(p=>[p.id,p])),after=new Map(s.placements.map(p=>[p.id,p]))
      const prevEdges=new Map(previous.connections.map(c=>[c.id,c])),nextEdges=new Map(s.connections.map(c=>[c.id,c]))
      const actualEdges=new Map(this.snapshot(id).connections.map(c=>[c.id,c]))
      for(const [key,expected] of prevEdges)if(JSON.stringify(actualEdges.get(key))!==JSON.stringify(expected))throw new Error('Connection history changed; cannot replay a stale inverse')
      for(const [key] of nextEdges)if(!prevEdges.has(key)&&actualEdges.has(key))throw new Error('Connection history changed; cannot overwrite an existing edge')
      const liveSections=new Map(this.sectionRows(id).map(r=>[r.id,r])),prevSections=new Map((previous.sections??[]).map(r=>[r.id,r])),nextSections=new Map((s.sections??[]).map(r=>[r.id,r]))
      // Parent/child and placement membership references are deferred to transaction commit.
      for(const [key,r] of nextSections){
        const now=liveSections.get(key),expected=prevSections.get(key)
        if(now?.locked&&expected&&Object.keys(r).some(k=>k!=='locked'&&JSON.stringify(r[k as keyof SectionRow])!==JSON.stringify(expected[k as keyof SectionRow])))throw new Error('Unlock protected section first')
        if(!now)this.insertSection(r)
        else if(expected){const next={...now};for(const k of Object.keys(r) as (keyof SectionRow)[])if(JSON.stringify(r[k])!==JSON.stringify(expected[k]))Object.assign(next,{[k]:r[k]});this.writeSection(next)}
      }
      for(const [key,c] of prevEdges)if(!nextEdges.has(key))this.db.prepare('DELETE FROM connections WHERE id=? AND workspaceId=?').run(key,id)
      for(const [key,p] of before)if(!after.has(key)&&live.has(key)){
        const current=live.get(key)!
        // Undo can remove a copy created with inherited locks, never a later protected edit.
        if(p.groupId&&JSON.stringify(current)===JSON.stringify(p)){
          this.assertWritable([{...current,locked:0,groupId:null,groupPath:null}])
        }else this.assertWritable([current])
        this.db.prepare("DELETE FROM connections WHERE (fromKind='placement' AND fromId=?) OR (toKind='placement' AND toId=?)").run(key,key)
        this.db.prepare('DELETE FROM placements WHERE id=? AND workspaceId=?').run(key,id)
      }
      for(const [key,p] of after){
        const now=live.get(key),expected=before.get(key)
        if(!now){this.insertRow(p);continue}
        if(!expected)continue
        const changed=(k:keyof Row)=>JSON.stringify(p[k])!==JSON.stringify(expected[k])
        if(columns.split(',').some(k=>k!=='locked'&&k!=='groupPath'&&changed(k as keyof Row)))this.assertWritable([now])
        const next={...now}
        for(const k of columns.split(',') as (keyof Row)[])if(changed(k))(next as Record<string,unknown>)[k]=p[k]
        // Cross-workspace decisions are durable. An older undo may change wording,
        // but may not revert ownership or a subsequently accepted shared revision.
        if(now.itemId!==expected.itemId){
          next.itemId=now.itemId
          if(changed('revisionId'))next.revisionId=this.revision(now.itemId,this.revisionContent(p.revisionId))
          else next.revisionId=now.revisionId
          next.sharedRevisionId=now.sharedRevisionId
        }else if(now.sharedRevisionId!==expected.sharedRevisionId)next.sharedRevisionId=now.sharedRevisionId
        const assignments=columns.split(',').filter(k=>k!=='id').map(k=>k+'=@'+k).join(',')
        this.db.prepare('UPDATE placements SET '+assignments+' WHERE id=@id').run(next)
      }
      const prevRemoved=new Map((previous.removed??[]).map(c=>[c.id,c])),nextRemoved=new Map((s.removed??[]).map(c=>[c.id,c]))
      for(const [key] of prevRemoved)if(!nextRemoved.has(key))this.db.prepare('DELETE FROM removed_connections WHERE id=? AND workspaceId=?').run(key,id)
      for(const [key,c] of nextRemoved)if(JSON.stringify(prevRemoved.get(key))!==JSON.stringify(c))this.db.prepare('INSERT OR REPLACE INTO removed_connections('+edgeColumns+') VALUES('+edgeBindings+')').run({...defaultConnectionStyle,fromKind:'placement',toKind:'placement',...c})
      for(const [key,c] of nextEdges){
        const old=prevEdges.get(key)
        if(old&&JSON.stringify(old)===JSON.stringify(c))continue
        if(!this.endpointExists(id,c.fromId,c.fromKind??'placement',true)||!this.endpointExists(id,c.toId,c.toKind??'placement',true))throw new Error('Cannot restore connection: endpoint no longer exists');this.db.prepare('INSERT OR REPLACE INTO connections('+edgeColumns+') VALUES('+edgeBindings+')').run({...defaultConnectionStyle,...c})
      }
      for(const [key,r] of prevSections)if(!nextSections.has(key)&&liveSections.has(key)){
        if(liveSections.get(key)!.locked)throw new Error('Unlock protected section first')
        this.db.prepare('DELETE FROM sections WHERE id=? AND workspaceId=?').run(key,id)
      }
    })()
  }
  private suppressHistory=false
  validateApproved(fn:()=>unknown){
    if(this.suppressHistory)throw new Error('Nested validation is not allowed')
    const rollback=Symbol('validation rollback')
    this.suppressHistory=true
    try{this.db.transaction(()=>{fn();throw rollback})()}catch(e){if(e!==rollback)throw e}finally{this.suppressHistory=false}
  }
  atomicApproved<T>(id:string|null,fn:()=>T,createdId?:(result:T)=>string|null):T{
    if(this.suppressHistory)throw new Error("Nested approval is not allowed")
    const before=id?this.snapshot(id):null
    this.suppressHistory=true
    let result:T;try{result=this.db.transaction(fn)()}finally{this.suppressHistory=false}
    if(id&&before)this.record(id,before,this.snapshot(id));else if(createdId){const newId=createdId(result);if(newId)this.record(newId,{placements:[],connections:[],sections:[]},this.snapshot(newId))}return result
  }
  private record(id:string,before:Snapshot,after:Snapshot,key?:string){
    if(this.suppressHistory)return
    const delta=<T extends {id:string}>(a:T[],b:T[])=>{
      const other=new Map(b.map(p=>[p.id,JSON.stringify(p)]))
      return a.filter(p=>JSON.stringify(p)!==other.get(p.id))
    }
    this.history.record(id,{placements:delta(before.placements,after.placements),connections:delta(before.connections,after.connections),sections:delta(before.sections??[],after.sections??[]),removed:delta(before.removed??[],after.removed??[])},{placements:delta(after.placements,before.placements),connections:delta(after.connections,before.connections),sections:delta(after.sections??[],before.sections??[]),removed:delta(after.removed??[],before.removed??[])},key)
  }
  private mutate<T>(id:string,operation:()=>T,key?:string,beforeTransform?:(s:Snapshot)=>Snapshot,heights?:Record<string,number>,connectionChoices:ConnectionMergeDecision[]=[]):T{
    this.workspace(id)
    const {result,before,after}=this.db.transaction(()=>{
      const before=this.snapshot(id),result=operation()
      this.reconcileSections(id,before,heights)
      this.reconcileConnections(id,before,connectionChoices)
      const after=this.snapshot(id)
      return {before:beforeTransform?beforeTransform(before):before,result,after}
    })()
    this.record(id,before,after,key)
    return result
  }
  undo(id:string){this.workspace(id);return this.history.undo(id,(s,previous)=>this.restoreSnapshot(id,s,previous))}
  redo(id:string){this.workspace(id);return this.history.redo(id,(s,previous)=>this.restoreSnapshot(id,s,previous))}
  private revision(itemId:string,doc:Document){
    const id=randomUUID();this.db.prepare('INSERT INTO revisions VALUES(?,?,?,?)').run(id,itemId,validateDoc(doc),Date.now());return id
  }
  revisionContent(id:string):Document{
    const r=this.db.prepare('SELECT content FROM revisions WHERE id=?').get(id) as {content:string}|undefined
    if(!r)throw new Error('Revision not found')
    return JSON.parse(r.content) as Document
  }
  private insertRow(row:Row){this.db.prepare('INSERT INTO placements('+columns+') VALUES('+bindings+')').run({...row,groupPath:row.groupPath??null,contentScale:row.contentScale??1,sectionId:row.sectionId??null,widthMode:row.widthMode??'manual',textSize:row.textSize??null,deletedAt:row.deletedAt??null})}
  private row(id:string,allowDeleted=false):Row{
    const p=this.db.prepare('SELECT * FROM placements WHERE id=?').get(id) as Row|undefined
    if(!p||(!allowDeleted&&p.deleted))throw new Error('Placement not found')
    this.workspace(p.workspaceId);return p
  }
  private unpack(row:Row,doc?:Document):Placement{
    return {groupPath:null,contentScale:1,...row,content:doc??this.revisionContent(row.revisionId),crop:row.crop?JSON.parse(row.crop) as Crop:null,locked:!!row.locked,converted:!!row.converted,deleted:!!row.deleted}
  }
  placement(id:string,allowDeleted=false){return this.unpack(this.row(id,allowDeleted))}
  readWorkspace(id:string,historical=false):WorkspaceView{
    const w=this.workspace(id,historical)
    const {placements,connections,sections}=this.snapshot(id)
    const visible=placements.filter(p=>!p.deleted)
    const docs=new Map((this.db.prepare('SELECT DISTINCT r.id,r.content FROM revisions r JOIN placements p ON p.revisionId=r.id WHERE p.workspaceId=? AND p.deleted=0').all(id) as {id:string;content:string}[]).map(r=>[r.id,JSON.parse(r.content) as Document]))
    const graph=createConnectionGraph({placements:visible,sections})
    return {...w,sections:(sections??[]).map(unpackSection),placements:visible.map(p=>this.unpack(p,docs.get(p.revisionId))),connections:connections.filter(c=>edgeEndpoints(c).every(graph.has))}
  }
  // First runtime adapter: an independent root placement uses the same
  // planner for creation, coordinate edits, manual resize and layout commits.
  // The surrounding transaction owns history and rolls back on infeasibility.
  private commitRootPlacementGeometry(rows:Row[],previous:Row[]=[],heights?:Record<string,number>){
    const policy=spacingPolicy(readUISettings(this.getSetting('uiSettings',null)))
    if(!policy.enabled||!rows.length||rows.some(row=>row.sectionId||pathOf(row).length))return
    const view=this.readWorkspace(rows[0].workspaceId)
    const measured=spatialInput(view,heights).heights
    const originals=new Map(previous.map(p=>[p.id,p]))
    const placements=view.placements.map(p=>{const old=originals.get(p.id);return old?{...p,x:old.x,y:old.y,width:old.width}:p})
    const desired=Object.fromEntries(rows.map(row=>[row.id,{x:row.x,y:row.y,width:row.width,height:measured[row.id]}]))
    const plan=planIndependentGeometry({placements,sections:view.sections,heights:measured},desired,policy)
    if(!plan.ok)throw new Error(describePlanFailure(plan))
    const update=this.db.prepare('UPDATE placements SET x=?,y=? WHERE id=?')
    const byId=new Map(view.placements.map(p=>[p.id,p]))
    for(const u of plan.units){
      if(!u.id.startsWith('placement:'))continue
      const p=byId.get(u.id.slice('placement:'.length))!
      if(u.x===p.x&&u.y===p.y)continue
      this.assertWritable([this.row(p.id)])
      geometry({...p,x:u.x,y:u.y});update.run(u.x,u.y,p.id)
    }
  }
  // Resolve rigid root units and apply their translations as part of mutate().
  private translateRootUnits(id:string,ids:string[],delta:{x:number;y:number},heights?:Record<string,number>,creating=false){
    const policy=spacingPolicy(readUISettings(this.getSetting('uiSettings',null)))
    const view=this.readWorkspace(id)
    const translations=planRootTranslation(spatialInput(view,heights),ids,delta,policy,creating)
    const update=this.db.prepare('UPDATE placements SET x=?,y=? WHERE id=?')
    for(const t of translations){const row=this.row(t.id);if(!creating)this.assertWritable([row]);const g=geometry({...row,x:row.x+t.dx,y:row.y+t.dy});update.run(g.x,g.y,row.id)}
  }
  private insertNewPlacement(id:string,g:Geometry,doc:Document,extra:Partial<Pick<Row,'kind'|'mediaHash'|'url'|'widthMode'|'textSize'>>={}):Row{
    geometry(g);validateDoc(doc)
    const itemId=randomUUID();this.db.prepare('INSERT INTO items VALUES(?)').run(itemId)
    const revisionId=this.revision(itemId,doc)
    const row:Row={id:randomUUID(),workspaceId:id,itemId,revisionId,sharedRevisionId:revisionId,originId:null,originWorkspaceId:null,x:g.x,y:g.y,width:g.width,kind:extra.kind??'text',mediaHash:extra.mediaHash??null,url:extra.url??null,crop:null,locked:0,converted:0,groupId:null,deleted:0,sectionId:null,widthMode:extra.widthMode??'manual',textSize:extra.textSize??null,deletedAt:null}
    this.insertRow(row);return row
  }
  add(id:string,g:Geometry,doc:Document=textDocument(''),extra:Partial<Pick<Row,'kind'|'mediaHash'|'url'|'widthMode'|'textSize'>>={}):Placement{
    return this.mutate(id,()=>{
      const row=this.insertNewPlacement(id,g,doc,extra)
      this.commitRootPlacementGeometry([row])
      return this.placement(row.id)
    })
  }
  addIndependentBatch(id:string,entries:{geometry:Geometry;content:Document}[]):Placement[]{
    if(!entries.length||entries.length>1000)throw new Error('Invalid independent capture batch')
    return this.mutate(id,()=>{
      const policy=spacingPolicy(readUISettings(this.getSetting('uiSettings',null)))
      const view=this.readWorkspace(id),heights=Object.fromEntries(view.placements.map(p=>[p.id,estimatePortableHeight(p)]))
      const fixed=unitRects(buildSpatialScopes({placements:view.placements,sections:view.sections,heights})[0])
      const batch=entries.map((e,i)=>({id:'batch:'+i,...geometry(e.geometry),height:estimatePortableHeight({kind:'text',content:e.content,width:e.geometry.width}),locked:false}))
      const planned=planBatchTranslation(fixed,batch,policy)
      return entries.map((e,i)=>this.placement(this.insertNewPlacement(id,planned[i],e.content).id))
    })
  }
  private contentWidth(doc:Document,textSize:number|null= null,measured?:number){
    // Q36: no fixed universal cap. Intrinsic measurement wins when the renderer
    // supplied one; otherwise the glyph estimate is the intrinsic width.
    const ui=readUISettings(this.getSetting('uiSettings',null)),size=textSize??ui.canvasFontSize
    const approximate=documentText(doc).split('\n').reduce((max,line)=>Math.max(max,Array.from(line).reduce((n,ch)=>n+(/[^\u0000-\u00ff]/.test(ch)?1: /[MW@#]/.test(ch)?.88:/[il., ]/.test(ch)?.30:.56),0)),0)*size+36
    return Math.max(80,Math.ceil(typeof measured==='number'&&Number.isFinite(measured)?measured:approximate))
  }
  private contextualTextWidth(workspaceId:string,p:Pick<Placement,'id'|'x'|'y'|'width'|'widthMode'|'textSize'|'locked'|'groupId'|'groupPath'|'sectionId'>,doc:Document,measured?:number,heights?:Record<string,number>,explicitAuto=false){
    const ui=readUISettings(this.getSetting('uiSettings',null))
    const toBox=(q:typeof p,content:Document):SizingBox=>({id:q.id,x:q.x,y:q.y,width:q.width,height:heights?.[q.id]??estimatePortableHeight({kind:'text',width:q.width,content}),widthMode:q.widthMode??'manual',locked:!!q.locked})
    const peers=this.readWorkspace(workspaceId).placements.filter(q=>q.id!==p.id&&q.kind==='text'&&!readStructured(q.content)&&(q.sectionId??null)===(p.sectionId??null)&&(q.groupPath??null)===(p.groupPath??null)&&q.groupId===p.groupId).map(q=>toBox(q,q.content))
    const box=toBox(p,doc)
    const intrinsic=this.contentWidth(doc,p.textSize,measured)
    return planTextWidth({box,peers,intrinsicWidth:intrinsic,rowHeight:box.height,maxGap:ui.fibonacciMax,preferences:{...ui,autoTextWidth:explicitAuto||ui.autoTextWidth}}).width
  }
  // Geometry is planned before a text width transition commits. Non-placement
  // siblings are protected here; moving their envelopes requires the collective
  // geometry transaction rather than partially moving their members.
  private planTextGeometry(row:Row,width:number,doc:Document,measurement?:ReflowMeasurement){
    const policy=spacingPolicy(readUISettings(this.getSetting('uiSettings',null)))
    if(!policy.enabled)return {positions:[] as LayoutRect[]}
    const view=this.readWorkspace(row.workspaceId),heights=Object.fromEntries(view.placements.map(p=>[p.id,measurement?.before[p.id]??estimatePortableHeight(p)]))
    const target='placement:'+row.id,scopes:SpatialScope[]=[]
    const walk=(scope:SpatialScope)=>{if(scope.skipped)return;scopes.push(scope);scope.children.forEach(walk)}
    buildSpatialScopes({placements:view.placements,sections:view.sections,heights}).forEach(walk)
    const scope=scopes.find(s=>s.units.some(u=>u.id===target))
    if(!scope)return {positions:[] as LayoutRect[],warning:'Text sizing is not available in this spatial scope.'}
    const oldHeight=heights[row.id],height=measurement?.after??estimatePortableHeight({kind:'text',content:doc,width})
    if(width===row.width&&height===oldHeight)return {positions:[] as LayoutRect[]}
    const units=unitRects(scope).map(u=>({...u,locked:u.locked||!u.id.startsWith('placement:')}))
    const plan=planSpacing({units,moving:[target],desired:{[target]:{width,height}},policy,strategy:policy.reflowStrategy})
    if(!plan.ok)return {positions:[] as LayoutRect[],warning:describePlanFailure(plan)}
    const byId=new Map(units.map(u=>[u.id,u]))
    return {positions:plan.units.filter(u=>u.id.startsWith('placement:')&&(u.x!==byId.get(u.id)!.x||u.y!==byId.get(u.id)!.y)).map(u=>({...u,id:u.id.slice('placement:'.length)}))}
  }
  private applyTextPositions(positions:LayoutRect[]){
    const update=this.db.prepare('UPDATE placements SET x=?,y=? WHERE id=?')
    for(const p of positions){this.assertWritable([this.row(p.id)]);update.run(p.x,p.y,p.id)}
  }
  private recontextualizeText(id:string,heights?:Record<string,number>){
    const p=this.placement(id)
    if(p.kind!=='text'||p.widthMode!=='auto'||readStructured(p.content))return
    const width=this.contextualTextWidth(p.workspaceId,p,p.content,undefined,heights),planned=this.planTextGeometry(this.row(id),width,p.content)
    if(planned.warning)throw new Error(planned.warning)
    this.applyTextPositions(planned.positions)
    this.db.prepare('UPDATE placements SET width=? WHERE id=?').run(geometry({...p,width}).width,id)
  }
  addAutoText(id:string,point:{x:number;y:number},doc:Document=textDocument('')){
    if(readStructured(doc))throw new Error('Auto width applies to prose')
    const auto=readUISettings(this.getSetting('uiSettings',null)).autoTextWidth
    const initial=auto?this.contentWidth(doc):260
    const width=auto?this.contextualTextWidth(id,{id:'new-text',...point,width:initial,widthMode:'auto',locked:false,groupId:null,sectionId:null},doc):initial
    const p=this.add(id,{...point,width},doc,{widthMode:auto?'auto':'manual'});if(JSON.stringify(doc)===JSON.stringify(textDocument('')))this.freshEmptyText.set(p.id,p.revisionId);return p
  }
  discardEmptyText(id:string,expectedRevisionId:string){
    if(this.freshEmptyText.get(id)!==expectedRevisionId)return false
    this.freshEmptyText.delete(id)
    const p=this.maybeRow(id)
    if(!p||p.revisionId!==expectedRevisionId||p.sharedRevisionId!==expectedRevisionId||p.locked||p.groupId||p.sectionId||p.originId||p.converted||p.kind!=='text'||JSON.stringify(this.revisionContent(p.revisionId))!==JSON.stringify(textDocument('')))return false
    this.workspace(p.workspaceId)
    const used=this.db.prepare('SELECT 1 FROM placements WHERE id<>? AND (itemId=? OR originId=?) LIMIT 1').get(id,p.itemId,id)
      ||this.db.prepare('SELECT 1 FROM connections WHERE fromId=? OR toId=? LIMIT 1').get(id,id)
      ||this.db.prepare('SELECT 1 FROM removed_connections WHERE fromId=? OR toId=? LIMIT 1').get(id,id)
      ||this.db.prepare('SELECT 1 FROM commits WHERE instr(snapshot,?)>0 LIMIT 1').get(id)
      ||this.db.prepare('SELECT 1 FROM proposals WHERE instr(changes,?)>0 LIMIT 1').get(id)
      ||this.db.prepare('SELECT 1 FROM agent_requests WHERE instr(body,?)>0 LIMIT 1').get(id)
    if(used)return false
    this.db.transaction(()=>{this.db.prepare('DELETE FROM placements WHERE id=?').run(id)})()
    this.history.forgetMatching(p.workspaceId,s=>s.placements.some(r=>r.id===id)||s.connections.some(c=>c.fromId===id||c.toId===id))
    return true
  }
  setTextStyle(id:string,patch:{widthMode?:'auto'|'manual';textSize?:number|null}){
    const row=this.row(id);this.assertWritable([row])
    if(row.kind!=='text'||readStructured(this.revisionContent(row.revisionId)))throw new Error('Text style applies to prose')
    if(Object.keys(patch).some(k=>!['widthMode','textSize'].includes(k))||patch.widthMode!==undefined&&!['auto','manual'].includes(patch.widthMode)||patch.textSize!==undefined&&patch.textSize!==null&&!canvasSizes.includes(patch.textSize as typeof canvasSizes[number]))throw new Error('Invalid text style')
    const widthMode=patch.widthMode??row.widthMode??'manual',textSize=patch.textSize===undefined?row.textSize??null:patch.textSize,width=widthMode==='auto'?this.contextualTextWidth(row.workspaceId,{...this.unpack(row),widthMode,textSize},this.revisionContent(row.revisionId),undefined,undefined,true):row.width
    const planned=this.planTextGeometry(row,width,this.revisionContent(row.revisionId));if(planned.warning)throw new Error(planned.warning)
    return this.mutate(row.workspaceId,()=>{this.applyTextPositions(planned.positions);this.db.prepare('UPDATE placements SET width=?,widthMode=?,textSize=? WHERE id=?').run(width,widthMode,textSize,id);return this.placement(id)})
  }
  // Q59: contextual Fit to text restores persistent automatic width until the
  // owner resizes the box again. Manual neighbours keep their own widths.
  fitText(id:string,width?:number){
    const row=this.row(id);this.assertWritable([row])
    const doc=this.revisionContent(row.revisionId)
    if(row.kind!=='text'||readStructured(doc))throw new Error('Fit to text applies to prose')
    const next=this.contextualTextWidth(row.workspaceId,{...this.unpack(row),widthMode:'auto'},doc,width,undefined,true)
    const planned=this.planTextGeometry(row,next,doc);if(planned.warning)throw new Error(planned.warning)
    return this.mutate(row.workspaceId,()=>{
      this.applyTextPositions(planned.positions)
      this.db.prepare("UPDATE placements SET width=?,widthMode='auto' WHERE id=?").run(geometry({...row,width:next}).width,id)
      return this.placement(id)
    })
  }
  // Q54: explicit, undoable normalization. Setting changes never move existing
  // arrangements on their own; this action repairs only invalid gaps, refuses
  // locked material and keeps a section envelope as an owner decision.
  normalizeSpacing(workspaceId:string,measured?:Record<string,number>){
    const view=this.readWorkspace(workspaceId)
    const policy=spacingPolicy(readUISettings(this.getSetting('uiSettings',null)))
    if(!policy.enabled)throw new Error('Enable Fibonacci spacing before normalizing')
    const placements=view.placements.map(p=>({...p})),sections=(view.sections??[]).map(s=>({...s}))
    const heights=Object.fromEntries(placements.map(p=>{const h=measured?.[p.id];return [p.id,typeof h==='number'&&Number.isFinite(h)&&h>0&&h<=100000?h:estimatePortableHeight(p)]}))
    const input={placements,sections,heights}
    const scopes=()=>{const result:SpatialScope[]=[];const walk=(scope:SpatialScope)=>{if(scope.skipped)return;scope.children.forEach(walk);result.push(scope)};buildSpatialScopes(input).forEach(walk);return result}
    const originalPlacement=new Map(view.placements.map(p=>[p.id,p])),originalSection=new Map((view.sections??[]).map(s=>[s.id,s]))
    const changed=(a:{x:number;y:number;width:number},b:{x:number;y:number;width:number})=>a.x!==b.x||a.y!==b.y||a.width!==b.width
    for(const id of scopes().map(s=>s.id)){
      const scope=scopes().find(s=>s.id===id)!
      if(scope.units.length>1){
        const plan=planNormalize(unitRects(scope),policy)
        if(!plan.ok)throw new Error(describePlanFailure(plan))
        const planned=new Map(plan.units.map(unit=>[unit.id,unit]))
        for(const unit of scope.units){
          const next=planned.get(unit.id)!,dx=next.x-unit.x,dy=next.y-unit.y
          if(!dx&&!dy)continue
          if(unit.kind==='section'){
            const tree=new Set([unit.members[0]])
            for(let i=0;i<sections.length;i++)for(const s of sections)if(s.parentId&&tree.has(s.parentId))tree.add(s.id)
            for(const s of sections)if(tree.has(s.id)){s.x+=dx;s.y+=dy}
            for(const p of placements)if(p.sectionId&&tree.has(p.sectionId)){p.x+=dx;p.y+=dy}
          }else for(const p of placements)if(unit.members.includes(p.id)){p.x+=dx;p.y+=dy}
        }
      }
      // Child repairs can enlarge a section envelope. Rebuild its parent scope
      // from the new geometry, not the stale pre-normalization bounds.
      if(scope.kind==='section'){
        const section=sections.find(s=>'section:'+s.id===scope.id)!
        const members=placements.filter(p=>p.sectionId===section.id),children=sections.filter(s=>s.parentId===section.id)
        if(members.some(p=>changed(p,originalPlacement.get(p.id)!))||children.some(s=>changed(s,originalSection.get(s.id)!)||s.height!==originalSection.get(s.id)!.height)){
          if(section.locked)throw new Error('Locked section blocks normalization')
          Object.assign(section,frame([...members.map(p=>({...p,height:heights[p.id]})),...children],section))
        }
      }
    }
    const report=evaluateSpatial(input,policy)
    if(!report.ok)throw new Error(report.violations[0].message)
    const moves=placements.filter(p=>changed(p,originalPlacement.get(p.id)!)),sectionMoves=sections.filter(s=>changed(s,originalSection.get(s.id)!)||s.height!==originalSection.get(s.id)!.height)
    if(!moves.length&&!sectionMoves.length)return true
    const before=this.snapshot(workspaceId)
    this.db.transaction(()=>{
      this.assertWritable(moves.map(p=>this.row(p.id)))
      for(const p of moves){geometry(p);this.db.prepare('UPDATE placements SET x=?,y=? WHERE id=?').run(p.x,p.y,p.id)}
      for(const s of sectionMoves){const row=this.sectionRow(s.id);if(row.locked||this.ancestors(row.parentId).some(a=>a.locked))throw new Error('Locked section blocks normalization');this.writeSection(this.validateSection({...row,x:s.x,y:s.y,width:s.width,height:s.height}))}
    })()
    this.record(workspaceId,before,this.snapshot(workspaceId))
    return true
  }
  edit(id:string,doc:Document,groupTyping=false,expectedRevisionId?:string,measuredWidth?:number,measurement?:ReflowMeasurement):Placement&{layoutWarning?:string}{
    const row=this.row(id),serialized=validateDoc(doc)
    if(JSON.stringify(this.revisionContent(row.revisionId))===serialized)return this.unpack(row)
    this.assertWritable([row])
    if(expectedRevisionId!==undefined&&row.revisionId!==expectedRevisionId)throw new Error("The saved revision changed; your unsaved text was retained.")
    const width=row.widthMode==='auto'&&!readStructured(doc)?this.contextualTextWidth(row.workspaceId,this.unpack(row),doc,measuredWidth,measurement?.before):row.width
    const validHeight=(n:unknown):n is number=>typeof n==='number'&&Number.isFinite(n)&&n>0&&n<=100000
    const beforeHeight=measurement?.before?.[id],afterHeight=measurement?.after
    const reflow=readUISettings(this.getSetting('uiSettings',null)).fibonacciSpacing&&validHeight(beforeHeight)&&validHeight(afterHeight)&&(Math.abs(afterHeight-beforeHeight)>.01||Math.abs(width-row.width)>.01)
    let warning:string|undefined,positions:LayoutRect[]=[]
    if(row.widthMode==='auto'&&!readStructured(doc)){
      const planned=this.planTextGeometry(row,width,doc,measurement);warning=planned.warning;positions=planned.positions
    }else if(reflow){
      // Never move parts of a different group or Section in response to a prose edit.
      const peers=this.rows(row.workspaceId).filter(p=>!p.deleted&&p.sectionId===row.sectionId&&p.groupPath===row.groupPath&&p.groupId===row.groupId&&validHeight(measurement!.before[p.id]))
      const rectangles=peers.map(p=>({...p,height:measurement!.before[p.id],locked:!!p.locked||groupLocked(p)||this.ancestors(p.sectionId).some(s=>s.locked)}))
      const plan=reflowAround(rectangles,id,width,afterHeight!)
      warning=plan.warning
      positions=plan.positions.filter(p=>p.id!==id&&peers.some(r=>r.id===p.id&&(r.x!==p.x||r.y!==p.y)))
      // Check unrelated obstacles before applying any neighbour move.
      const others=this.rows(row.workspaceId).filter(p=>!p.deleted&&!peers.some(q=>q.id===p.id)&&validHeight(measurement!.before[p.id])).map(p=>({...p,height:measurement!.before[p.id]}))
      if(positions.some(p=>others.some(q=>p.x<q.x+q.width&&p.x+p.width>q.x&&p.y<q.y+q.height&&p.y+p.height>q.y))){positions=[];warning='Nearby material blocks spacing reflow.'}
    }
    const operation=()=>{
      const revisionId=this.revision(row.itemId,doc)
      const shared=this.db.prepare('SELECT count(*) n FROM placements WHERE itemId=?').get(row.itemId) as {n:number}
      const sharedRevisionId=shared.n>1||row.revisionId!==row.sharedRevisionId?row.sharedRevisionId:revisionId
      this.db.prepare('UPDATE placements SET revisionId=?,sharedRevisionId=?,width=? WHERE id=?').run(revisionId,sharedRevisionId,warning?row.width:width,id)
      for(const p of positions){this.assertWritable([this.row(p.id)]);this.db.prepare('UPDATE placements SET x=?,y=? WHERE id=?').run(p.x,p.y,p.id)}
      return {...this.placement(id),...(warning?{layoutWarning:warning}:{})}
    }
    const changedGeometry=!!positions.length||!!row.sectionId&&(width!==row.width||validHeight(afterHeight)&&afterHeight!==beforeHeight)
    let result:ReturnType<typeof operation>
    if(changedGeometry)result=this.mutate(row.workspaceId,operation,undefined,undefined,measurement?{...measurement.before,[id]:measurement.after}:undefined)
    else{
      result=this.db.transaction(operation)()
      this.record(row.workspaceId,{placements:[row],connections:[]},{placements:[this.row(id)],connections:[]},groupTyping?'typing:'+id:undefined)
    }
    this.freshEmptyText.delete(id)
    return result
  }
  arrange(id:string,patch:Partial<Geometry>){
    const row=this.row(id);this.assertWritable([row])
    const g=geometry({x:patch.x??row.x,y:patch.y??row.y,width:patch.width??row.width})
    if(row.groupId&&!row.sectionId&&g.width===row.width&&(g.x!==row.x||g.y!==row.y)&&spacingPolicy(readUISettings(this.getSetting('uiSettings',null))).enabled){
      const members=this.collective([id])
      if(isRootTranslationSelection(spatialInput(this.readWorkspace(row.workspaceId)),members.map(p=>p.id)))return this.mutate(row.workspaceId,()=>{this.translateRootUnits(row.workspaceId,members.map(p=>p.id),{x:g.x-row.x,y:g.y-row.y});return this.placement(id)})
    }
    return this.mutate(row.workspaceId,()=>{
      if(row.groupId&&(g.x!==row.x||g.y!==row.y||g.width!==row.width)){
        const members=this.rows(row.workspaceId).filter(p=>!p.deleted&&p.groupId===row.groupId)
        this.assertWritable(members)
        const scale=g.width/row.width
        const next=members.map(p=>({id:p.id,...geometry({x:g.x+(p.x-row.x)*scale,y:g.y+(p.y-row.y)*scale,width:p.width*scale})}))
        const update=this.db.prepare('UPDATE placements SET x=?,y=?,width=? WHERE id=?')
        for(const p of next){update.run(p.x,p.y,p.width,p.id);if(scale!==1)this.db.prepare("UPDATE placements SET widthMode='manual',contentScale=contentScale*? WHERE id=?").run(scale,p.id)}
      }
      this.db.prepare('UPDATE placements SET x=?,y=?,width=? WHERE id=?').run(g.x,g.y,g.width,id)
      if(patch.width!==undefined)this.db.prepare("UPDATE placements SET widthMode='manual' WHERE id=?").run(id)
      else if(!row.groupId&&(g.x!==row.x||g.y!==row.y))this.recontextualizeText(id)
      if(g.x!==row.x||g.y!==row.y||g.width!==row.width)this.commitRootPlacementGeometry([this.row(id)],[row])
      return this.placement(id)
    })
  }
  captureBatch(id:string,g:Geometry,entries:CaptureEntry[],requestId:string,session:string):Placement[]{
    if(session!==this.sessionId)throw new Error('Library changed; choose the material again.')
    this.workspace(id);geometry(g)
    if(!requestId||requestId.length>100||!entries.length||entries.length>100)throw new Error('Invalid capture request')
    const key='capture:'+requestId,receipt=this.getSetting<{workspaceId:string;ids:string[]}|null>(key,null)
    if(receipt){if(receipt.workspaceId!==id)throw new Error('Capture destination changed');return receipt.ids.map(pid=>this.placement(pid))}
    if(entries.reduce((n,e)=>n+(e.kind==='image'?e.bytes.byteLength:0),0)>100*1024*1024)throw new Error('Capture batch exceeds 100 MB')
    return this.mutate(id,()=>{
      const prepared=entries.map((e,i)=>{
        const itemId=randomUUID()
        let doc=textDocument(''),kind:Row['kind']='text',mediaHash:string|null=null,url:string|null=null
        if(e.kind==='text')doc=e.content
        else if(e.kind==='image'){kind='image';if(e.bytes.byteLength>50*1024*1024)throw new Error('Image exceeds 50 MB');mediaHash=this.storeOriginal(Buffer.from(e.bytes),e.mime)}
        else if(e.kind==='link'||e.kind==='imageReference'){url=webURL(e.url);kind=e.kind==='link'?'link':'image';if(kind==='link')doc=textDocument(url)}
        else throw new Error('Unsupported capture')
        this.db.prepare('INSERT INTO items VALUES(?)').run(itemId)
        const revisionId=this.revision(itemId,doc)
        const row:Row={id:randomUUID(),workspaceId:id,itemId,revisionId,sharedRevisionId:revisionId,originId:null,originWorkspaceId:null,...g,kind,mediaHash,url,crop:null,locked:0,converted:0,groupId:null,deleted:0,sectionId:null}
        const ratio=e.kind==='image'?e.aspectRatio:undefined
        if(ratio!==undefined&&(!Number.isFinite(ratio)||ratio<=0||!Number.isFinite(g.width/ratio)))throw new Error('Invalid capture aspect ratio')
        const height=ratio!==undefined?Math.max(48,g.width/ratio+32):estimatePortableHeight({width:g.width,content:doc,kind})
        return {row,id:row.id,x:g.x,y:g.y,width:g.width,height}
      })
      const policy=spacingPolicy(readUISettings(this.getSetting('uiSettings',null)))
      const result=compactGrid(prepared,g,policy.enabled?policy.preferredGap:8).map(p=>{const row={...p.row,...geometry({x:p.x,y:p.y,width:p.width})};this.insertRow(row);return this.unpack(row)})
      if(result.length===1)this.commitRootPlacementGeometry([this.row(result[0].id)],[],{[result[0].id]:prepared[0].height})
      this.setSetting(key,{workspaceId:id,ids:result.map(p=>p.id)})
      return result.map(p=>this.placement(p.id))
    })
  }
  arrangeSelection(ids:string[],mode:ArrangeMode,dx=0,dy=0){
    const chosen=this.selection(ids),id=chosen[0].workspaceId
    const groups=new Set(chosen.map(p=>p.groupId).filter(Boolean)),keys=new Set(chosen.map(p=>p.id))
    const rows=this.rows(id).filter(p=>!p.deleted&&(keys.has(p.id)||p.groupId&&groups.has(p.groupId)))
    this.assertWritable(rows)
    if(mode!=='nudge'&&groups.size)throw new Error('Ungroup before aligning or distributing')
    if(!['nudge','left','top','distribute'].includes(mode)||!Number.isFinite(dx)||!Number.isFinite(dy))throw new Error('Invalid arrangement')
    const sorted=[...rows].sort((a,b)=>a.x-b.x),left=Math.min(...rows.map(p=>p.x)),top=Math.min(...rows.map(p=>p.y))
    const right=Math.max(...rows.map(p=>p.x+p.width)),gap=(right-left-rows.reduce((n,p)=>n+p.width,0))/Math.max(1,rows.length-1)
    if(mode==='distribute'&&rows.length<3)throw new Error('Select at least three items')
    if(mode==='nudge'&&(dx||dy)&&rows.length>1&&spacingPolicy(readUISettings(this.getSetting('uiSettings',null))).enabled&&isRootTranslationSelection(spatialInput(this.readWorkspace(id)),rows.map(p=>p.id))){
      return this.mutate(id,()=>{this.translateRootUnits(id,rows.map(p=>p.id),{x:dx,y:dy});return rows.map(p=>this.placement(p.id))})
    }
    return this.mutate(id,()=>{
      let x=left;const update=this.db.prepare('UPDATE placements SET x=?,y=? WHERE id=?')
      for(const p of sorted){const next=geometry({...p,x:mode==='nudge'?p.x+dx:mode==='left'?left:mode==='distribute'?x:p.x,y:mode==='nudge'?p.y+dy:mode==='top'?top:p.y});update.run(next.x,next.y,p.id);x+=p.width+gap}
      if(mode==='nudge'&&(dx||dy))this.commitRootPlacementGeometry(rows.map(p=>this.row(p.id)),rows)
      return rows.map(p=>this.placement(p.id))
    })
  }
  private collective(ids:string[]){
    const chosen=this.selection(ids),keys=new Set([...chosen,...this.groupProtection(chosen)].map(p=>p.id))
    return this.rows(chosen[0].workspaceId).filter(p=>!p.deleted&&keys.has(p.id))
  }
  transformSelection(ids:string[],anchor:{x:number;y:number},delta:{x:number;y:number},scale:number,sectionId?:string|null,exact=false,heights?:Record<string,number>,scaledHeights?:Record<string,number>,bypassSpacing=false,connectionChoices:ConnectionMergeDecision[]=[]){
    const rows=exact?this.selection(ids):this.collective(ids);this.assertWritable(rows)
    // Editing inside a group cannot move a subset into another Section.
    if(exact&&sectionId!==undefined&&this.collective(ids).length!==rows.length)sectionId=undefined
    if(sectionId){
      this.checkSectionDestination(sectionId,rows[0].workspaceId)
      if(this.ancestors(sectionId).some(s=>s.collapsed))throw new Error('Expand section first')
    }
    if(!Number.isFinite(scale)||scale<=0||![anchor.x,anchor.y,delta.x,delta.y].every(Number.isFinite))throw new Error('Invalid collective transform')
    const policy=spacingPolicy(readUISettings(this.getSetting('uiSettings',null)))
    if(policy.enabled&&scale===1&&(delta.x||delta.y)&&(sectionId===undefined||sectionId===null)&&rows.length>1&&isRootTranslationSelection(spatialInput(this.readWorkspace(rows[0].workspaceId),heights),rows.map(p=>p.id))){
      return this.mutate(rows[0].workspaceId,()=>{this.translateRootUnits(rows[0].workspaceId,rows.map(p=>p.id),delta,heights);return rows.map(p=>this.placement(p.id))},undefined,undefined,heights)
    }
    let next=rows.map(p=>({id:p.id,...geometry({x:anchor.x+(p.x-anchor.x)*scale+delta.x,y:anchor.y+(p.y-anchor.y)*scale+delta.y,width:p.width*scale})}))
    const selected=new Set(rows.map(p=>p.id))
    const ui=readUISettings(this.getSetting('uiSettings',null))
    void bypassSpacing
    let finalHeights=heights
    if(scale!==1&&rows.length>1&&heights&&ui.fibonacciSpacing){
      const valid=(h:unknown):h is number=>typeof h==='number'&&Number.isFinite(h)&&h>0&&h<=100000
      const visible=this.rows(rows[0].workspaceId).filter(p=>!p.deleted&&!this.ancestors(p.sectionId).some(s=>s.collapsed))
      const rects=visible.map(p=>({...p,height:valid(heights[p.id])?heights[p.id]:estimatePortableHeight(this.unpack(p)),locked:!!p.locked||groupLocked(p)||this.ancestors(p.sectionId).some(s=>s.locked)}))
      const plan=planCollectiveScale(rects,[...selected],anchor,delta,scale,scaledHeights)
      this.assertWritable(plan.filter(p=>!selected.has(p.id)).map(p=>this.row(p.id)))
      next=plan.map(p=>({id:p.id,...geometry({x:p.x,y:p.y,width:p.width})}))
      finalHeights={...heights,...Object.fromEntries(plan.map(p=>[p.id,p.height]))}
    }else if(scaledHeights)finalHeights={...heights,...scaledHeights}
    return this.mutate(rows[0].workspaceId,()=>{
      const update=this.db.prepare('UPDATE placements SET x=?,y=?,width=? WHERE id=?')
      const resize=this.db.prepare("UPDATE placements SET widthMode='manual',contentScale=contentScale*? WHERE id=?")
      const join=this.db.prepare('UPDATE placements SET sectionId=? WHERE id=?')
      for(const p of next){
        update.run(p.x,p.y,p.width,p.id)
        if(scale!==1&&selected.has(p.id))resize.run(rows.length>1?scale:1,p.id)
        if(sectionId!==undefined&&selected.has(p.id))join.run(sectionId,p.id)
      }
      if(scale===1&&rows.length===1)this.recontextualizeText(rows[0].id,finalHeights)
      if(rows.length===1&&(sectionId===undefined||sectionId===null)&&!rows[0].sectionId&&(delta.x||delta.y||scale!==1))this.commitRootPlacementGeometry([this.row(rows[0].id)],rows,finalHeights)
      return rows.map(p=>this.placement(p.id))
    },undefined,undefined,finalHeights,connectionChoices)
  }
  duplicateSelection(ids:string[],exact=false){
    const rows=exact?this.selection(ids):this.collective(ids),workspaceId=rows[0].workspaceId
    return this.mutate(workspaceId,()=>{
      const copies=new Map<string,string>(),groups=new Map<string,string>()
      const selectedPath=exact?this.selectedPaths(rows):pathOf
      const policy=spacingPolicy(readUISettings(this.getSetting('uiSettings',null)))
      let dx=32,dy=32
      if(policy.enabled){
        const x=Math.min(...rows.map(p=>p.x)),y=Math.min(...rows.map(p=>p.y)),right=Math.max(...rows.map(p=>p.x+p.width)),bottom=Math.max(...rows.map(p=>p.y+estimatePortableHeight(this.unpack(p))))
        const view=this.readWorkspace(workspaceId),occupied=[...view.placements.map(p=>({...p,height:estimatePortableHeight(p)})),...(view.sections??[])]
        const origin=nearestFreeOrigin({x:right+policy.preferredGap,y},{width:right-x,height:bottom-y},occupied,policy.preferredGap)
        dx=origin.x-x;dy=origin.y-y
      }
      for(const p of rows){
        const itemId=randomUUID();this.db.prepare('INSERT INTO items VALUES(?)').run(itemId)
        const revisionId=this.revision(itemId,this.revisionContent(p.revisionId))
        const path=selectedPath(p)
        const row:Row={...p,id:randomUUID(),itemId,revisionId,sharedRevisionId:revisionId,originId:null,originWorkspaceId:null,locked:path.length?p.locked:0,...remap(membership(path),groups,randomUUID),sectionId:null,x:p.x+dx,y:p.y+dy}
        geometry(row);this.insertRow(row);copies.set(p.id,row.id)
      }
      for(const c of this.readWorkspace(workspaceId).connections){const mapped=remapConnection(c,{placement:copies,group:groups});if(mapped)this.insertConnection({...mapped,id:randomUUID(),originId:null})}
      return [...copies.values()].map(id=>this.placement(id))
    })
  }
  private storeOriginal(bytes:Buffer,_mime:string){
    const mime=imageMime(bytes),hash=createHash('sha256').update(bytes).digest('hex')
    this.db.prepare('INSERT OR IGNORE INTO originals VALUES(?,?,?)').run(hash,mime,bytes);return hash
  }
  importImage(id:string,g:Geometry,bytes:Buffer,mime:string){
    return this.db.transaction(()=>{const hash=this.storeOriginal(bytes,mime);return this.add(id,g,textDocument(''),{kind:'image',mediaHash:hash})})()
  }
  addReference(id:string,g:Geometry,url:string,kind:'link'|'image'='link'){
    const normalized=webURL(url);if(kind!=='link'&&kind!=='image')throw new Error('Invalid reference type')
    return this.add(id,g,textDocument(kind==='link'?normalized:''),{kind,url:normalized})
  }
  repairOriginal(id:string,bytes:Buffer,mime:string,session:string){
    if(session!==this.sessionId)throw new Error('Library changed; choose the file again')
    const p=this.row(id)
    if(!p.mediaHash||createHash('sha256').update(bytes).digest('hex')!==p.mediaHash)throw new Error('This file is not the original (checksum differs)')
    this.storeOriginal(bytes,mime);return this.placement(id)
  }
  editConnection(id:string,explanation:string){
    const edge=this.db.prepare('SELECT * FROM connections WHERE id=?').get(id) as Connection|undefined
    if(!edge)throw new Error('Connection unavailable')
    if(typeof explanation!=='string'||explanation.length>10000)throw new Error('Invalid explanation')
    return this.mutate(edge.workspaceId,()=>{this.db.prepare('UPDATE connections SET explanation=? WHERE id=?').run(explanation,id);return {...edge,explanation}})
  }
  media(hash:string){return this.db.prepare('SELECT mime,bytes FROM originals WHERE hash=?').get(hash) as {mime:string;bytes:Buffer}|undefined}
  keepOffline(id:string,bytes:Buffer,mime:string){
    const p=this.row(id);if(p.kind!=='image')throw new Error('Only images can be kept offline');this.assertWritable([p])
    return this.mutate(p.workspaceId,()=>{
      const hash=this.storeOriginal(bytes,mime);this.db.prepare('UPDATE placements SET mediaHash=? WHERE id=?').run(hash,id);return this.placement(id)
    })
  }
  crop(id:string,crop:Crop|null){
    const p=this.row(id);if(p.kind!=='image')throw new Error('Only images can be cropped');this.assertWritable([p])
    if(crop&&(![crop.x,crop.y,crop.w,crop.h].every(Number.isFinite)||crop.x<0||crop.y<0||crop.w<=0||crop.h<=0||crop.x+crop.w>1.000001||crop.y+crop.h>1.000001))throw new Error('Invalid crop')
    return this.mutate(p.workspaceId,()=>{this.db.prepare('UPDATE placements SET crop=? WHERE id=?').run(crop?JSON.stringify(crop):null,id);return this.placement(id)})
  }
  storage(){
    const live=new Set((this.db.prepare('SELECT DISTINCT mediaHash FROM placements WHERE mediaHash IS NOT NULL').all() as {mediaHash:string}[]).map(r=>r.mediaHash))
    const historical=new Set<string>()
    for(const row of this.db.prepare('SELECT snapshot FROM commits').iterate() as Iterable<{snapshot:string}>)for(const p of (JSON.parse(row.snapshot) as WorkspaceView).placements)if(p.mediaHash)historical.add(p.mediaHash)
    for(const row of this.db.prepare('SELECT changes FROM proposals').iterate() as Iterable<{changes:string}>)for(const c of JSON.parse(row.changes) as Change[])if(isPlacementChange(c)&&c.source.mediaHash)historical.add(c.source.mediaHash)
    let originalBytes=0,historyOnlyBytes=0,unreferencedBytes=0
    for(const r of this.db.prepare('SELECT hash,length(bytes) bytes FROM originals').iterate() as Iterable<{hash:string;bytes:number}>){
      originalBytes+=r.bytes;if(!live.has(r.hash)){if(historical.has(r.hash))historyOnlyBytes+=r.bytes;else unreferencedBytes+=r.bytes}
    }
    const databaseBytes=Number(this.db.pragma('page_count',{simple:true}))*Number(this.db.pragma('page_size',{simple:true}))
    return {originalBytes,historyOnlyBytes,unreferencedBytes,otherBytes:Math.max(0,databaseBytes-originalBytes)}
  }
  private selection(ids:string[],deleted=false){
    if(!Array.isArray(ids)||!ids.length)throw new Error('Select material first')
    const rows=[...new Set(ids)].map(id=>this.row(id,deleted))
    if(rows.some(r=>r.workspaceId!==rows[0].workspaceId||deleted&&!r.deleted))throw new Error('Select material in one workspace')
    return rows
  }
  private sectionRow(id:string){
    const r=this.db.prepare('SELECT * FROM sections WHERE id=?').get(id) as SectionRow|undefined
    if(!r)throw new Error('Section not found');this.workspace(r.workspaceId);return r
  }
  private insertSection(r:SectionRow){this.db.prepare('INSERT INTO sections('+sectionColumns+') VALUES('+sectionBindings+')').run(r)}
  private writeSection(r:SectionRow){this.db.prepare('UPDATE sections SET '+sectionColumns.split(',').filter(k=>k!=='id').map(k=>k+'=@'+k).join(',')+' WHERE id=@id').run(r)}
  private ancestors(id:string|null|undefined):SectionRow[]{
    const out:SectionRow[]=[],seen=new Set<string>()
    while(id){if(seen.has(id))throw new Error('Section cycle');seen.add(id);const row=this.sectionRow(id);out.push(row);id=row.parentId}
    return out
  }
  private assertWritable(rows:Row[]){assertUnlocked(rows);for(const r of rows)if(this.ancestors(r.sectionId).some(s=>s.locked))throw new Error('Unlock protected section first')}
  private checkSectionDestination(id:string,workspaceId:string,excluded?:Set<string>){
    const chain=this.ancestors(id);if(chain.some(r=>r.workspaceId!==workspaceId))throw new Error('Section belongs to another workspace')
    if(chain.some(r=>excluded?.has(r.id)))throw new Error('Section cycle')
    if(chain.some(r=>r.locked))throw new Error('Unlock protected section first')
  }
  private subtree(s:SectionRow){
    const rows=this.sectionRows(s.workspaceId),ids=new Set([s.id])
    let changed=true;while(changed){changed=false;for(const row of rows)if(row.parentId&&ids.has(row.parentId)&&!ids.has(row.id)){ids.add(row.id);changed=true}}
    return {ids,sections:rows.filter(r=>ids.has(r.id)),placements:this.rows(s.workspaceId).filter(p=>p.sectionId&&ids.has(p.sectionId))}
  }
  private reconcileSections(id:string,before:Snapshot,heights?:Record<string,number>){
    if(!before.sections?.length)return
    const sections=this.sectionRows(id),rows=this.rows(id),live=new Map(rows.filter(p=>!p.deleted).map(p=>[p.id,p]))
    const affected=new Map<string,boolean>(),moved=new Set<string>()
    const mark=(key:string|null|undefined,shrink:boolean)=>{
      if(!key||!sections.some(s=>s.id===key))return
      for(const s of this.ancestors(key))affected.set(s.id,shrink||!!affected.get(s.id))
    }
    for(const p of before.placements){
      if(p.deleted)continue
      const next=live.get(p.id)
      if(p.sectionId!==next?.sectionId){
        mark(p.sectionId,!next?.sectionId||!this.ancestors(next.sectionId).some(s=>s.id===p.sectionId))
        mark(next?.sectionId,false)
        moved.add(p.id)
      }
      else if(next&&(p.x!==next.x||p.y!==next.y||p.width!==next.width||p.revisionId!==next.revisionId&&!!heights?.[p.id])&&
        !sections.some(s=>s.id===p.sectionId&&before.sections?.some(b=>b.id===s.id&&(b.x!==s.x||b.y!==s.y)))){
        mark(p.sectionId,false)
        moved.add(p.id)
      }
    }
    for(const s of before.sections){
      const next=sections.find(t=>t.id===s.id)
      if(!next||s.parentId!==next.parentId){
        mark(s.parentId,true)
        mark(next?.parentId,false)
        if(next)moved.add(next.id)
      }
    }
    const removed=new Set<string>()
    for(const key of [...affected.keys()].sort((a,b)=>this.ancestors(b).length-this.ancestors(a).length)){
      const s=sections.find(t=>t.id===key)!
      if(s.locked)throw new Error('Unlock protected section first')
      if(!before.sections.some(t=>t.id===key))continue
      const shrink=affected.get(key)
      const items=[...live.values()].filter(p=>p.sectionId===key&&(shrink||moved.has(p.id))).map(p=>{
        const measured=heights?.[p.id]
        const height=measured&&Number.isFinite(measured)&&measured>0?measured:estimatePortableHeight(this.unpack(p))
        return {...p,height}
      })
      const children=sections.filter(t=>t.parentId===key&&!removed.has(t.id)&&(shrink||affected.has(t.id)||moved.has(t.id)))
      if(items.length||children.length){
        Object.assign(s,frame([...items,...children],affected.get(key)?undefined:s))
        this.writeSection(this.validateSection(s))
      }else if(shrink){
        this.db.prepare('UPDATE placements SET sectionId=NULL WHERE sectionId=?').run(key)
        if(this.snapshot(id).connections.some(c=>incident(c,{kind:'section',id:key})))throw new Error('Section has a connection: explicitly unwrap and choose an inheritor before moving its last member')
        this.db.prepare('DELETE FROM sections WHERE id=?').run(key)
        removed.add(key)
      }
    }
  }
  private validateSection(r:SectionRow){
    geometry(r);if(!Number.isFinite(r.height)||r.height<60||r.height>100000||!['neutral','blue','green','amber','red','purple'].includes(r.color))throw new Error('Invalid section')
    r.title=validName(r.title);return r
  }
  createSection(workspaceId:string,title:string,g:Geometry&{height:number},ids:string[]=[],parentId:string|null=null,connectionChoices:ConnectionMergeDecision[]=[]){
    this.workspace(workspaceId)
    if(!ids.length)throw new Error('Select material to wrap')
    const members=this.collective(ids)
    if(members.some(p=>p.workspaceId!==workspaceId))throw new Error('Select material in one workspace')
    this.assertWritable(members);if(parentId)this.checkSectionDestination(parentId,workspaceId)
    const section=this.validateSection({id:randomUUID(),workspaceId,parentId,title,x:g.x,y:g.y,width:g.width,height:g.height,color:'neutral',collapsed:0,locked:0})
    return this.mutate(workspaceId,()=>{this.insertSection(section);for(const p of members)this.db.prepare('UPDATE placements SET sectionId=? WHERE id=?').run(section.id,p.id);return unpackSection(section)},undefined,undefined,undefined,connectionChoices)
  }
  updateSection(id:string,patch:SectionPatch,heights?:Record<string,number>,connectionChoices:ConnectionMergeDecision[]=[]){
    const s=this.sectionRow(id);if(Object.keys(patch).some(k=>!['title','x','y','width','height','color','parentId','collapsed','locked'].includes(k))||['locked','collapsed'].some(k=>k in patch&&typeof patch[k as 'locked'|'collapsed']!=='boolean'))throw new Error('Invalid section patch');const next=this.validateSection({...s,...patch,locked:patch.locked===undefined?s.locked:Number(patch.locked),collapsed:patch.collapsed===undefined?s.collapsed:Number(patch.collapsed)})
    const policy=spacingPolicy(readUISettings(this.getSetting('uiSettings',null)))
    if(policy.enabled&&!s.parentId&&!next.parentId&&next.width===s.width&&next.height===s.height&&next.collapsed===s.collapsed&&(next.x!==s.x||next.y!==s.y)){
      const delta=planRootSectionTranslation(spatialInput(this.readWorkspace(s.workspaceId),heights),id,{x:next.x-s.x,y:next.y-s.y},policy)
      next.x=s.x+delta.x;next.y=s.y+delta.y
    }
    const tree=this.subtree(s),dx=next.x-s.x,dy=next.y-s.y,changes=Object.keys(patch).some(k=>k!=='locked'&&k!=='collapsed')
    if(this.ancestors(s.parentId).some(r=>r.locked)&&(changes||patch.locked!==undefined))throw new Error('Unlock protected parent section first')
    if(s.locked&&changes&&patch.locked!==false)throw new Error('Unlock protected section first')
    if(changes){if(tree.sections.some(r=>r.id!==id&&r.locked))throw new Error('Unlock protected child sections first');assertUnlocked(tree.placements.filter(p=>!p.deleted));if(tree.placements.length)this.assertWritable(this.groupProtection(tree.placements).filter(p=>!tree.placements.some(r=>r.id===p.id)))}
    if(next.parentId&&next.parentId!==s.parentId)this.checkSectionDestination(next.parentId,s.workspaceId,tree.ids)
    return this.mutate(s.workspaceId,()=>{
      if(dx||dy){for(const child of tree.sections)if(child.id!==id)this.writeSection(this.validateSection({...child,x:child.x+dx,y:child.y+dy}));for(const p of tree.placements){const g=geometry({...p,x:p.x+dx,y:p.y+dy});this.db.prepare('UPDATE placements SET x=?,y=? WHERE id=?').run(g.x,g.y,p.id)}}
      this.writeSection(next);return unpackSection(next)
    },undefined,undefined,heights,connectionChoices)
  }
  deleteSection(id:string,deleteContents=false,inheritance?:Record<string,ConnectEndpoint|null>,connectionChoices:ConnectionMergeDecision[]=[]){
    const s=this.sectionRow(id),tree=this.subtree(s)
    if(this.ancestors(id).some(r=>r.locked)||tree.sections.some(r=>r.locked))throw new Error('Unlock protected sections first')
    assertUnlocked(tree.placements);if(tree.placements.length)this.assertWritable(this.groupProtection(tree.placements).filter(p=>!tree.placements.some(r=>r.id===p.id)))
    const graph=this.connectionGraph(s.workspaceId),removed=deleteContents?tree.sections.map(t=>({kind:'section' as const,id:t.id})):[{kind:'section' as const,id}]
    const edges=this.snapshot(s.workspaceId).connections.filter(c=>removed.some(e=>incident(c,e)))
    const successors=graph.directChildren({kind:'section',id})
    const choices=inheritance??{}
    if(Object.keys(choices).some(key=>!edges.some(c=>c.id===key)))throw new Error('Unknown connection inheritance choice')
    const redirects:Connection[]=[],archives:Connection[]=[]
    for(const edge of edges){
      const choice=choices[edge.id]
      if(choice===undefined)throw new Error('Choose which direct successor inherits each section connection, or explicitly archive when deleting contents')
      if(choice===null){if(!deleteContents)throw new Error('Unwrap requires a connection inheritor');archives.push(edge);continue}
      if(deleteContents||!successors.some(e=>sameEndpoint(e,choice)))throw new Error('The inheritor must be a surviving direct child of this section')
      this.assertEndpointWritable(s.workspaceId,choice)
      const [a,b]=edgeEndpoints(edge)
      redirects.push(withEndpoints(edge,removed.some(e=>sameEndpoint(a,e))?choice:a,removed.some(e=>sameEndpoint(b,e))?choice:b))
    }
    const all=this.snapshot(s.workspaceId).connections,plan=planConnectionConsolidation(all,all.filter(c=>!archives.some(a=>a.id===c.id)),redirects,connectionChoices)
    return this.mutate(s.workspaceId,()=>{
      for(const c of [...edges,...plan.redirects,...plan.archives])for(const e of edgeEndpoints(c))this.assertEndpointWritable(s.workspaceId,e)
      for(const c of plan.redirects)this.writeConnectionEndpoints(c)
      for(const c of [...archives,...plan.archives])this.archiveConnection(c)
      if(deleteContents){
        for(const p of tree.placements)this.db.prepare('UPDATE placements SET deleted=1,deletedAt=?,sectionId=NULL WHERE id=?').run(p.deletedAt??Date.now(),p.id)
        for(const child of [...tree.sections].reverse())this.db.prepare('DELETE FROM sections WHERE id=?').run(child.id)
      }else{
        this.db.prepare('UPDATE placements SET sectionId=? WHERE sectionId=?').run(s.parentId,id)
        this.db.prepare('UPDATE sections SET parentId=? WHERE parentId=?').run(s.parentId,id)
        this.db.prepare('DELETE FROM sections WHERE id=?').run(id)
      }
      return true
    })
  }
  private groupProtection(rows:Row[]){
    const groups=new Set(rows.map(r=>r.groupId).filter(Boolean));return this.rows(rows[0].workspaceId).filter(r=>!r.deleted&&r.groupId!==null&&groups.has(r.groupId))
  }
  private selectedPaths(selected:(Row|Placement)[]){
    const ids=new Set(selected.map(r=>r.id))
    const outside=new Set(this.rows(selected[0].workspaceId).filter(r=>!r.deleted&&!ids.has(r.id)).flatMap(r=>pathOf(r).map(g=>g.id)))
    return (p:Row|Placement)=>pathOf(p).filter(g=>!outside.has(g.id))
  }
  private changeGroups(rows:Row[],change:(p:Row)=>ReturnType<typeof pathOf>){
    return this.mutate(rows[0].workspaceId,()=>this.applyGroupChange(rows,change))
  }
  private applyGroupChange(rows:Row[],change:(p:Row)=>ReturnType<typeof pathOf>){
    {
      const workspaceId=rows[0].workspaceId
      const update=this.db.prepare('UPDATE placements SET groupId=?,groupPath=? WHERE id=?')
      // Keep the ancestry of recoverable members consistent with live siblings.
      const roots=new Set(rows.map(p=>p.groupId))
      for(const p of this.rows(rows[0].workspaceId))if(p.deleted&&p.groupId&&roots.has(p.groupId)){
        const {groupId,groupPath}=membership(change(p))
        update.run(groupId,groupPath,p.id)
      }
      return rows.map(p=>{
        const {groupId,groupPath}=membership(change(p))
        update.run(groupId,groupPath,p.id)
        return this.placement(p.id)
      })
    }
  }
  flags(ids:string[],patch:{locked?:boolean;converted?:boolean;groupId?:string|null}){
    const rows=this.selection(ids)
    if(Object.keys(patch).some(k=>!['locked','converted','groupId'].includes(k))||['locked','converted'].some(k=>k in patch&&typeof patch[k as 'locked'|'converted']!=='boolean')||patch.groupId!==undefined&&patch.groupId!==null&&typeof patch.groupId!=='string')throw new Error('Invalid flags')
    if(patch.groupId!==undefined){
      if(Object.keys(patch).length!==1)throw new Error('Change group separately')
      const members=this.collective(ids)
      this.assertWritable(members)
      if(patch.groupId===null){
        const groups=new Set(members.map(p=>pathOf(p)[0]?.id).filter((id):id is string=>!!id))
        if([...groups].some(group=>this.groupConnections(rows[0].workspaceId,group).length))throw new Error('This group has a collective connection; choose which member inherits it')
        return this.changeGroups(members,p=>pathOf(p).slice(1))
      }
      const id=patch.groupId
      if(!id||this.rows(rows[0].workspaceId).some(p=>pathOf(p).some(g=>g.id===id)))throw new Error('Invalid group identity')
      return this.changeGroups(members,p=>[{id,locked:false},...pathOf(p)])
    }
    if(patch.locked!==undefined&&patch.converted===undefined&&rows.some(r=>r.groupId)){
      const selectedPath=this.selectedPaths(rows)
      const targets=new Map(rows.map(p=>[p.id,selectedPath(p)[0]?.id]))
      this.assertWritable(rows.map(p=>{
        const target=targets.get(p.id),path=pathOf(p)
        return {...p,locked:0,...membership(target?path.slice(0,path.findIndex(g=>g.id===target)):path)}
      }))
      const groups=new Set(targets.values())
      return this.mutate(rows[0].workspaceId,()=>{
        const update=this.db.prepare('UPDATE placements SET groupPath=? WHERE id=?')
        for(const p of this.rows(rows[0].workspaceId)){
          const path=pathOf(p)
          if(path.some(g=>groups.has(g.id)))update.run(JSON.stringify(path.map(g=>groups.has(g.id)?{...g,locked:patch.locked!}:g)),p.id)
        }
        for(const p of rows)if(!targets.get(p.id))this.db.prepare('UPDATE placements SET locked=? WHERE id=?').run(Number(patch.locked),p.id)
        return rows.map(p=>this.placement(p.id))
      })
    }
    this.assertWritable(rows.map(r=>({...r,locked:0})))
    if(patch.converted!==undefined){
      if(patch.locked!==false)this.assertWritable(rows)
      else this.assertWritable(rows.map(r=>({...r,locked:0})))
    }
    return this.mutate(rows[0].workspaceId,()=>rows.map(r=>{
      this.db.prepare('UPDATE placements SET locked=?,converted=?,groupId=? WHERE id=?').run(patch.locked===undefined?r.locked:Number(patch.locked),patch.converted===undefined?r.converted:Number(patch.converted),patch.groupId===undefined?r.groupId:patch.groupId,r.id)
      return this.placement(r.id)
    }))
  }
  // Q21: grouping is one atomic transaction with external-edge consolidation.
  group(ids:string[],connectionChoices:ConnectionMergeDecision[]=[]){
    if(new Set(ids).size<2)throw new Error('Select at least two elements')
    const rows=this.collective(ids),workspaceId=rows[0].workspaceId
    this.assertWritable(rows)
    if(new Set(rows.map(p=>p.sectionId??null)).size>1)throw new Error('Move material into the same section before grouping')
    const groupId=randomUUID()
    return this.mutate(workspaceId,()=>{
      this.applyGroupChange(rows,p=>[{id:groupId,locked:false},...pathOf(p)])
      return rows.map(p=>this.placement(p.id))
    },undefined,undefined,undefined,connectionChoices)
  }
  tidy(ids:string[],measured?:Record<string,number>,exact=false){
    const rows=exact?this.selection(ids):this.collective(ids),id=rows[0].workspaceId
    this.assertWritable(rows)
    const buckets=new Map<string,Row[]>()
    const selectedPath=exact?this.selectedPaths(rows):pathOf
    for(const r of rows){const group=selectedPath(r)[0]?.id;const key=group?'group:'+group:'item:'+r.id;buckets.set(key,[...(buckets.get(key)??[]),r])}
    const units:LayoutRect[]=[]
    for(const [key,members] of buckets){
      const x=Math.min(...members.map(r=>r.x)),y=Math.min(...members.map(r=>r.y))
      const height=(r:Row)=>{const h=measured?.[r.id];return typeof h==='number'&&Number.isFinite(h)&&h>0&&h<=100000?h:estimatePortableHeight(this.unpack(r))}
      units.push({id:key,x,y,width:Math.max(...members.map(r=>r.x+r.width))-x,height:Math.max(...members.map(r=>r.y+height(r)))-y,locked:members.some(r=>r.locked||groupLocked(r))})
    }
    const policy=spacingPolicy(readUISettings(this.getSetting('uiSettings',null)))
    const withinSection=!!rows[0].sectionId&&rows.every(r=>r.sectionId===rows[0].sectionId)
    const withinGroup=exact&&pathOf(rows[0]).some(g=>!selectedPath(rows[0]).some(x=>x.id===g.id)&&rows.every(r=>pathOf(r).some(x=>x.id===g.id)))
    const planned=tidyUnits(units,withinSection||withinGroup?policy.hierarchyGap:policy.preferredGap)
    const deltas=new Map(planned.map(p=>{const old=units.find(u=>u.id===p.id)!;return [p.id,{x:p.x-old.x,y:p.y-old.y}]}))
    return this.mutate(id,()=>{
      const update=this.db.prepare('UPDATE placements SET x=?,y=? WHERE id=?')
      for(const [key,members] of buckets){const d=deltas.get(key)!;if(d.x||d.y){this.assertWritable(members);for(const r of members)update.run(r.x+d.x,r.y+d.y,r.id)}}
      return rows.map(r=>this.placement(r.id))
    })
  }
  applyLayout(changes:LayoutChange[],heights?:Record<string,number>){
    if(!Array.isArray(changes)||!changes.length||changes.length>10000||new Set(changes.map(c=>c.id)).size!==changes.length)throw new Error('Invalid layout changes')
    const rows=this.selection(changes.map(c=>c.id));this.assertWritable(rows)
    for(const c of changes){
      const row=rows.find(r=>r.id===c.id)!
      if(!c.expected||row.x!==c.expected.x||row.y!==c.expected.y||row.width!==c.expected.width||row.revisionId!==c.expected.revisionId)throw new Error('Layout changed; retry the gesture')
      geometry(c.geometry)
    }
    const dx=changes[0].geometry.x-rows.find(r=>r.id===changes[0].id)!.x,dy=changes[0].geometry.y-rows.find(r=>r.id===changes[0].id)!.y
    if(rows.length>1&&(dx||dy)&&spacingPolicy(readUISettings(this.getSetting('uiSettings',null))).enabled&&changes.every(c=>{const row=rows.find(r=>r.id===c.id)!;return Math.abs(c.geometry.x-row.x-dx)<.001&&Math.abs(c.geometry.y-row.y-dy)<.001&&c.geometry.width===row.width})&&isRootTranslationSelection(spatialInput(this.readWorkspace(rows[0].workspaceId),heights),rows.map(p=>p.id))){
      return this.mutate(rows[0].workspaceId,()=>{this.translateRootUnits(rows[0].workspaceId,rows.map(p=>p.id),{x:dx,y:dy},heights);return rows.map(p=>this.placement(p.id))},undefined,undefined,heights)
    }
    return this.mutate(rows[0].workspaceId,()=>{
      for(const c of changes){const row=rows.find(r=>r.id===c.id)!;const g=c.geometry
        this.db.prepare("UPDATE placements SET x=?,y=?,width=?,widthMode=? WHERE id=?").run(g.x,g.y,g.width,g.width===row.width?row.widthMode??'manual':'manual',c.id)
      }
      if(changes.length===1){const c=changes[0],row=rows[0];if(c.geometry.width===row.width&&(c.geometry.x!==row.x||c.geometry.y!==row.y))this.recontextualizeText(row.id,heights)}
      const changed=rows.filter(row=>{const g=changes.find(c=>c.id===row.id)!.geometry;return g.x!==row.x||g.y!==row.y||g.width!==row.width})
      this.commitRootPlacementGeometry(changed.map(row=>this.row(row.id)),changed,heights)
      return rows.map(r=>this.placement(r.id))
    },undefined,undefined,heights)
  }
  removedConnections(id:string):Connection[]{this.workspace(id);return this.db.prepare('SELECT * FROM removed_connections WHERE workspaceId=? AND id NOT IN (SELECT id FROM connections)').all(id) as Connection[]}
  private connection(id:string):Connection{
    const c=this.db.prepare('SELECT * FROM connections WHERE id=?').get(id) as Connection|undefined
    if(!c)throw new Error('Connection not found');this.workspace(c.workspaceId);return c
  }
  private insertConnection(c:Connection){
    const edge={...defaultConnectionStyle,fromKind:'placement' as const,toKind:'placement' as const,...c};this.db.prepare('INSERT INTO connections('+edgeColumns+') VALUES('+edgeBindings+')').run(edge);return edge
  }
  styleConnection(id:string,patch:Partial<ConnectionStyle>){
    const c=this.connection(id);if(Object.keys(patch).some(k=>!Object.keys(defaultConnectionStyle).includes(k)))throw new Error('Invalid connection patch');const next={...defaultConnectionStyle,...c,...patch}
    if(typeof next.label!=='string'||next.label.length>300||!['none','forward','both'].includes(next.direction)||!['curved','straight','orthogonal'].includes(next.route)||![next.fromAnchor,next.toAnchor].every(a=>['auto','top','right','bottom','left'].includes(a)))throw new Error('Invalid connection presentation')
    return this.mutate(c.workspaceId,()=>{this.db.prepare('UPDATE connections SET label=@label,direction=@direction,route=@route,fromAnchor=@fromAnchor,toAnchor=@toAnchor WHERE id=@id').run(next);return next})
  }
  // Q8/Q21/Q60: a group or section is one typed connection endpoint. Member
  // handles are not endpoints once the container exists.
  private connectionGraph(workspaceId:string,allowDeleted=false){return createConnectionGraph({placements:this.rows(workspaceId),sections:this.sectionRows(workspaceId)},allowDeleted)}
  private endpointExists(workspaceId:string,id:string,kind:ConnectionKind,allowDeleted=false):boolean{return this.connectionGraph(workspaceId,allowDeleted).has({id,kind})}
  private endpointWorkspace(id:string,kind:ConnectionKind):string{
    if(kind==='placement')return this.row(id,true).workspaceId
    if(kind==='section')return this.sectionRow(id).workspaceId
    const matches=this.listWorkspaces().filter(w=>this.endpointExists(w.id,id,kind))
    if(matches.length!==1)throw new Error('Connection endpoint not found or ambiguous')
    return matches[0].id
  }
  private writeConnectionEndpoints(c:Connection){
    this.db.prepare('UPDATE connections SET fromId=@fromId,fromKind=@fromKind,toId=@toId,toKind=@toKind,explanation=@explanation,label=@label,direction=@direction,route=@route,fromAnchor=@fromAnchor,toAnchor=@toAnchor WHERE id=@id').run({...defaultConnectionStyle,...c,fromKind:c.fromKind??'placement',toKind:c.toKind??'placement'})
  }
  private archiveConnection(c:Connection){
    this.db.prepare('INSERT OR REPLACE INTO removed_connections('+edgeColumns+') VALUES('+edgeBindings+')').run({...defaultConnectionStyle,fromKind:'placement',toKind:'placement',...c})
    this.db.prepare('DELETE FROM connections WHERE id=?').run(c.id)
  }
  private assertEndpointWritable(workspaceId:string,e:ConnectEndpoint){
    const graph=this.connectionGraph(workspaceId),o=graph.get(e)
    if(!o)throw new Error('Connection endpoint not found')
    if(e.kind==='section'&&this.ancestors(e.id).some(s=>s.locked))throw new Error('Unlock protected connection endpoint first')
    this.assertWritable(o.members.map(p=>this.row(p.id)))
  }
  private reconcileConnections(id:string,before:Snapshot,choices:ConnectionMergeDecision[]=[]){
    const after=this.snapshot(id)
    if(!graphTopologyChanged(before,after)){if(choices.length)throw new Error('Connection review changed; review again');return}
    const old=new Map(before.connections.map(c=>[c.id,c]))
    const unchanged=after.connections.filter(c=>{const b=old.get(c.id);return b&&edgeEndpoints(b).every((e,i)=>sameEndpoint(e,edgeEndpoints(c)[i]))})
    const changes=membershipRedirects(before,after,unchanged)
    const plan=planConnectionConsolidation(before.connections,after.connections,changes,choices)
    for(const c of [...plan.redirects,...plan.archives]){
      for(const e of edgeEndpoints(c))this.assertEndpointWritable(id,e)
    }
    for(const c of plan.redirects)this.writeConnectionEndpoints(c)
    for(const c of plan.archives)this.archiveConnection(c)
  }
  connect(fromId:string,toId:string,explanation='',fromKind:ConnectionKind='placement',toKind:ConnectionKind='placement'){
    if(typeof fromId!=='string'||typeof toId!=='string'||fromId===toId)throw new Error('Select two different elements')
    if(typeof explanation!=='string'||explanation.length>10000)throw new Error('Invalid explanation')
    if(!['placement','group','section'].includes(fromKind)||!['placement','group','section'].includes(toKind))throw new Error('Invalid connection endpoint')
    const workspaceId=this.endpointWorkspace(fromId,fromKind)
    if(this.endpointWorkspace(toId,toKind)!==workspaceId)throw new Error('Connect elements in the same workspace')
    const graph=this.connectionGraph(workspaceId),from={id:fromId,kind:fromKind},to={id:toId,kind:toKind}
    if(!graph.has(from)||!graph.has(to))throw new Error('Connection endpoint not found')
    if(graph.contains(from,to)||graph.contains(to,from))throw new Error('Cannot connect a container to its own descendant')
    return this.mutate(workspaceId,()=>this.insertConnection({id:randomUUID(),workspaceId,fromId,toId,explanation,originId:null,fromKind,toKind}))
  }
  private groupConnections(workspaceId:string,groupId:string){
    return (this.db.prepare('SELECT * FROM connections WHERE workspaceId=? AND ((fromKind=? AND fromId=?) OR (toKind=? AND toId=?))').all(workspaceId,'group',groupId,'group',groupId) as Connection[])
  }
  // Q43: removing a group asks which former member inherits a collective edge.
  // It never duplicates the edge onto several members by itself.
  ungroup(ids:string[],inheritorId?:string,inheritance?:Record<string,ConnectEndpoint>,connectionChoices:ConnectionMergeDecision[]=[]){
    const chosen=this.selection(ids),rows=chosen.length===1?this.collective(ids):chosen,workspaceId=rows[0].workspaceId,selectedPath=this.selectedPaths(rows)
    this.assertWritable(rows)
    const groups=[...new Set(rows.map(p=>selectedPath(p)[0]?.id).filter((id):id is string=>!!id))]
    if(groups.length!==1)throw new Error('Select exactly one group to ungroup')
    const group=groups[0],owner:ConnectEndpoint={kind:'group',id:group}
    const members=rows.filter(p=>pathOf(p).some(g=>g.id===group))
    const all=this.snapshot(workspaceId).connections,edges=all.filter(c=>incident(c,owner))
    const candidates=this.connectionGraph(workspaceId).directChildren(owner)
    const choices=inheritance??(inheritorId?Object.fromEntries(edges.map(c=>[c.id,{kind:'placement' as const,id:inheritorId}])):{})
    if(Object.keys(choices).some(key=>!edges.some(c=>c.id===key))||inheritorId&&!edges.length)throw new Error('Unknown connection inheritance choice')
    const redirects=edges.map(edge=>{
      const choice=choices[edge.id]
      if(!choice)throw new Error('Choose which former member inherits the connection')
      if(!candidates.some(e=>sameEndpoint(e,choice)))throw new Error('The inheritor must be a direct child of this group')
      const [a,b]=edgeEndpoints(edge)
      return withEndpoints(edge,sameEndpoint(a,owner)?choice:a,sameEndpoint(b,owner)?choice:b)
    })
    const plan=planConnectionConsolidation(all,all,redirects,connectionChoices)
    return this.mutate(workspaceId,()=>{
      for(const c of [...edges,...plan.redirects,...plan.archives])for(const e of edgeEndpoints(c))this.assertEndpointWritable(workspaceId,e)
      for(const c of plan.redirects)this.writeConnectionEndpoints(c)
      for(const c of plan.archives)this.archiveConnection(c)
      this.applyGroupChange(members,p=>pathOf(p).filter(g=>g.id!==group))
      return members.map(p=>this.placement(p.id))
    })
  }
  removeConnection(id:string){
    const c=this.connection(id);return this.mutate(c.workspaceId,()=>{this.archiveConnection(c);return true})
  }
  trash(ids:string[]){const rows=this.selection(ids);this.assertWritable([...rows,...this.groupProtection(rows)]);return this.mutate(rows[0].workspaceId,()=>{for(const r of rows)this.db.prepare('UPDATE placements SET deleted=1,deletedAt=? WHERE id=?').run(Date.now(),r.id);return true})}
  bin(id:string,historical=false){this.workspace(id,historical);return this.rows(id).filter(r=>r.deleted).map(r=>this.unpack(r))}
  restoreBin(ids:string[]){const rows=this.selection(ids,true);this.assertWritable(rows);return this.mutate(rows[0].workspaceId,()=>{for(const r of rows)this.db.prepare('UPDATE placements SET deleted=0,deletedAt=NULL WHERE id=?').run(r.id);return true})}
  trashEntries(){
    const workspaces=this.listTrashedWorkspaces(),all=[...this.listWorkspaces(),...workspaces]
    return {workspaces,elements:all.flatMap(workspace=>this.rows(workspace.id).filter(p=>p.deleted).map(p=>({workspace,placement:this.unpack(p)}))),policy:this.retentionPolicy()}
  }
  private trashProtected(rows:Row[],sections:SectionRow[]){
    const byId=new Map(sections.map(s=>[s.id,s])),groups=new Set(rows.map(r=>r.groupId).filter(Boolean))
    const related=rows.length?this.rows(rows[0].workspaceId).filter(p=>p.groupId&&groups.has(p.groupId)):[]
    for(const p of [...rows,...related]){
      if(p.locked||groupLocked(p))return true
      const seen=new Set<string>();let id=p.sectionId
      while(id){if(seen.has(id))return true;seen.add(id);const s=byId.get(id);if(!s||s.locked)return true;id=s.parentId}
    }return false
  }
  trashPlan(input:TrashScope){
    if(!input||!Array.isArray(input.elements)||!Array.isArray(input.workspaces)||[...input.elements,...input.workspaces].some(id=>typeof id!=='string'))throw new Error('Invalid Trash scope')
    const scope={elements:[...new Set(input.elements)].sort(),workspaces:[...new Set(input.workspaces)].sort()},workspaceIds=new Set(scope.workspaces)
    const workspaces=scope.workspaces.map(id=>{
      const w=this.workspace(id,true);if(w.trashedAt==null||w.purgedAt!=null)throw new Error('Workspace no longer in Trash')
      const snapshot=this.snapshot(id);if(snapshot.sections?.some(s=>s.locked)||this.trashProtected(snapshot.placements,snapshot.sections??[]))throw new Error('Protected material blocks permanent deletion')
      return {w,snapshot}
    })
    const elements=scope.elements.map(id=>{
      const row=this.db.prepare('SELECT * FROM placements WHERE id=?').get(id) as Row|undefined
      if(!row?.deleted||this.workspace(row.workspaceId,true).purgedAt!=null)throw new Error('Element no longer in Trash')
      if(this.trashProtected([row],this.sectionRows(row.workspaceId)))throw new Error('Protected material blocks permanent deletion')
      return row
    }).filter(r=>!workspaceIds.has(r.workspaceId))
    scope.elements=elements.map(r=>r.id)
    const token=createHash('sha256').update(JSON.stringify({scope,workspaces,elements})).digest('hex')
    return {scope,elements:elements.length,workspaces:workspaces.length,containedElements:workspaces.reduce((n,w)=>n+w.snapshot.placements.length,0),token}
  }
  purgeTrash(scope:TrashScope,token:string){
    const affected=new Map<string,Set<string>>(),whole=new Set<string>()
    const result=this.db.transaction(()=>{
      const plan=this.trashPlan(scope);if(plan.token!==token)throw new Error('Trash changed; review again')
      const deletePlacement=(id:string)=>{
        const row=this.db.prepare('SELECT workspaceId FROM placements WHERE id=?').get(id) as {workspaceId:string}
        if(!affected.has(row.workspaceId))affected.set(row.workspaceId,new Set())
        affected.get(row.workspaceId)!.add(id)
        this.db.prepare("DELETE FROM connections WHERE (fromKind='placement' AND fromId=?) OR (toKind='placement' AND toId=?)").run(id,id)
        this.db.prepare('DELETE FROM placements WHERE id=?').run(id)
      }
      for(const id of plan.scope.elements)deletePlacement(id)
      for(const id of plan.scope.workspaces){
        for(const p of this.rows(id))deletePlacement(p.id)
        this.db.prepare('DELETE FROM sections WHERE workspaceId=?').run(id)
        this.db.prepare("UPDATE proposals SET status='withdrawn',resolvedAt=? WHERE status='pending' AND (fromWorkspaceId=? OR toWorkspaceId=?)").run(Date.now(),id,id)
        this.db.prepare('UPDATE workspaces SET purgedAt=?,lifecycle=lifecycle+1 WHERE id=?').run(Date.now(),id)
        whole.add(id)
      }
      return {elements:plan.elements,workspaces:plan.workspaces}
    })()
    for(const id of whole)this.history.clear(id)
    for(const [id,ids] of affected)if(!whole.has(id))this.history.forgetMatching(id,s=>s.placements.some(p=>ids.has(p.id))||s.connections.some(c=>ids.has(c.fromId)||ids.has(c.toId)))
    return result
  }
  clearBin(id:string){
    this.workspace(id)
    const plan=this.trashPlan({elements:this.rows(id).filter(p=>p.deleted).map(p=>p.id),workspaces:[]})
    this.purgeTrash(plan.scope,plan.token);return true
  }
  retentionPolicy():RetentionPolicy{return this.getSetting('trashRetention',{elements:null,workspaces:null})}
  private expiryScope(policy:RetentionPolicy,now:number):TrashScope{
    const entries=this.trashEntries()
    const due=(time:number|null|undefined,days:number|null)=>time!=null&&days!=null&&time<=now-days*86400000
    const workspaces=entries.workspaces.filter(w=>due(w.trashedAt,policy.workspaces)&&!this.sectionRows(w.id).some(s=>s.locked)&&!this.trashProtected(this.rows(w.id),this.sectionRows(w.id))).map(w=>w.id)
    const elements=entries.elements.filter(e=>due(e.placement.deletedAt,policy.elements)&&!workspaces.includes(e.workspace.id)&&!this.trashProtected([this.toRow(e.placement)],this.sectionRows(e.workspace.id))).map(e=>e.placement.id)
    return {workspaces,elements}
  }
  retentionPreview(policy:RetentionPolicy,now=Date.now()){
    if(!policy||Object.keys(policy).sort().join(',')!=='elements,workspaces'||![policy.elements,policy.workspaces].every(v=>v===null||Number.isSafeInteger(v)&&v!>=1&&v!<=36500)||!Number.isFinite(now))throw new Error('Invalid retention policy')
    const plan=this.trashPlan(this.expiryScope(policy,now))
    const token=createHash('sha256').update(JSON.stringify({policy,previous:this.retentionPolicy(),plan})).digest('hex')
    return {policy,plan,token}
  }
  setRetention(policy:RetentionPolicy,token:string,now=Date.now()){
    return this.db.transaction(()=>{const preview=this.retentionPreview(policy,now);if(preview.token!==token)throw new Error('Retention preview changed; review again');this.setSetting('trashRetention',policy);return policy})()
  }
  expireTrash(now=Date.now()){
    const scope=this.expiryScope(this.retentionPolicy(),now)
    const plan=this.trashPlan(scope)
    return this.purgeTrash(plan.scope,plan.token)
  }
  commitWorkspace(id:string,label:string):Commit{
    const w=this.readWorkspace(id),commit={id:randomUUID(),workspaceId:id,label:validName(label),createdAt:Date.now()}
    this.db.prepare('INSERT INTO commits VALUES(?,?,?,?,?)').run(commit.id,id,commit.label,commit.createdAt,JSON.stringify(w));return commit
  }
  listCommits(id:string,historical=false):Commit[]{this.workspace(id,historical);return this.db.prepare('SELECT id,workspaceId,label,createdAt FROM commits WHERE workspaceId=? ORDER BY createdAt DESC,rowid DESC').all(id) as Commit[]}
  readCommit(id:string):WorkspaceView{
    const r=this.db.prepare('SELECT snapshot FROM commits WHERE id=?').get(id) as {snapshot:string}|undefined
    if(!r)throw new Error('Commit not found');const saved=JSON.parse(r.snapshot) as WorkspaceView;return {...saved,sections:saved.sections??[],placements:saved.placements.map(p=>({...p,sectionId:p.sectionId??null,widthMode:p.widthMode??'manual',textSize:p.textSize??null,deletedAt:p.deletedAt??null})),connections:saved.connections.map(c=>({...defaultConnectionStyle,...c}))}
  }
  pullFromCommit(commitId:string,placementId:string,destination:string,g:Geometry,wholeGroup=false){
    const saved=this.readCommit(commitId);this.workspace(saved.id);const source=saved.placements.find(p=>p.id===placementId)
    if(!source)throw new Error('Historical element not found')
    return this.mutate(destination,()=>this.transferSnapshot(saved,source,destination,g,wholeGroup))
  }
  forkWorkspace(id:string,name:string,commitId?:string){
    this.workspace(id);const source=commitId?this.readCommit(commitId):this.readWorkspace(id)
    if(source.id!==id)throw new Error('Commit belongs to another workspace')
    return this.db.transaction(()=>{
      const fork=this.createWorkspace(source.kind,name,id),ids=new Map<string,string>(),groups=new Map<string,string>(),sections=new Map((source.sections??[]).map(s=>[s.id,randomUUID()]))
      for(const s of source.sections??[])this.insertSection({...s,id:sections.get(s.id)!,workspaceId:fork.id,parentId:s.parentId?sections.get(s.parentId)!:null,locked:Number(s.locked),collapsed:Number(s.collapsed)})
      for(const p of source.placements){
        const copy=this.placeSnapshot(p,fork.id,p),row=this.row(copy.id);ids.set(p.id,copy.id)
        const {groupId,groupPath}=remap(p,groups,randomUUID)
        this.db.prepare('UPDATE placements SET locked=?,groupId=?,groupPath=?,sectionId=? WHERE id=?').run(Number(p.locked),groupId,groupPath,p.sectionId?sections.get(p.sectionId)??null:null,row.id)
      }
      for(const c of source.connections){const mapped=remapConnection(c,{placement:ids,group:groups,section:sections},true)!;this.insertConnection({...mapped,id:randomUUID(),workspaceId:fork.id,originId:c.id})}
      this.commitWorkspace(fork.id,'Fork starting point');return fork
    })()
  }
  exportPortable(scope:PortableScope):PortableDocument{
    if(!scope||!Array.isArray(scope.workspaceIds)||!scope.workspaceIds.length||!['preserve','include','omit'].includes(scope.outside))throw new Error('Invalid export scope')
    const views=new Map<string,WorkspaceView>(),selected=new Set(scope.placementIds??[]),sectionIds=new Set(scope.sectionIds??[]),partial=scope.placementIds!==undefined||scope.sectionIds!==undefined
    const refs:PortableDocument['outsideRefs']=[],revisions=new Map<string,PortableDocument['revisions'][number]>(),assets=new Map<string,PortableDocument['assets'][number]>()
    const visit=(id:string,all:boolean)=>{
      if(views.has(id))return
      const w=this.readWorkspace(id),sections=w.sections??[],wanted=new Set(sections.filter(s=>sectionIds.has(s.id)).map(s=>s.id))
      let changed=true;while(changed){changed=false;for(const s of sections)if(s.parentId&&wanted.has(s.parentId)&&!wanted.has(s.id)){wanted.add(s.id);changed=true}}
      const ids=new Set(w.placements.filter(p=>all||selected.has(p.id)||p.sectionId&&wanted.has(p.sectionId)).map(p=>p.id))
      const endpointMembers=(key:string,kind:ConnectionKind|undefined)=>kind==='group'?w.placements.filter(p=>pathOf(p).some(g=>g.id===key)).map(p=>p.id):kind==='section'?w.placements.filter(p=>p.sectionId===key||this.ancestors(p.sectionId).some(s=>s.id===key)).map(p=>p.id):[key]
      const included=(key:string,kind:ConnectionKind|undefined)=>all||(kind==='section'&&wanted.has(key))||endpointMembers(key,kind).some(p=>ids.has(p))
      if(scope.outside==='include'){let more=true;while(more){more=false;for(const c of w.connections){const a=included(c.fromId,c.fromKind),b=included(c.toId,c.toKind);if(a||b)for(const [key,kind] of [[c.fromId,c.fromKind],[c.toId,c.toKind]] as const){if(kind==='section'&&!wanted.has(key)){wanted.add(key);more=true}for(const p of endpointMembers(key,kind))if(!ids.has(p)){ids.add(p);more=true}}}}}
      const complete=(key:string,kind:ConnectionKind|undefined)=>{const members=endpointMembers(key,kind);return included(key,kind)&&members.every(p=>ids.has(p))}
      if(scope.outside==='preserve'&&w.connections.some(c=>edgeEndpoints(c).some(e=>e.kind!=='placement'&&included(e.id,e.kind)&&!complete(e.id,e.kind))))throw new Error('Select the complete connected container or include related material; partial collective connections cannot be exported')
      const ps=w.placements.filter(p=>ids.has(p.id));for(const p of ps)if(p.sectionId)wanted.add(p.sectionId)
      for(const id of [...wanted])for(const a of this.ancestors(id))wanted.add(a.id)
      views.set(id,{...w,placements:ps,sections:sections.filter(s=>all||wanted.has(s.id)),connections:w.connections.filter(c=>complete(c.fromId,c.fromKind)&&complete(c.toId,c.toKind))})
      if(scope.outside==='preserve')for(const c of w.connections)if(included(c.fromId,c.fromKind)!==included(c.toId,c.toKind))refs.push({from:c.fromId,to:c.toId,kind:'edge',label:c.label||c.explanation})
      const scan=(n:import('./types').JsonNode,from:string)=>{if(n.type==='workspaceReference'&&typeof n.attrs?.targetId==='string'){const to=n.attrs.targetId;if(scope.outside==='include'&&!views.has(to)&&this.listWorkspaces().some(w=>w.id===to))visit(to,true);if(scope.outside!=='omit')refs.push({from,to,kind:'workspace',label:String(n.attrs.fallback??'')})}n.content?.forEach(c=>scan(c,from))}
      for(const p of ps)for(const rid of new Set([p.revisionId,p.sharedRevisionId]))scan(this.revisionContent(rid),p.id)
    }
    for(const id of new Set(scope.workspaceIds))visit(id,!partial)
    if([...selected].some(id=>![...views.values()].some(w=>w.placements.some(p=>p.id===id)))||[...sectionIds].some(id=>![...views.values()].some(w=>w.sections?.some(s=>s.id===id))))throw new Error('Selected material is outside export scope')
    const rewrite=(doc:Document):Document=>{if(scope.outside!=='omit')return doc;const walk=(n:import('./types').JsonNode):import('./types').JsonNode=>n.type==='workspaceReference'&&!views.has(String(n.attrs?.targetId))?{type:'text',text:String(n.attrs?.fallback||'Reference')}:({...n,...(n.content?{content:n.content.map(walk)}:{})});return walk(doc) as Document}
    for(const w of views.values())for(const p of w.placements){for(const rid of new Set([p.revisionId,p.sharedRevisionId]))if(!revisions.has(rid))revisions.set(rid,{id:rid,itemId:p.itemId,content:rewrite(this.revisionContent(rid))});p.content=revisions.get(p.revisionId)!.content;if(p.mediaHash&&!assets.has(p.mediaHash)){const m=this.media(p.mediaHash);if(!m)throw new Error('Missing offline original');assets.set(p.mediaHash,{hash:p.mediaHash,mime:m.mime,bytes:m.bytes.toString('base64')})}}
    if(scope.outside==='preserve'){const included=new Set([...views.values()].flatMap(w=>[...(w.sections??[]).map(s=>s.id),...w.placements.flatMap(p=>[p.id,...pathOf(p).map(g=>g.id)])]));for(const row of this.db.prepare("SELECT value FROM metadata WHERE key LIKE 'portableOutsideRefs:%'").all() as {value:string}[])for(const ref of JSON.parse(row.value) as PortableDocument['outsideRefs'])if(included.has(ref.from)||included.has(ref.to))refs.push(ref)}
    const extensionsByWorkspace=Object.fromEntries([...views.keys()].map(id=>[id,this.getSetting<Record<string,unknown>>('portableExtensions:'+id,{})]))
    const values=Object.values(extensionsByWorkspace),extensions=values.every(v=>JSON.stringify(v)===JSON.stringify(values[0]))?values[0]:{workspaceExtensions:extensionsByWorkspace}
    return validatePortable({format:'ll3nn',version:1,scope:partial?'selection':scope.workspaceIds.length>1?'library':'workspace',workspaces:[...views.values()],revisions:[...revisions.values()],assets:[...assets.values()],outsideRefs:refs.filter(r=>r.kind==='edge'||!views.has(r.to)),extensions})
  }
  preferredPlacementGap(){const policy=spacingPolicy(readUISettings(this.getSetting('uiSettings',null)));return policy.enabled?policy.preferredGap:undefined}
  importPortable(destination:string|null,input:unknown,offset:{x:number;y:number},mode:LayoutMode){
    const pkg=validatePortable(input);if(!Number.isFinite(offset.x)||!Number.isFinite(offset.y))throw new Error('Invalid import position')
    if(destination&&pkg.workspaces.length!==1)throw new Error('Import multiple workspaces as new workspaces')
    const workspaceIds=new Map<string,string>(),placementIds=new Map<string,string>(),sectionIds=new Map<string,string>(),itemIds=new Map<string,string>(),revisionIds=new Map<string,string>(),groupIds=new Map<string,string>(),before=new Map<string,Snapshot>()
    const fresh=(map:Map<string,string>,id:string)=>{let value=map.get(id);if(!value){value=randomUUID();map.set(id,value)}return value}
    this.db.transaction(()=>{
      for(const w of pkg.workspaces){const id=destination??this.createWorkspace(w.kind,w.name).id;this.workspace(id);workspaceIds.set(w.id,id);before.set(id,this.snapshot(id));for(const p of w.placements)fresh(placementIds,p.id);for(const s of w.sections??[])fresh(sectionIds,s.id)}
      const rewrite=(n:import('./types').JsonNode):import('./types').JsonNode=>n.type==='workspaceReference'?{...n,attrs:{...n.attrs,targetId:workspaceIds.get(String(n.attrs?.targetId))??'unresolved:'+createHash('sha256').update(String(n.attrs?.targetId)).digest('hex')}}:{...n,...(n.content?{content:n.content.map(rewrite)}:{})}
      for(const a of pkg.assets)this.storeOriginal(Buffer.from(a.bytes,'base64'),a.mime)
      for(const r of pkg.revisions){if(!itemIds.has(r.itemId)){fresh(itemIds,r.itemId);this.db.prepare('INSERT INTO items VALUES(?)').run(itemIds.get(r.itemId))}revisionIds.set(r.id,this.revision(itemIds.get(r.itemId)!,rewrite(r.content) as Document))}
      for(const w of pkg.workspaces){
        const id=workspaceIds.get(w.id)!,estimate=estimatePortableHeight
        const plan=planPortableWorkspace(w,this.readWorkspace(id).placements,offset,mode,Array.isArray(pkg.extensions?.anchorIds)?pkg.extensions.anchorIds as string[]:undefined,this.preferredPlacementGap())
        if(plan.conflicts.length)throw new Error('Import overlaps existing material; reposition the preview')
        const positions=plan.positions
        for(const s of w.sections??[]){const members=w.placements.filter(p=>p.sectionId===s.id);let g={x:s.x+offset.x,y:s.y+offset.y,width:s.width,height:s.height};if(mode!=='freeform'&&members.length){const x=Math.min(...members.map(p=>positions[p.id].x))-24,y=Math.min(...members.map(p=>positions[p.id].y))-44;g={x,y,width:Math.max(80,...members.map(p=>positions[p.id].x+p.width-x+24)),height:Math.max(60,...members.map(p=>positions[p.id].y+estimate(p)-y+24))}}this.insertSection(this.validateSection({...s,...g,id:sectionIds.get(s.id)!,workspaceId:id,parentId:s.parentId?sectionIds.get(s.parentId)!:null,locked:Number(s.locked),collapsed:Number(s.collapsed)}))}
        for(const p of w.placements)this.insertRow({...this.toRow(p),...positions[p.id],id:placementIds.get(p.id)!,workspaceId:id,itemId:itemIds.get(p.itemId)!,revisionId:revisionIds.get(p.revisionId)!,sharedRevisionId:revisionIds.get(p.sharedRevisionId)!,originId:p.originId?placementIds.get(p.originId)??null:null,originWorkspaceId:p.originWorkspaceId?workspaceIds.get(p.originWorkspaceId)??null:null,sectionId:p.sectionId?sectionIds.get(p.sectionId)!:null,...remap(p,groupIds,randomUUID),deletedAt:null})
        for(const c of w.connections){const mapped=remapConnection(c,{placement:placementIds,group:groupIds,section:sectionIds},true)!;this.insertConnection({...mapped,id:randomUUID(),workspaceId:id,originId:null})}
      }
      if(pkg.extensions){const {anchorIds:_,workspaceExtensions,...extensions}=pkg.extensions
        for(const [source,destination] of workspaceIds){const scoped=workspaceExtensions&&typeof workspaceExtensions==='object'?(workspaceExtensions as Record<string,unknown>)[source]:undefined
          const next={...extensions,...(scoped&&typeof scoped==='object'?scoped:{})}
          if(Object.keys(next).length)this.setSetting('portableExtensions:'+destination,{...this.getSetting('portableExtensions:'+destination,{}),...next})
        }
      }
      const remapReference=(key:string)=>placementIds.get(key)??groupIds.get(key)??sectionIds.get(key)??workspaceIds.get(key)??(key.startsWith('unresolved:')?key:'unresolved:'+createHash('sha256').update(key).digest('hex'))
      if(pkg.outsideRefs.length)this.setSetting('portableOutsideRefs:'+randomUUID(),pkg.outsideRefs.map(r=>({...r,from:remapReference(r.from),to:remapReference(r.to)})))
    })()
    for(const [id,s] of before)this.record(id,s,this.snapshot(id))
    return {workspaceIds:[...workspaceIds.values()],placementIds:[...placementIds.values()]}
  }
  private searchCorpus:{serial:number;workspaces:Workspace[];placements:Placement[];docs:Map<string,Document>}|null=null
  search(query:string){
    const serial=this.getSetting('changeSerial',0)
    if(this.searchCorpus?.serial!==serial){const workspaces=this.listWorkspaces();this.searchCorpus={serial,workspaces,placements:workspaces.flatMap(w=>this.readWorkspace(w.id).placements),docs:new Map()}}
    const c=this.searchCorpus;return searchMaterial(query,c.workspaces,c.placements,id=>{let doc=c.docs.get(id);if(!doc){doc=this.revisionContent(id);c.docs.set(id,doc)}return doc})
  }
  private maybeRow(id:string,allowDeleted=false):Row|undefined{
    const p=this.db.prepare('SELECT * FROM placements WHERE id=?').get(id) as Row|undefined
    return p&&(allowDeleted||!p.deleted)?p:undefined
  }
  private toRow(p:Placement):Row{
    const {content:_,crop,locked,converted,deleted,...rest}=p
    return {...rest,crop:crop?JSON.stringify(crop):null,locked:Number(locked),converted:Number(converted),deleted:Number(deleted)}
  }
  private placeSnapshot(source:Placement,destination:string,g:Geometry,groups?:Map<string,string>):Placement{
    geometry(g)
    const row:Row={...this.toRow(source),id:randomUUID(),workspaceId:destination,originId:source.id,originWorkspaceId:source.workspaceId,x:g.x,y:g.y,width:g.width,sharedRevisionId:source.revisionId,locked:0,groupId:null,groupPath:null,deleted:0,sectionId:null,deletedAt:null}
    if(groups&&source.groupId)Object.assign(row,remap(source,groups,randomUUID),{locked:Number(source.locked)})
    this.insertRow(row);return this.unpack(row)
  }
  pull(sourceId:string,destination:string,g:Geometry,expectedRevisionId:string,wholeGroup=false):Placement{
    geometry(g)
    return this.mutate(destination,()=>{
      const source=this.placement(sourceId)
      if(source.workspaceId===destination)throw new Error('Choose another workspace')
      if(source.revisionId!==expectedRevisionId)throw new Error('Source changed; refresh the preview')
      return this.transferSnapshot(this.readWorkspace(source.workspaceId),source,destination,g,wholeGroup)
    })
  }
  private transferSnapshot(view:WorkspaceView,source:Placement,destination:string,g:Geometry,wholeGroup:boolean):Placement{
      if(!wholeGroup||!source.groupId){
        const copy=this.placeSnapshot(source,destination,g)
        this.commitRootPlacementGeometry([this.row(copy.id)])
        return this.placement(copy.id)
      }
      const copies=new Map<string,Placement>(),groups=new Map<string,string>()
      for(const p of view.placements)if(p.groupId===source.groupId){
        copies.set(p.id,this.placeSnapshot(p,destination,{x:g.x+p.x-source.x,y:g.y+p.y-source.y,width:p.width},groups))
      }
      const ids=new Map([...copies].map(([id,p])=>[id,p.id]))
      for(const c of view.connections){const mapped=remapConnection(c,{placement:ids,group:groups});if(mapped)this.insertConnection({...mapped,id:randomUUID(),workspaceId:destination,originId:c.id})}
      if(spacingPolicy(readUISettings(this.getSetting('uiSettings',null))).enabled)this.translateRootUnits(destination,[...copies.values()].map(p=>p.id),{x:0,y:0},undefined,true)
      return this.placement(copies.get(source.id)!.id)
  }
  private targetFor(source:Pick<Placement,'id'|'originId'|'itemId'>,destination:string,explicitId?:string):Row|undefined{
    if(explicitId){const row=this.row(explicitId);if(row.workspaceId!==destination)throw new Error('Target belongs to another workspace');return row}
    const live=this.rows(destination).filter(p=>!p.deleted)
    const direct=live.filter(p=>p.id===source.originId||p.originId===source.id)
    if(direct.length===1)return direct[0]
    const matches=live.filter(p=>p.itemId===source.itemId||source.originId&&p.originId===source.originId)
    if(matches.length>1||direct.length>1)throw new Error('Multiple matching placements; choose an explicit destination placement')
    return matches[0]
  }
  private buildPlacementChange(source:Placement,destination:string,operation:'upsert'|'remove',targetId?:string):PlacementChange{
    const target=this.targetFor(source,destination,targetId)
    if(operation==='remove'&&!target)throw new Error('No matching destination placement to remove')
    return {id:randomUUID(),operation,source,targetId:target?.id??null,targetRevisionId:target?.revisionId??null,originalRevisionId:target?.sharedRevisionId??source.sharedRevisionId}
  }
  private createProposal(from:string,to:string,changes:Change[],dependencies:Proposal['dependencies']=[]):Proposal{
    if(from===to||!changes.length)throw new Error('Choose another workspace and at least one change')
    this.workspace(from);this.workspace(to)
    const p:Proposal={id:randomUUID(),fromWorkspaceId:from,toWorkspaceId:to,status:'pending',version:1,changes,dependencies,createdAt:Date.now(),resolvedAt:null}
    this.db.prepare('INSERT INTO proposals VALUES(@id,@fromWorkspaceId,@toWorkspaceId,@status,@version,@changes,@dependencies,@createdAt,@resolvedAt)').run({...p,changes:JSON.stringify(changes),dependencies:JSON.stringify(dependencies)})
    return p
  }
  private unpackProposal(row:Omit<Proposal,'changes'|'dependencies'>&{changes:string;dependencies:string}):Proposal{
    const p={...row,changes:JSON.parse(row.changes),dependencies:JSON.parse(row.dependencies)} as Proposal;return {...p,paused:this.paused(p),...(p.status==='rejected'?{rejectedCount:this.getSetting('rejectedPush:'+p.id,0)}:{})}
  }
  proposal(id:string):Proposal{
    const row=this.db.prepare('SELECT * FROM proposals WHERE id=?').get(id) as Parameters<Library['unpackProposal']>[0]|undefined
    if(!row)throw new Error('Review request not found')
    return this.unpackProposal(row)
  }
  listProposals(workspaceId:string,direction:'incoming'|'outgoing'|'all'='all',historical=false):Proposal[]{
    this.workspace(workspaceId,historical)
    const where=direction==='incoming'?'toWorkspaceId=?':direction==='outgoing'?'fromWorkspaceId=?':'(toWorkspaceId=? OR fromWorkspaceId=?)'
    return (this.db.prepare('SELECT * FROM proposals WHERE '+where+' ORDER BY createdAt DESC,rowid DESC').all(...(direction==='all'?[workspaceId,workspaceId]:[workspaceId])) as Parameters<Library['unpackProposal']>[0][]).map(p=>this.unpackProposal(p))
  }
  private findConnection(source:Connection,to:string):Connection|undefined{
    return (this.db.prepare('SELECT * FROM connections WHERE workspaceId=? AND (originId=? OR id=? OR (originId IS NOT NULL AND originId=?))').all(to,source.id,source.originId,source.originId) as Connection[])[0]
  }
  private buildChanges(sourceIds:string[],to:string,options:PushOptions):{from:string;changes:Change[]}{
    const sources=[...new Set(sourceIds)].map(id=>this.placement(id))
    const removes=[...new Set(options.removeIds??[])].map(id=>this.placement(id,true))
    const links=new Set(options.connectionIds??[])
    if(sources.some(p=>p.groupId)){
      const view=this.readWorkspace(sources[0].workspaceId),selectedPath=this.selectedPaths(sources)
      for(const p of sources)Object.assign(p,membership(selectedPath(p)))
      const selected=createConnectionGraph({placements:sources.map(p=>({...p,sectionId:null}))})
      for(const edge of view.connections){
        const [from,to]=edgeEndpoints(edge),a=selected.get(from),b=selected.get(to)
        if(a&&b&&a.members.length&&b.members.length){
          const common=a.members.flatMap(p=>pathOf(p).map(g=>g.id)).find(g=>a.members.every(p=>pathOf(p).some(x=>x.id===g))&&b.members.every(p=>pathOf(p).some(x=>x.id===g)))
          if(common)links.add(edge.id)
        }
      }
    }
    const connects=[...links].map(id=>this.connection(id))
    // A removed local connection can be identified by its prior committed or proposed record.
    const disconnects=[...new Set(options.disconnectIds??[])].map(id=>{
      try{return this.connection(id)}catch{
        const removed=this.db.prepare('SELECT * FROM removed_connections WHERE id=?').get(id) as Connection|undefined;if(removed)return removed
        for(const r of this.db.prepare('SELECT changes FROM proposals ORDER BY createdAt DESC').all() as {changes:string}[]){
          const c=(JSON.parse(r.changes) as Change[]).find(x=>!isPlacementChange(x)&&x.source.id===id)
          if(c&&!isPlacementChange(c))return c.source
        }
        for(const r of this.db.prepare('SELECT snapshot FROM commits ORDER BY createdAt DESC').all() as {snapshot:string}[]){
          const c=(JSON.parse(r.snapshot) as WorkspaceView).connections.find(x=>x.id===id);if(c)return c
        }
        throw new Error('Connection not found in live or saved history')
      }
    })
    const all=[...sources,...removes,...connects,...disconnects],from=all[0]?.workspaceId
    if(!from||all.some(p=>p.workspaceId!==from))throw new Error('Select changes from one workspace')
    const changes:Change[]=[...sources.map(p=>this.buildPlacementChange(p,to,'upsert',options.targets?.[to+':'+p.id])),...removes.map(p=>this.buildPlacementChange(p,to,'remove',options.targets?.[to+':'+p.id]))]
    for(const [operation,list] of [['connect',connects],['disconnect',disconnects]] as const)for(const source of list){
      const target=this.findConnection(source,to)
      if(operation==='disconnect'&&!target)throw new Error('No corresponding connection in destination')
      const graph=this.connectionGraph(from)
      const owners=edgeEndpoints(source).map(e=>graph.get(e))
      if(operation==='connect'&&owners.some(o=>!o))throw new Error('Connection source owner is missing')
      changes.push({id:randomUUID(),operation,source,targetId:target?.id??null,sourceEndpoints:[source.fromId,source.toId],...(owners.every(Boolean)?{sourceOwners:owners as [OwnerSnapshot,OwnerSnapshot]}:{})})
    }
    return {from,changes}
  }
  push(sourceIds:string[],destinations:string[],options:PushOptions={}):Proposal[]{
    if(!Array.isArray(sourceIds)||!Array.isArray(destinations)||!destinations.length)throw new Error('Choose material and a destination')
    return this.db.transaction(()=>[...new Set(destinations)].map(to=>{
      const {from,changes}=this.buildChanges(sourceIds,to,options)
      const dependencies=(options.dependencies?.[to]??[]).map(id=>{const p=this.proposal(id);if(p.toWorkspaceId!==to)throw new Error('Prerequisite belongs to another destination');return {id,version:p.version}})
      return this.createProposal(from,to,changes,dependencies)
    }))()
  }
  updatePush(ids:string[],versions?:Record<string,number>):Proposal[]{
    return this.db.transaction(()=>[...new Set(ids)].flatMap(id=>{
      const p=this.proposal(id)
      if(versions&&(versions[id]!==p.version||p.status!=='pending'))throw new Error('Request changed; review again')
      if(p.status!=='pending')return [];this.assertProposalActive(p)
      const changes=p.changes.map(c=>{
        if(isPlacementChange(c)){
          const current=this.placement(c.source.id,c.operation==='remove')
          Object.assign(current,membership(pathOf(c.source)))
          return {...this.buildPlacementChange(current,p.toWorkspaceId,c.operation,c.targetId??undefined),id:c.id}
        }
        const source=c.operation==='connect'?this.connection(c.source.id):c.source
        const graph=this.connectionGraph(p.fromWorkspaceId),owners=edgeEndpoints(source).map(e=>graph.get(e))
        if(c.operation==='connect'&&owners.some(o=>!o))throw new Error('Connection source owner is missing')
        return {...c,source,sourceEndpoints:[source.fromId,source.toId] as [string,string],sourceOwners:owners.every(Boolean)?owners as [OwnerSnapshot,OwnerSnapshot]:undefined,targetId:this.findConnection(source,p.toWorkspaceId)?.id??null}
      })
      this.db.prepare("UPDATE proposals SET changes=?,version=version+1 WHERE id=? AND status='pending'").run(JSON.stringify(changes),id)
      return [this.proposal(id)]
    }))()
  }
  withdraw(id:string,version?:number){const p=this.proposal(id);if(version!==undefined&&version!==p.version)throw new Error("Request changed; review again");this.assertProposalActive(p);if(p.status!=='pending')throw new Error('Only pending requests may be withdrawn');this.db.prepare("UPDATE proposals SET status='withdrawn',resolvedAt=? WHERE id=?").run(Date.now(),id);return this.proposal(id)}
  breakSharing(ids:string[]){const rows=this.selection(ids);this.assertWritable(rows);return this.mutate(rows[0].workspaceId,()=>rows.map(r=>this.detach(r)))}
  review(id:string):ProposalReview{
    const p=this.proposal(id)
    const blocked:string[]=[]
    if(p.paused)blocked.push("Review paused: "+[p.fromWorkspaceId,p.toWorkspaceId].map(id=>this.workspace(id,true)).filter(w=>w.trashedAt!=null).map(w=>w.kind+" "+w.name+" is in Trash").join("; "))
    let dependencyChanged=false
    const dependencies=p.dependencies.map(d=>{
      const actual=this.proposal(d.id)
      if(actual.paused)blocked.push('Prerequisite paused: workspace in Trash')
      if(actual.status!=='accepted')blocked.push('Prerequisite '+d.id.slice(0,8)+' is '+actual.status)
      if(actual.version!==d.version)dependencyChanged=true
      return {id:d.id,version:actual.version,status:actual.status}
    })
    const changes=p.changes.map(c=>{
      if(!isPlacementChange(c))return {id:c.id,operation:c.operation,sourceId:c.source.id,targetId:c.targetId,submitted:null,original:null,current:null,sourceChanged:false,targetChanged:false,conflict:false,label:c.source.explanation||'Connection'}
      const source=this.maybeRow(c.source.id,c.operation==='remove'),target=c.targetId?this.maybeRow(c.targetId):undefined
      const sourceChanged=!source||source.revisionId!==c.source.revisionId
      const targetChanged=c.targetId?(!target||target.revisionId!==c.targetRevisionId||target.revisionId!==target.sharedRevisionId):!!this.targetFor(c.source,p.toWorkspaceId)
      const conflict=sourceChanged||targetChanged
      return {id:c.id,operation:c.operation,sourceId:c.source.id,targetId:c.targetId,submitted:c.source.content,original:c.originalRevisionId?this.revisionContent(c.originalRevisionId):null,current:target?this.revisionContent(target.revisionId):null,sourceChanged,targetChanged,conflict,label:c.operation==='remove'?'Remove element':c.targetId?'Update element':'Add element'}
    })
    const typed=p.changes.some(c=>!isPlacementChange(c)&&edgeEndpoints(c.source).some(e=>e.kind!=='placement'))
    const graphState=typed?[p.fromWorkspaceId,p.toWorkspaceId].map(ws=>this.connectionGraph(ws).owners.map(ownerFingerprint).sort()):undefined
    const token=createHash('sha256').update(JSON.stringify({graphState,id:p.id,version:p.version,status:p.status,workspaceLifecycle:[this.workspace(p.fromWorkspaceId,true).lifecycle,this.workspace(p.toWorkspaceId,true).lifecycle],dependencies,changes,sourceStates:p.changes.map(c=>isPlacementChange(c)?this.maybeRow(c.source.id,true):this.db.prepare('SELECT * FROM connections WHERE id=?').get(c.source.id)),targetStates:p.changes.map(c=>c.targetId?(isPlacementChange(c)?this.maybeRow(c.targetId,true):this.db.prepare('SELECT * FROM connections WHERE id=?').get(c.targetId)):null)})).digest('hex')
    return {proposal:p,changes,token,blocked,dependencyChanged}
  }
  private detach(row:Row){
    this.assertWritable([row])
    const itemId=randomUUID();this.db.prepare('INSERT INTO items VALUES(?)').run(itemId)
    const revisionId=this.revision(itemId,this.revisionContent(row.revisionId))
    this.db.prepare('UPDATE placements SET itemId=?,revisionId=?,sharedRevisionId=? WHERE id=?').run(itemId,revisionId,revisionId,row.id)
    return this.placement(row.id)
  }
  accept(id:string,token:string,choices:Resolutions={},acknowledgeDependencies=false):Proposal{
    const initial=this.proposal(id)
    if(initial.status==='accepted')return initial
    this.assertProposalActive(initial)
    const adopted=new Map<string,{itemId:string;sharedRevisionId:string}>()
    return this.mutate(initial.toWorkspaceId,()=>{
      const groups=new Map<string,string>()
      const r=this.review(id),p=r.proposal
      if(p.status!=='pending')throw new Error('Review already resolved')
      if(r.token!==token)throw new Error('Review changed; compare again')
      if(r.blocked.length)throw new Error(r.blocked.join('; '))
      if(r.dependencyChanged&&!acknowledgeDependencies)throw new Error('Review revised prerequisites before accepting')
      const additions=p.changes.filter(isPlacementChange).filter(c=>!c.targetId&&c.operation==='upsert'&&choices[c.id]?.mode!=='current')
      const positions=requestLanding(this,p.toWorkspaceId,additions.map(c=>c.source))
      const landing=new Map(additions.map((c,i)=>[c.id,positions[i]]))
      const acceptedIds:string[]=[],acceptedOwners=new Map<string,string>()
      for(const c of p.changes){
        if(!isPlacementChange(c))continue
        const comparison=r.changes.find(x=>x.id===c.id)!
        const choice=choices[c.id]
        if(comparison.conflict&&!choice)throw new Error('Review requires comparison before accepting')
        if(choice&&!['submitted','current','combined'].includes(choice.mode))throw new Error('Invalid review choice')
        const target=c.targetId?this.maybeRow(c.targetId):undefined
        if(target)this.assertWritable([target])
        if(choice?.mode==='current'){
          if(target&&target.itemId===c.source.itemId)this.detach(target)
          if(target)acceptedOwners.set(c.source.id,target.id)
          continue
        }
        if(c.operation==='remove'){
          if(target)this.db.prepare('UPDATE placements SET deleted=1,deletedAt=? WHERE id=?').run(Date.now(),target.id)
          continue
        }
        let revisionId=c.source.revisionId
        let itemId=c.source.itemId
        if(choice?.mode==='combined')revisionId=this.revision(itemId,choice.content)
        let placed:Placement
        if(target){
          this.db.prepare('UPDATE placements SET itemId=?,revisionId=?,sharedRevisionId=?,kind=?,mediaHash=?,url=? WHERE id=?').run(itemId,revisionId,revisionId,c.source.kind,c.source.mediaHash,c.source.url,target.id)
          placed=this.placement(target.id)
          adopted.set(target.id,{itemId,sharedRevisionId:revisionId})
        }else{
          if(c.targetId)throw new Error('Destination placement was removed; choose current or submit a new addition')
          if(this.targetFor(c.source,p.toWorkspaceId))throw new Error('A matching placement now exists; submit a new review')
          placed=this.placeSnapshot({...c.source,revisionId,content:this.revisionContent(revisionId)},p.toWorkspaceId,landing.get(c.id)!,groups)
          acceptedIds.push(placed.id)
        }
        acceptedOwners.set(c.source.id,placed.id)
        const sender=this.maybeRow(c.source.id)
        if(choice?.mode==='combined'){
          const returnChange=this.buildPlacementChange(placed,p.fromWorkspaceId,'upsert',sender?.id)
          this.createProposal(p.toWorkspaceId,p.fromWorkspaceId,[returnChange])
        }else if(sender&&sender.itemId===c.source.itemId&&(sender.sharedRevisionId===c.source.sharedRevisionId||sender.revisionId===revisionId)){
          this.db.prepare('UPDATE placements SET sharedRevisionId=? WHERE id=?').run(revisionId,sender.id)
        }
      }
      for(const c of p.changes){
        if(isPlacementChange(c))continue
        if(c.operation==='disconnect'){
          const target=c.targetId?this.connection(c.targetId):undefined
          if(!target||target.workspaceId!==p.toWorkspaceId)throw new Error('Connection changed; review again')
          this.db.prepare('DELETE FROM connections WHERE id=?').run(target.id);continue
        }
        const sourceGraph=this.connectionGraph(p.fromWorkspaceId),destinationGraph=this.connectionGraph(p.toWorkspaceId)
        const current=this.connection(c.source.id)
        if(!edgeEndpoints(c.source).every((e,i)=>sameEndpoint(e,edgeEndpoints(current)[i])))throw new Error('Connection endpoints changed; submit a new review')
        const endpoints=edgeEndpoints(c.source).map((e,i)=>{
          const liveOwner=sourceGraph.get(e),owner=c.sourceOwners?.[i]??liveOwner
          if(!owner||!liveOwner||ownerFingerprint(owner)!==ownerFingerprint(liveOwner))throw new Error('Connection owner membership changed; submit a new review')
          return {...e,id:resolveTransferredOwner(owner,destinationGraph,source=>acceptedOwners.get(source.id)??this.targetFor(source,p.toWorkspaceId)?.id,e.kind==='group'?groups.get(e.id):undefined)}
        }) as [ConnectEndpoint,ConnectEndpoint]
        const mapped=withEndpoints(c.source,...endpoints)
        const existing=this.findConnection(c.source,p.toWorkspaceId)
        if(existing){
          this.db.prepare('UPDATE connections SET fromId=@fromId,toId=@toId,fromKind=@fromKind,toKind=@toKind,explanation=@explanation,label=@label,direction=@direction,route=@route,fromAnchor=@fromAnchor,toAnchor=@toAnchor WHERE id=@id').run({...defaultConnectionStyle,...mapped,id:existing.id})
        }else this.insertConnection({...defaultConnectionStyle,...mapped,id:randomUUID(),workspaceId:p.toWorkspaceId,originId:c.source.id})
      }
      this.db.prepare("UPDATE proposals SET status='accepted',resolvedAt=? WHERE id=?").run(Date.now(),id)
      return {...this.proposal(id),acceptedIds}
    },undefined,s=>({...s,placements:s.placements.map(row=>{
      const state=adopted.get(row.id);if(!state)return row
      const revisionId=row.itemId===state.itemId?row.revisionId:this.revision(state.itemId,this.revisionContent(row.revisionId))
      return {...row,itemId:state.itemId,sharedRevisionId:state.sharedRevisionId,revisionId}
    })}))
  }
  reject(id:string,token:string):Proposal{
    return this.db.transaction(()=>{
      const groups=new Map<string,string>()
      const r=this.review(id),p=r.proposal
      if(p.status==='rejected')return p
      this.assertProposalActive(p)
      if(p.status!=='pending')throw new Error('Review already resolved')
      if(r.token!==token)throw new Error('Review changed; compare again')
      for(const c of p.changes)if(isPlacementChange(c)&&c.targetId){
        const row=this.maybeRow(c.targetId)
        if(row&&row.itemId===c.source.itemId)this.detach(row)
      }
      this.setSetting("rejectedPush:"+id,p.changes.length)
      this.db.prepare("UPDATE proposals SET status='rejected',changes='[]',resolvedAt=? WHERE id=?").run(Date.now(),id)
      return this.proposal(id)
    })()
  }
  getSetting<T>(key:string,fallback:T):T{const r=this.db.prepare('SELECT value FROM metadata WHERE key=?').get(key) as {value:string}|undefined;return r?JSON.parse(r.value) as T:fallback}
  setSetting<T>(key:string,value:T){this.db.prepare('INSERT INTO metadata VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value').run(key,JSON.stringify(value));return value}
}
export function openLibrary(path:string){return new Library(path)}
