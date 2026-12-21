import Database from 'better-sqlite3'
import { randomUUID, createHash } from 'node:crypto'
import { mkdirSync, existsSync, copyFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { schema, SCHEMA_VERSION } from './schema'
import { History } from './history'
import { isPlacementChange, type Change, type PlacementChange, type Proposal, type ProposalReview, type Resolutions, type PushOptions } from './review'
import { type Document, type Workspace, type WorkspaceKind, type Geometry, type Placement, type WorkspaceView, type Connection, type Crop, textDocument } from './types'
type Row = Omit<Placement,'content'|'crop'|'locked'|'converted'|'deleted'> & {crop:string|null;locked:number;converted:number;deleted:number}
type Snapshot = {placements:Row[];connections:Connection[]}
const columns='id,workspaceId,itemId,revisionId,sharedRevisionId,originId,originWorkspaceId,x,y,width,kind,mediaHash,url,crop,locked,converted,groupId,deleted'
const bindings=columns.split(',').map(c=>'@'+c).join(',')
const validName=(v:string)=>{if(typeof v!=='string'||!v.trim()||v.length>300)throw new Error('Enter a workspace name');return v.trim()}
function geometry(g:Geometry){if(!Number.isFinite(g.x)||!Number.isFinite(g.y)||!Number.isFinite(g.width)||g.width<80||g.width>100000)throw new Error('Invalid placement geometry');return g}
function validateDoc(doc:Document){
  if(!doc||doc.type!=='doc'||!Array.isArray(doc.content))throw new Error('Invalid text document')
  const serialized=JSON.stringify(doc)
  if(serialized.length>8_000_000)throw new Error('Text document exceeds 8 MB')
  return serialized
}
export class Library {
  readonly db:Database.Database
  readonly path:string
  private history=new History<Snapshot>()
  constructor(path:string){
    this.path=path
    if(path!==':memory:')mkdirSync(dirname(path),{recursive:true})
    this.db=new Database(path)
    try {
      this.db.pragma('foreign_keys = ON')
      this.db.pragma('busy_timeout = 5000')
      const version=Number(this.db.pragma('user_version',{simple:true}))
      if(version>SCHEMA_VERSION)throw new Error('This library needs a newer app')
      if(version!==0&&version<SCHEMA_VERSION){
        this.db.pragma('wal_checkpoint(TRUNCATE)')
        if(path!==':memory:'&&existsSync(path))copyFileSync(path,path+'.pre-upgrade-'+version)
        throw new Error('No migration available for this schema')
      }
      if(version===0)this.db.transaction(()=>this.db.exec(schema))()
      if(path!==':memory:')this.db.pragma('journal_mode = WAL')
      this.db.pragma('synchronous = FULL')
    }catch(e){this.db.close();throw e}
  }
  close(){this.history.clear();this.db.close()}
  listWorkspaces():Workspace[]{return this.db.prepare('SELECT * FROM workspaces ORDER BY createdAt,id').all() as Workspace[]}
  workspace(id:string):Workspace{
    const w=this.db.prepare('SELECT * FROM workspaces WHERE id=?').get(id) as Workspace|undefined
    if(!w)throw new Error('Workspace not found')
    return w
  }
  createWorkspace(kind:WorkspaceKind,name:string,forkOf:string|null=null):Workspace{
    if(kind!=='Universe'&&kind!=='Canvas')throw new Error('Invalid workspace kind')
    const w={id:randomUUID(),kind,name:validName(name),createdAt:Date.now(),forkOf}
    this.db.prepare('INSERT INTO workspaces VALUES(@id,@kind,@name,@createdAt,@forkOf)').run(w);return w
  }
  renameWorkspace(id:string,name:string){this.workspace(id);this.db.prepare('UPDATE workspaces SET name=? WHERE id=?').run(validName(name),id);return this.workspace(id)}
  private rows(id:string):Row[]{return this.db.prepare('SELECT * FROM placements WHERE workspaceId=? ORDER BY rowid').all(id) as Row[]}
  private snapshot(id:string):Snapshot{return {placements:this.rows(id),connections:this.db.prepare('SELECT * FROM connections WHERE workspaceId=? ORDER BY rowid').all(id) as Connection[]}}
  private restoreSnapshot(id:string,s:Snapshot){
    this.db.transaction(()=>{
      const live=new Map(this.rows(id).map(p=>[p.id,p]))
      this.db.prepare('DELETE FROM connections WHERE workspaceId=?').run(id)
      this.db.prepare('DELETE FROM placements WHERE workspaceId=?').run(id)
      for(const p of s.placements){
        const now=live.get(p.id)
        const shared=now&&now.itemId===p.itemId&&(this.db.prepare('SELECT count(*) n FROM placements WHERE itemId=?').get(p.itemId) as {n:number}).n>0
        this.insertRow(shared&&now?{...p,sharedRevisionId:now.sharedRevisionId}:p)
      }
      for(const c of s.connections)this.db.prepare('INSERT INTO connections VALUES(@id,@workspaceId,@fromId,@toId,@explanation,@originId)').run(c)
    })()
  }
  private mutate<T>(id:string,operation:()=>T,key?:string,beforeTransform?:(s:Snapshot)=>Snapshot):T{
    this.workspace(id)
    const {result,before,after}=this.db.transaction(()=>{
      const before=this.snapshot(id),result=operation(),after=this.snapshot(id)
      return {before:beforeTransform?beforeTransform(before):before,result,after}
    })()
    this.history.record(id,before,after,key)
    return result
  }
  undo(id:string){return this.history.undo(id,s=>this.restoreSnapshot(id,s))}
  redo(id:string){return this.history.redo(id,s=>this.restoreSnapshot(id,s))}
  private revision(itemId:string,doc:Document){
    const id=randomUUID();this.db.prepare('INSERT INTO revisions VALUES(?,?,?,?)').run(id,itemId,validateDoc(doc),Date.now());return id
  }
  revisionContent(id:string):Document{
    const r=this.db.prepare('SELECT content FROM revisions WHERE id=?').get(id) as {content:string}|undefined
    if(!r)throw new Error('Revision not found')
    return JSON.parse(r.content) as Document
  }
  private insertRow(row:Row){this.db.prepare('INSERT INTO placements('+columns+') VALUES('+bindings+')').run(row)}
  private row(id:string,allowDeleted=false):Row{
    const p=this.db.prepare('SELECT * FROM placements WHERE id=?').get(id) as Row|undefined
    if(!p||(!allowDeleted&&p.deleted))throw new Error('Placement not found')
    return p
  }
  private unpack(row:Row):Placement{
    return {...row,content:this.revisionContent(row.revisionId),crop:row.crop?JSON.parse(row.crop) as Crop:null,locked:!!row.locked,converted:!!row.converted,deleted:!!row.deleted}
  }
  placement(id:string,allowDeleted=false){return this.unpack(this.row(id,allowDeleted))}
  readWorkspace(id:string):WorkspaceView{
    const w=this.workspace(id)
    const {placements,connections}=this.snapshot(id)
    const visible=placements.filter(p=>!p.deleted)
    const ids=new Set(visible.map(p=>p.id))
    return {...w,placements:visible.map(p=>this.unpack(p)),connections:connections.filter(c=>ids.has(c.fromId)&&ids.has(c.toId))}
  }
  add(id:string,g:Geometry,doc:Document=textDocument(''),extra:Partial<Pick<Row,'kind'|'mediaHash'|'url'>>={}):Placement{
    geometry(g);validateDoc(doc)
    return this.mutate(id,()=>{
      const itemId=randomUUID();this.db.prepare('INSERT INTO items VALUES(?)').run(itemId)
      const revisionId=this.revision(itemId,doc)
      const row:Row={id:randomUUID(),workspaceId:id,itemId,revisionId,sharedRevisionId:revisionId,originId:null,originWorkspaceId:null,...g,kind:extra.kind??'text',mediaHash:extra.mediaHash??null,url:extra.url??null,crop:null,locked:0,converted:0,groupId:null,deleted:0}
      this.insertRow(row);return this.unpack(row)
    })
  }
  edit(id:string,doc:Document,groupTyping=false){
    const row=this.row(id),serialized=validateDoc(doc)
    if(JSON.stringify(this.revisionContent(row.revisionId))===serialized)return this.unpack(row)
    return this.mutate(row.workspaceId,()=>{
      const revisionId=this.revision(row.itemId,doc)
      const shared=this.db.prepare('SELECT count(*) n FROM placements WHERE itemId=?').get(row.itemId) as {n:number}
      // Once borrowed, a draft is explicit. Independent items adopt their own edits.
      const sharedRevisionId=shared.n>1||row.revisionId!==row.sharedRevisionId?row.sharedRevisionId:revisionId
      this.db.prepare('UPDATE placements SET revisionId=?,sharedRevisionId=? WHERE id=?').run(revisionId,sharedRevisionId,id)
      return this.placement(id)
    },groupTyping?'typing:'+id:undefined)
  }
  arrange(id:string,patch:Partial<Geometry>){
    const row=this.row(id);if(row.locked)throw new Error('Placement is locked')
    const g=geometry({x:patch.x??row.x,y:patch.y??row.y,width:patch.width??row.width})
    return this.mutate(row.workspaceId,()=>{this.db.prepare('UPDATE placements SET x=?,y=?,width=? WHERE id=?').run(g.x,g.y,g.width,id);return this.placement(id)})
  }
  private maybeRow(id:string,allowDeleted=false):Row|undefined{
    const p=this.db.prepare('SELECT * FROM placements WHERE id=?').get(id) as Row|undefined
    return p&&(allowDeleted||!p.deleted)?p:undefined
  }
  private toRow(p:Placement):Row{
    const {content:_,crop,locked,converted,deleted,...rest}=p
    return {...rest,crop:crop?JSON.stringify(crop):null,locked:Number(locked),converted:Number(converted),deleted:Number(deleted)}
  }
  private placeSnapshot(source:Placement,destination:string,g:Geometry):Placement{
    geometry(g)
    const row:Row={...this.toRow(source),id:randomUUID(),workspaceId:destination,originId:source.id,originWorkspaceId:source.workspaceId,...g,sharedRevisionId:source.revisionId,locked:0,groupId:null,deleted:0}
    this.insertRow(row);return this.unpack(row)
  }
  pull(sourceId:string,destination:string,g:Geometry,expectedRevisionId:string):Placement{
    geometry(g)
    return this.mutate(destination,()=>{
      const source=this.placement(sourceId)
      if(source.workspaceId===destination)throw new Error('Choose another workspace')
      if(source.revisionId!==expectedRevisionId)throw new Error('Source changed; refresh the preview')
      return this.placeSnapshot(source,destination,g)
    })
  }
  private targetFor(source:Placement,destination:string,explicitId?:string):Row|undefined{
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
    return {...row,changes:JSON.parse(row.changes),dependencies:JSON.parse(row.dependencies)}
  }
  proposal(id:string):Proposal{
    const row=this.db.prepare('SELECT * FROM proposals WHERE id=?').get(id) as Parameters<Library['unpackProposal']>[0]|undefined
    if(!row)throw new Error('Review request not found')
    return this.unpackProposal(row)
  }
  listProposals(workspaceId:string,direction:'incoming'|'outgoing'|'all'='all'):Proposal[]{
    this.workspace(workspaceId)
    const where=direction==='incoming'?'toWorkspaceId=?':direction==='outgoing'?'fromWorkspaceId=?':'(toWorkspaceId=? OR fromWorkspaceId=?)'
    return (this.db.prepare('SELECT * FROM proposals WHERE '+where+' ORDER BY createdAt DESC,rowid DESC').all(...(direction==='all'?[workspaceId,workspaceId]:[workspaceId])) as Parameters<Library['unpackProposal']>[0][]).map(p=>this.unpackProposal(p))
  }
  push(sourceIds:string[],destinations:string[],options:PushOptions={}):Proposal[]{
    if(!Array.isArray(sourceIds)||!Array.isArray(destinations)||!sourceIds.length||!destinations.length)throw new Error('Choose material and a destination')
    return this.db.transaction(()=>{
      const sources=[...new Set(sourceIds)].map(id=>this.placement(id)),from=sources[0].workspaceId
      if(sources.some(p=>p.workspaceId!==from))throw new Error('Select material from one workspace')
      return [...new Set(destinations)].map(to=>{
        const changes=sources.map(p=>this.buildPlacementChange(p,to,'upsert',options.targets?.[to+':'+p.id]))
        return this.createProposal(from,to,changes)
      })
    })()
  }
  review(id:string):ProposalReview{
    const p=this.proposal(id)
    const blocked:string[]=[]
    let dependencyChanged=false
    const dependencies=p.dependencies.map(d=>{
      const actual=this.proposal(d.id)
      if(actual.status!=='accepted')blocked.push('Prerequisite '+d.id.slice(0,8)+' is '+actual.status)
      if(actual.version!==d.version)dependencyChanged=true
      return {id:d.id,version:actual.version,status:actual.status}
    })
    const changes=p.changes.map(c=>{
      if(!isPlacementChange(c))return {id:c.id,operation:c.operation,sourceId:c.source.id,targetId:c.targetId,submitted:null,original:null,current:null,sourceChanged:false,targetChanged:false,conflict:false,label:c.source.explanation||'Connection'}
      const source=this.maybeRow(c.source.id),target=c.targetId?this.maybeRow(c.targetId):undefined
      const sourceChanged=!source||source.revisionId!==c.source.revisionId
      const targetChanged=c.targetId?(!target||target.revisionId!==c.targetRevisionId):!!this.targetFor(c.source,p.toWorkspaceId)
      const conflict=sourceChanged||targetChanged
      return {id:c.id,operation:c.operation,sourceId:c.source.id,targetId:c.targetId,submitted:c.source.content,original:c.originalRevisionId?this.revisionContent(c.originalRevisionId):null,current:target?this.revisionContent(target.revisionId):null,sourceChanged,targetChanged,conflict,label:c.operation==='remove'?'Remove element':c.targetId?'Update element':'Add element'}
    })
    const token=createHash('sha256').update(JSON.stringify({id:p.id,version:p.version,status:p.status,dependencies,changes,sourceStates:p.changes.map(c=>isPlacementChange(c)?this.maybeRow(c.source.id):null),targetStates:p.changes.map(c=>isPlacementChange(c)&&c.targetId?this.maybeRow(c.targetId):null)})).digest('hex')
    return {proposal:p,changes,token,blocked,dependencyChanged}
  }
  private detach(row:Row){
    const itemId=randomUUID();this.db.prepare('INSERT INTO items VALUES(?)').run(itemId)
    const revisionId=this.revision(itemId,this.revisionContent(row.revisionId))
    this.db.prepare('UPDATE placements SET itemId=?,revisionId=?,sharedRevisionId=? WHERE id=?').run(itemId,revisionId,revisionId,row.id)
    return this.placement(row.id)
  }
  accept(id:string,token:string,choices:Resolutions={}):Proposal{
    const initial=this.proposal(id)
    if(initial.status==='accepted')return initial
    const adopted=new Map<string,{itemId:string;sharedRevisionId:string}>()
    return this.mutate(initial.toWorkspaceId,()=>{
      const r=this.review(id),p=r.proposal
      if(p.status!=='pending')throw new Error('Review already resolved')
      if(r.token!==token)throw new Error('Review changed; compare again')
      if(r.blocked.length)throw new Error(r.blocked.join('; '))
      for(const c of p.changes){
        if(!isPlacementChange(c))throw new Error('Unsupported review operation')
        const comparison=r.changes.find(x=>x.id===c.id)!
        const choice=choices[c.id]
        if(comparison.conflict&&!choice)throw new Error('Review requires comparison before accepting')
        if(choice&&!['submitted','current','combined'].includes(choice.mode))throw new Error('Invalid review choice')
        const target=c.targetId?this.maybeRow(c.targetId):undefined
        if(choice?.mode==='current'){
          if(target&&target.itemId===c.source.itemId)this.detach(target)
          continue
        }
        if(c.operation==='remove'){
          if(target)this.db.prepare('UPDATE placements SET deleted=1 WHERE id=?').run(target.id)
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
          placed=this.placeSnapshot({...c.source,revisionId,content:this.revisionContent(revisionId)},p.toWorkspaceId,{x:c.source.x+32,y:c.source.y+32,width:c.source.width})
        }
        const sender=this.maybeRow(c.source.id)
        if(choice?.mode==='combined'){
          const returnChange=this.buildPlacementChange(placed,p.fromWorkspaceId,'upsert',sender?.id)
          this.createProposal(p.toWorkspaceId,p.fromWorkspaceId,[returnChange])
        }else if(sender&&sender.itemId===c.source.itemId&&(sender.sharedRevisionId===c.source.sharedRevisionId||sender.revisionId===revisionId)){
          this.db.prepare('UPDATE placements SET sharedRevisionId=? WHERE id=?').run(revisionId,sender.id)
        }
      }
      this.db.prepare("UPDATE proposals SET status='accepted',resolvedAt=? WHERE id=?").run(Date.now(),id)
      return this.proposal(id)
    },undefined,s=>({...s,placements:s.placements.map(row=>{
      const state=adopted.get(row.id);if(!state)return row
      const revisionId=row.itemId===state.itemId?row.revisionId:this.revision(state.itemId,this.revisionContent(row.revisionId))
      return {...row,itemId:state.itemId,sharedRevisionId:state.sharedRevisionId,revisionId}
    })}))
  }
  reject(id:string,token:string):Proposal{
    return this.db.transaction(()=>{
      const r=this.review(id),p=r.proposal
      if(p.status==='rejected')return p
      if(p.status!=='pending')throw new Error('Review already resolved')
      if(r.token!==token)throw new Error('Review changed; compare again')
      for(const c of p.changes)if(isPlacementChange(c)&&c.targetId){
        const row=this.maybeRow(c.targetId)
        if(row&&row.itemId===c.source.itemId)this.detach(row)
      }
      this.db.prepare("UPDATE proposals SET status='rejected',resolvedAt=? WHERE id=?").run(Date.now(),id)
      return this.proposal(id)
    })()
  }
  getSetting<T>(key:string,fallback:T):T{const r=this.db.prepare('SELECT value FROM metadata WHERE key=?').get(key) as {value:string}|undefined;return r?JSON.parse(r.value) as T:fallback}
  setSetting<T>(key:string,value:T){this.db.prepare('INSERT INTO metadata VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value').run(key,JSON.stringify(value));return value}
}
export function openLibrary(path:string){return new Library(path)}
