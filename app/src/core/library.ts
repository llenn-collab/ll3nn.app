import Database from 'better-sqlite3'
import { randomUUID } from 'node:crypto'
import { mkdirSync, existsSync, copyFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { schema, SCHEMA_VERSION } from './schema'
import { History } from './history'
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
      this.db.prepare('DELETE FROM connections WHERE workspaceId=?').run(id)
      this.db.prepare('DELETE FROM placements WHERE workspaceId=?').run(id)
      for(const p of s.placements)this.insertRow(p)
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
      const sharedRevisionId=shared.n>1||row.originId?row.sharedRevisionId:revisionId
      this.db.prepare('UPDATE placements SET revisionId=?,sharedRevisionId=? WHERE id=?').run(revisionId,sharedRevisionId,id)
      return this.placement(id)
    },groupTyping?'typing:'+id:undefined)
  }
  arrange(id:string,patch:Partial<Geometry>){
    const row=this.row(id);if(row.locked)throw new Error('Placement is locked')
    const g=geometry({x:patch.x??row.x,y:patch.y??row.y,width:patch.width??row.width})
    return this.mutate(row.workspaceId,()=>{this.db.prepare('UPDATE placements SET x=?,y=?,width=? WHERE id=?').run(g.x,g.y,g.width,id);return this.placement(id)})
  }
  getSetting<T>(key:string,fallback:T):T{const r=this.db.prepare('SELECT value FROM metadata WHERE key=?').get(key) as {value:string}|undefined;return r?JSON.parse(r.value) as T:fallback}
  setSetting<T>(key:string,value:T){this.db.prepare('INSERT INTO metadata VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value').run(key,JSON.stringify(value));return value}
}
export function openLibrary(path:string){return new Library(path)}
