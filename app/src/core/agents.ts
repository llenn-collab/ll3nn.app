import {redactRequest} from './requestRetention'
import {requestLanding} from './requestLanding'
import {randomUUID,randomBytes,createHash} from 'node:crypto'
import type {Library} from './library'
import type {Document,Geometry,WorkspaceKind} from './types'
import {validatePortableContent,interpretPaste,planPortableWorkspace,type PortableDocument,type LayoutMode} from './portable'
import {searchMaterial} from './search'
import {agentSchemas} from './agentSchemas'
import {materialLevels,materialScope,applyMaterial,type MaterialCommand} from './agentMaterial'
export const levels=['Read','Create','Edit','Manage','Full'] as const
export type Level=typeof levels[number]
export type Grant={id:string;name:string;workspaceIds:string[];level:Level;revoked:boolean}
type GrantRow=Omit<Grant,'workspaceIds'|'revoked'>&{workspaceIds:string;revoked:number;tokenHash:string}
type Status='pending'|'accepted'|'rejected'
export type AgentChange={id:string;operation:'add'|'edit'|'trash'|'connect'|'arrange'|'material';command?:MaterialCommand;geometry?:Geometry;content?:Document;placementId?:string;baseRevisionId?:string;fromId?:string;toId?:string;explanation?:string;dependencies:string[]}
type Staged=AgentChange&{status:Status;materialBase?:string;resultId?:string;original?:Document;originalGeometry?:Geometry}
export type Submission={type:'submit'|'validate';requestId:string;title:string;summary?:string;workspaceId:string|null;newWorkspace?:{kind:WorkspaceKind;name:string};changes:AgentChange[]}
export type AgentRequest={id:string;agentId:string;agentName:string;requestId:string;version:number;title:string;summary:string;workspaceId:string|null;newWorkspace?:{kind:WorkspaceKind;name:string};changes:Staged[];feedback:string;status:'pending'|'resolved';createdAt:number;updatedAt:number}
export type AgentCommand={type:'list'|'capabilities'|'schema'}|{type:'element'|'neighbors';id:string}|{type:'media';hash:string}|{type:'export';workspaceIds:string[];placementIds?:string[]}|{type:'layout';workspaceId:string;source:string;offset:{x:number;y:number};layout?:LayoutMode}|{type:'read';workspaceId:string}|{type:'search';query:string}|{type:'status';id:string}|{type:'requests'}|Submission|{type:'revise';id:string;version:number;changes:AgentChange[]}
const readRequest=(body:string)=>redactRequest(JSON.parse(body) as AgentRequest)
const digest=(v:unknown)=>createHash('sha256').update(JSON.stringify(v)).digest('hex')
const validId=(v:unknown):v is string=>typeof v==='string'&&/^[\w.:-]{1,200}$/.test(v)
const validString=(v:unknown,max=300):v is string=>typeof v==='string'&&v.length<=max
const geo=(g:Geometry|undefined)=>!!g&&[g.x,g.y,g.width].every(Number.isFinite)&&Math.abs(g.x)<=1e9&&Math.abs(g.y)<=1e9&&g.width>=80&&g.width<=100000
const requireLevel=(g:Grant,n:number)=>{if(levels.indexOf(g.level)<n)throw new Error('Permission denied')}
function grantView(g:GrantRow):Grant{return {id:g.id,name:g.name,level:g.level,workspaceIds:JSON.parse(g.workspaceIds),revoked:!!g.revoked}}
export class AgentService{
 constructor(readonly l:Library){}
 grants(){return (this.l.db.prepare('SELECT * FROM agent_grants ORDER BY name,id').all() as GrantRow[]).map(grantView)}
 grant(name:string,workspaceIds:string[],level:Level){
  if(!validString(name)||!name.trim()||!Array.isArray(workspaceIds)||!levels.includes(level))throw new Error('Invalid grant')
  const ids=[...new Set(workspaceIds)];for(const id of ids)this.l.workspace(id)
  const id=randomUUID(),token=randomBytes(32).toString('hex')
  this.l.db.prepare('INSERT INTO agent_grants VALUES(?,?,?,?,?,0)').run(id,name.trim(),digest(token),JSON.stringify(ids),level)
  return {id,token}
 }
 revoke(id:string){this.l.db.prepare('UPDATE agent_grants SET revoked=1 WHERE id=?').run(id);return true}
 private grantById(id:string){const g=this.l.db.prepare('SELECT * FROM agent_grants WHERE id=?').get(id) as GrantRow|undefined;if(!g||g.revoked)throw new Error('Agent permission revoked or unavailable');return grantView(g)}
 private auth(token:string){if(typeof token!=='string'||!/^[a-f0-9]{64}$/.test(token))throw new Error('Invalid capability');const g=this.l.db.prepare('SELECT * FROM agent_grants WHERE tokenHash=?').get(digest(token)) as GrantRow|undefined;if(!g||g.revoked)throw new Error('Permission denied');return grantView(g)}
 private scope(g:Grant,id:string){if(!g.workspaceIds.includes(id))throw new Error('Workspace outside permission scope');return this.l.workspace(id)}
 pendingCount(){return (this.l.db.prepare("SELECT count(*) n FROM agent_requests WHERE json_extract(body,'$.status')='pending' AND (json_extract(body,'$.workspaceId') IS NULL OR json_extract(body,'$.workspaceId') IN (SELECT id FROM workspaces WHERE trashedAt IS NULL AND purgedAt IS NULL))").get() as {n:number}).n}
 requests(){return (this.l.db.prepare('SELECT body FROM agent_requests ORDER BY updatedAt DESC,id').all() as {body:string}[]).map(r=>readRequest(r.body))}
 request(id:string){const row=this.l.db.prepare('SELECT body FROM agent_requests WHERE id=?').get(id) as {body:string}|undefined;if(!row)throw new Error('Request not found');return readRequest(row.body)}
 private own(g:Grant,id:string){const r=this.request(id);if(r.agentId!==g.id)throw new Error('Request outside permission scope');return r}
 private change(g:Grant,workspaceId:string|null,c:AgentChange,ids:Set<string>):Staged{
  if(!c||!validId(c.id)||!Array.isArray(c.dependencies)||c.dependencies.some(id=>!ids.has(id)||id===c.id)||new Set(c.dependencies).size!==c.dependencies.length)throw new Error('Invalid change ID or dependency')
  const base={id:c.id,operation:c.operation,dependencies:[...c.dependencies],status:'pending' as const}
  if(c.operation==='add'){requireLevel(g,1);if(!geo(c.geometry))throw new Error('Invalid geometry');validatePortableContent(c.content);return {...base,geometry:{x:c.geometry!.x,y:c.geometry!.y,width:c.geometry!.width},content:c.content}}
  if(!workspaceId&&c.operation!=='connect')throw new Error('New workspace changes must add elements or connect proposed elements')
  const target=(id:string|undefined)=>{if(!validId(id))throw new Error('Invalid placement ID');const p=this.l.placement(id);if(p.workspaceId!==workspaceId)throw new Error('Placement outside request destination');return p}
  if(c.operation==='material'){
   const scoped=materialScope(this.l,workspaceId!,c.command,g.workspaceIds);requireLevel(g,materialLevels[scoped.command.type])
   this.l.validateApproved(()=>applyMaterial(this.l,scoped.command))
   return {...base,command:scoped.command,materialBase:scoped.base}
  }
  if(c.operation==='connect'){requireLevel(g,1);const endpoint=(id:string|undefined)=>{if(id?.startsWith('change:')){if(!c.dependencies.includes(id.slice(7)))throw new Error('Proposed endpoint needs dependency');return id}if(!workspaceId)throw new Error('New workspace edges require proposed endpoints');return target(id).id};const fromId=endpoint(c.fromId),toId=endpoint(c.toId);if(fromId===toId||!validString(c.explanation??'',10000))throw new Error('Invalid edge');return {...base,fromId,toId,explanation:c.explanation??''}}
  if(!['edit','trash','arrange'].includes(c.operation))throw new Error('Unsupported operation')
  requireLevel(g,c.operation==='trash'?3:2);const p=target(c.placementId)
  if(c.baseRevisionId!==p.revisionId)throw new Error('Stale base revision')
  if(c.operation==='edit')validatePortableContent(c.content)
  if(c.operation==='arrange'&&!geo(c.geometry))throw new Error('Invalid geometry')
  return {...base,placementId:p.id,baseRevisionId:p.revisionId,original:p.content,originalGeometry:{x:p.x,y:p.y,width:p.width},...(c.operation==='edit'?{content:c.content}:c.operation==='arrange'?{geometry:c.geometry}:{})}
 }
 private stage(g:Grant,c:Submission,resolved:Staged[]=[]){
  if(!validId(c.requestId)||!validString(c.title)||!c.title.trim()||!validString(c.summary??'',10000)||!Array.isArray(c.changes)||c.changes.length>1000)throw new Error('Invalid submission')
  if(c.workspaceId!==null){this.scope(g,c.workspaceId);if(c.newWorkspace)throw new Error('Conflicting destination')}
  else {requireLevel(g,4);if(!c.newWorkspace||!['Canvas','Universe'].includes(c.newWorkspace.kind)||!validString(c.newWorkspace.name)||!c.newWorkspace.name.trim())throw new Error('Invalid proposed workspace')}
  if(!c.changes.length&&!c.newWorkspace&&!resolved.length)throw new Error('No changes')
  const ids=new Set([...resolved,...c.changes].map(x=>x.id));if(ids.size!==c.changes.length+resolved.length)throw new Error('Duplicate or already resolved change ID')
  const changes=c.changes.map(x=>this.change(g,c.workspaceId,x,ids))
  const graph=new Map([...resolved,...changes].map(x=>[x.id,x.dependencies])),visited=new Set<string>(),visiting=new Set<string>()
  const visit=(id:string)=>{if(visiting.has(id))throw new Error('Dependency cycle');if(visited.has(id))return;visiting.add(id);for(const d of graph.get(id)??[])visit(d);visiting.delete(id);visited.add(id)};for(const id of ids)visit(id)
  return changes
 }
 private save(r:AgentRequest){r=redactRequest(r);this.l.db.prepare('UPDATE agent_requests SET version=?,body=?,updatedAt=? WHERE id=?').run(r.version,JSON.stringify(r),r.updatedAt,r.id);return r}
 dispatch(token:string,c:AgentCommand):unknown{
  const g=this.auth(token);if(!c||typeof c.type!=='string')throw new Error('Invalid agent command')
  switch(c.type){
   case 'capabilities':return {level:g.level,workspaceIds:g.workspaceIds,operations:['list','read','search','element','neighbors','media','export','layout','schema','validate','submit','status','requests','revise'],proposalOperations:['add','edit','arrange','trash','connect','material'],materialOperations:materialLevels,directWrites:false}
   case 'schema':return {version:1,commands:agentSchemas,ownerOnly:['grant','revoke','resolve','purge','retention','sync','restore','library administration']}
   case 'element':case 'neighbors':{
    if(!validId(c.id))throw new Error('Invalid element ID')
    const p=this.l.placement(c.id);this.scope(g,p.workspaceId)
    if(c.type==='element')return p
    const w=this.l.readWorkspace(p.workspaceId),connections=w.connections.filter(e=>e.fromId===p.id||e.toId===p.id),ids=new Set(connections.flatMap(e=>[e.fromId,e.toId]))
    return {element:p,connections,elements:w.placements.filter(e=>ids.has(e.id)&&e.id!==p.id),section:w.sections?.find(s=>s.id===p.sectionId)??null}
   }
   case 'media':{
    if(typeof c.hash!=='string'||!/^[0-9a-f]{64}$/.test(c.hash))throw new Error('Invalid asset hash')
    const allowed=this.l.listWorkspaces().filter(w=>g.workspaceIds.includes(w.id)).some(w=>this.l.readWorkspace(w.id).placements.some(p=>p.mediaHash===c.hash))
    if(!allowed)throw new Error('Asset outside permission scope')
    const original=this.l.media(c.hash);if(!original)throw new Error('Asset unavailable')
    return {hash:c.hash,mime:original.mime,bytes:original.bytes.toString('base64')}
   }
   case 'export':{
    if(!Array.isArray(c.workspaceIds)||!c.workspaceIds.length||c.placementIds!==undefined&&!Array.isArray(c.placementIds))throw new Error('Invalid export scope')
    c.workspaceIds.forEach(id=>this.scope(g,id))
    const p=this.l.exportPortable({workspaceIds:c.workspaceIds,placementIds:c.placementIds,outside:'omit'})
    // Global imported extensions and outside-reference metadata are owner-only.
    const {extensions:_,...scoped}=p;return scoped
   }
   case 'layout':{
    this.scope(g,c.workspaceId);const parsed=interpretPaste(c.source)
    if(parsed.document.workspaces.length!==1)throw new Error('Preview one workspace at a time')
    return {interpretation:parsed,preview:planPortableWorkspace(parsed.document.workspaces[0],this.l.readWorkspace(c.workspaceId).placements,c.offset,c.layout??parsed.layout,Array.isArray(parsed.document.extensions?.anchorIds)?parsed.document.extensions.anchorIds as string[]:undefined,this.l.preferredPlacementGap())}
   }
   case 'list':return this.l.listWorkspaces().filter(w=>g.workspaceIds.includes(w.id))
   case 'read':this.scope(g,c.workspaceId);return this.l.readWorkspace(c.workspaceId)
   case 'search':{if(!validString(c.query,1000))throw new Error('Invalid search');const ws=this.l.listWorkspaces().filter(w=>g.workspaceIds.includes(w.id));return searchMaterial(c.query,ws,ws.flatMap(w=>this.l.readWorkspace(w.id).placements),id=>this.l.revisionContent(id))}
   case 'requests':return this.requests().filter(r=>r.agentId===g.id)
   case 'status':return this.own(g,c.id)
   case 'validate':return {valid:true,changes:this.stage(g,c).length}
   case 'submit':return this.l.db.transaction(()=>{
     const fingerprint=digest(c),existing=this.l.db.prepare('SELECT body,digest FROM agent_requests WHERE agentId=? AND requestId=?').get(g.id,c.requestId) as {body:string;digest:string}|undefined
     if(existing){if(existing.digest!==fingerprint)throw new Error('Request ID reused with different content');return readRequest(existing.body)}
     const changes=this.stage(g,c),now=Date.now(),r:AgentRequest={id:randomUUID(),agentId:g.id,agentName:g.name,requestId:c.requestId,version:1,title:c.title,summary:c.summary??'',workspaceId:c.workspaceId,newWorkspace:c.newWorkspace,changes,feedback:'',status:'pending',createdAt:now,updatedAt:now}
     this.l.db.prepare('INSERT INTO agent_requests VALUES(?,?,?,?,?,?,?,?)').run(r.id,g.id,g.name,c.requestId,fingerprint,r.version,JSON.stringify(r),now);return r
   })()
   case 'revise':return this.l.db.transaction(()=>{
     const r=this.own(g,c.id);if(r.version!==c.version||r.status!=='pending')throw new Error('Request changed')
     const resolved=r.changes.filter(x=>x.status!=='pending')
     if(!Array.isArray(c.changes)||!c.changes.length)throw new Error('Provide revised pending changes')
     const revised=this.stage(g,{type:'submit',requestId:r.requestId,title:r.title,workspaceId:r.workspaceId,newWorkspace:r.workspaceId===null?r.newWorkspace:undefined,changes:c.changes},resolved)
     r.changes=[...resolved,...revised];r.version++;r.updatedAt=Date.now();return this.save(r)
   })()
   default:throw new Error('Agent command denied')
  }
 }
 resolve(id:string,version:number,accept:string[],reject:string[],feedback:string,create=false,edits:Record<string,Document>={},rebased:Record<string,string>={}){
  const original=this.request(id)
  return this.l.atomicApproved(original.workspaceId,()=>{
    const r=this.request(id);if(r.version!==version||r.status!=='pending')throw new Error('Request changed; review again')
    if(r.workspaceId)this.l.workspace(r.workspaceId)
    const g=accept.length||create?this.grantById(r.agentId):null;if(!validString(feedback,10000)||!Array.isArray(accept)||!Array.isArray(reject))throw new Error('Invalid decision')
    const chosen=new Set([...accept,...reject]);if(chosen.size!==accept.length+reject.length||[...chosen].some(id=>!r.changes.some(c=>c.id===id&&c.status==='pending')))throw new Error('Invalid decision scope')
    if(r.workspaceId===null){if(!create){if(accept.length)throw new Error('Approve workspace creation first');if(!r.changes.length&&reject.length===0&&feedback){r.feedback=feedback;r.version++;r.updatedAt=Date.now();return this.save(r)}}else{requireLevel(g!,4);const w=this.l.createWorkspace(r.newWorkspace!.kind,r.newWorkspace!.name);r.workspaceId=w.id;g!.workspaceIds.push(w.id);this.l.db.prepare('UPDATE agent_grants SET workspaceIds=? WHERE id=?').run(JSON.stringify(g!.workspaceIds),g!.id)}}
    if(r.workspaceId&&g)this.scope(g,r.workspaceId)
    for(const c of r.changes)if(reject.includes(c.id))c.status='rejected'
    const accepted=new Set(accept),done=new Map(r.changes.filter(c=>c.status==='accepted').map(c=>[c.id,c.resultId]))
    const byId=new Map(r.changes.map(c=>[c.id,c]))
    // Recheck every selected material base against the pre-approval state,
    // before an earlier approved change can legitimately alter a later target.
    for(const cid of accept){const c=byId.get(cid)!;if(c.operation==='material'){
     const scoped=materialScope(this.l,r.workspaceId!,c.command,g!.workspaceIds)
     requireLevel(g!,materialLevels[scoped.command.type])
     if(scoped.base!==c.materialBase)throw new Error('Stale material base; revise request')
    }}
    const additions=r.changes.filter(c=>accepted.has(c.id)&&c.operation==='add')
    const positions=requestLanding(this.l,r.workspaceId!,additions.map(c=>({width:c.geometry!.width,kind:'text',content:edits[c.id]??c.content!})))
    const landing=new Map(additions.map((c,i)=>[c.id,positions[i]]))
    // Independent approved additions are one generated arrangement. Apply in
    // source order and plan once, rather than snap each interim subset.
    if(additions.length>1&&additions.length===accept.length&&additions.every(c=>c.dependencies.length===0)){
      requireLevel(g!,1)
      const entries=additions.map(c=>{const content=edits[c.id]??c.content!;validatePortableContent(content);return {geometry:landing.get(c.id)!,content}})
      const placed=this.l.addIndependentBatch(r.workspaceId!,entries)
      additions.forEach((c,i)=>{c.resultId=placed[i].id;c.status='accepted';done.set(c.id,c.resultId)})
    }

    const apply=(cid:string)=>{
      if(done.has(cid))return;const c=byId.get(cid)!;if(!c||c.status!=='pending'||!accepted.has(cid))throw new Error('Dependency must be accepted first')
      for(const d of c.dependencies)apply(d)
      const ws=r.workspaceId;if(!ws)throw new Error('Workspace approval required')
      const payload={...c,status:undefined}
      if(c.operation==='edit'||c.operation==='arrange'||c.operation==='trash'){
        const p=this.l.placement(c.placementId!);if(p.workspaceId!==ws||p.revisionId!==c.baseRevisionId&&!(c.operation==='edit'&&rebased[cid]===p.revisionId))throw new Error('Stale base: element changed')
        if(c.operation==='arrange'&&(p.x!==c.originalGeometry?.x||p.y!==c.originalGeometry?.y||p.width!==c.originalGeometry?.width))throw new Error('Geometry changed')
      }
      requireLevel(g!,c.operation==='trash'?3:c.operation==='edit'||c.operation==='arrange'?2:1)
      const doc=edits[cid]??c.content;if(doc)validatePortableContent(doc)
      if(c.operation==='material')c.resultId=applyMaterial(this.l,c.command!)
      else if(c.operation==='add')c.resultId=this.l.add(ws,landing.get(cid)!,doc!).id
      else if(c.operation==='edit')c.resultId=this.l.edit(c.placementId!,doc!,false,rebased[cid]??c.baseRevisionId).id
      else if(c.operation==='arrange')c.resultId=this.l.arrange(c.placementId!,c.geometry!).id
      else if(c.operation==='trash')this.l.trash([c.placementId!])
      else if(c.operation==='connect'){const endpoint=(v:string)=>{const p=v.startsWith('change:')?done.get(v.slice(7)):v;if(!p||this.l.placement(p).workspaceId!==ws)throw new Error('Dependency endpoint unavailable');return p};c.resultId=this.l.connect(endpoint(c.fromId!),endpoint(c.toId!),c.explanation).id}
      c.status='accepted';done.set(cid,c.resultId)
    }
    for(const cid of accept)apply(cid)
    r.feedback=feedback;r.version++;r.updatedAt=Date.now();r.status=r.changes.every(c=>c.status!=='pending')&&(r.workspaceId!==null||r.changes.length>0)?'resolved':'pending';return this.save(r)
  },r=>r.workspaceId)
 }
}
