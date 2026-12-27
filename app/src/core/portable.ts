import {normalizeStoredRole} from './typography'
import {pathOf} from './groups'
import {createHash,randomUUID} from 'node:crypto'
import {textDocument,documentText,defaultConnectionStyle,type WorkspaceView,type Document,type JsonNode,type Placement,type Connection,type Geometry,type Section,type WorkspaceKind} from './types'
import {readStructured,structuredDocument,parseCSV,writeCSV} from './structured'
import {imageMime,webURL} from './media'
export type OutsidePolicy='preserve'|'include'|'omit'
export type PortableScope={workspaceIds:string[];placementIds?:string[];sectionIds?:string[];outside:OutsidePolicy}
export type LayoutMode='automatic'|'hierarchical'|'mind map'|'horizontal flow'|'vertical flow'|'grid'|'clustered'|'freeform'
export type PortableDocument={format:'ll3nn';version:1;scope:'selection'|'workspace'|'library';workspaces:WorkspaceView[];revisions:{id:string;itemId:string;content:Document}[];assets:{hash:string;mime:string;bytes:string}[];outsideRefs:{from:string;to:string;kind:'workspace'|'edge';label?:string}[];extensions?:Record<string,unknown>}
export type ImportInterpretation={document:PortableDocument;warnings:string[];layout:LayoutMode}
const fail=(path:string,message:string):never=>{throw new Error(path+': '+message)}
const isObj=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v)
const id=(v:unknown):v is string=>typeof v==='string'&&/^[A-Za-z0-9_:.\-]{1,200}$/.test(v)
const num=(v:unknown,min=-1e9,max=1e9):v is number=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max
const text=(v:unknown,max=1_000_000):v is string=>typeof v==='string'&&v.length<=max
const bool=(v:unknown):v is boolean=>typeof v==='boolean'
const nullableId=(v:unknown)=>v===null||v===undefined||id(v)
function checkGeometry(v:Geometry,path:string){if(!num(v.x)||!num(v.y)||!num(v.width,80,100000))fail(path,'invalid geometry')}
export function validatePortableContent(doc:unknown,path='content'):asserts doc is Document{
 if(!isObj(doc)||doc.type!=='doc'||!Array.isArray(doc.content))fail(path,'invalid document')
 let count=0
 const visit=(node:unknown,p:string,depth:number,parent?:string)=>{
  if(++count>200000||depth>64||!isObj(node)||!text(node.type,40))fail(p,'invalid content tree')
  const n=node as JsonNode
  if(!['doc','paragraph','text','hardBreak','bulletList','orderedList','listItem','workspaceReference','structuredElement'].includes(n.type))fail(p,'unsupported content node '+n.type)
  if(n.type==='structuredElement'&&depth!==1)fail(p,'structured element must occupy the whole document')
  if(depth>0&&n.type==='doc')fail(p,'nested document node')
  const allowed:Record<string,string[]>={doc:['paragraph','bulletList','orderedList','structuredElement'],paragraph:['text','hardBreak','workspaceReference'],bulletList:['listItem'],orderedList:['listItem'],listItem:['paragraph','bulletList','orderedList']}
  if(parent&&!(allowed[parent]??[]).includes(n.type))fail(p,'invalid child node for '+parent)
  if(n.type==='text'&&!text(n.text))fail(p,'invalid text')
  if(n.type==='workspaceReference'&&(!id(n.attrs?.targetId)||!['Canvas','Universe'].includes(String(n.attrs?.targetKind))||!text(n.attrs?.fallback,300)))fail(p,'invalid workspace reference')
  if(n.marks&&(!Array.isArray(n.marks)||n.marks.some(m=>!isObj(m)||!['bold','italic','underline','strike','code','link'].includes(m.type))))fail(p,'unsupported formatting')
  if(n.marks)for(const m of n.marks)if(m.type==='link'&&m.attrs?.href!==undefined){try{webURL(String(m.attrs.href))}catch{fail(p,'invalid web link')}}
  if(n.content!==undefined){if(!Array.isArray(n.content))fail(p,'invalid child nodes');n.content.forEach((c,i)=>visit(c,p+'.content['+i+']',depth+1,n.type))}
 }
 visit(doc,path,0);readStructured(doc as Document)
 if(JSON.stringify(doc).length>8_000_000)fail(path,'document exceeds 8 MB')
}
export function validatePortable(input:unknown):PortableDocument{
 if(!isObj(input)||input.format!=='ll3nn'||input.version!==1)fail('manifest','unsupported format or major version')
 const p=input as unknown as PortableDocument
 if(!['selection','workspace','library'].includes(p.scope)||!Array.isArray(p.workspaces)||!p.workspaces.length||p.workspaces.length>500||!Array.isArray(p.revisions)||p.revisions.length>50000||!Array.isArray(p.assets)||!Array.isArray(p.outsideRefs))fail('manifest','invalid inventory')
 const unique=(s:Set<string>,v:unknown,path:string)=>{if(!id(v)||s.has(v))fail(path,'invalid or duplicate ID');s.add(v as string)}
 const wsIds=new Set<string>(),recordIds=new Set<string>(),revs=new Map<string,{id:string;itemId:string;content:Document}>(),assets=new Set<string>(),allPlacements=new Set<string>()
 let total=0
 for(const [i,r] of p.revisions.entries()){const path='revisions['+i+']';if(!isObj(r)||!id(r.id)||revs.has(r.id)||!id(r.itemId))fail(path,'invalid or duplicate revision');validatePortableContent(r.content,path+'.content');revs.set(r.id,r)}
 for(const [i,a] of p.assets.entries()){
  const path='assets['+i+']'
  if(!isObj(a)||typeof a.hash!=='string'||!/^[0-9a-f]{64}$/.test(a.hash)||assets.has(a.hash)||typeof a.bytes!=='string'||a.bytes.length>70*1024*1024||!/^[A-Za-z0-9+/]*={0,2}$/.test(a.bytes)||a.bytes.length%4!==0)fail(path,'invalid asset')
  const bytes=Buffer.from(a.bytes,'base64');if(bytes.toString('base64')!==a.bytes)fail(path,'noncanonical base64');total+=bytes.length;if(total>250*1024*1024)fail(path,'assets exceed 250 MB')
  if(createHash('sha256').update(bytes).digest('hex')!==a.hash||imageMime(bytes)!==a.mime)fail(path,'asset checksum or type mismatch')
  assets.add(a.hash)
 }
 let placements=0
 for(const [i,w] of p.workspaces.entries()){
  const path='workspaces['+i+']'
  if(!isObj(w)||!text(w.name,300)||!w.name.trim()||!['Canvas','Universe'].includes(w.kind)||!Array.isArray(w.placements)||!Array.isArray(w.connections)||!Array.isArray(w.sections))fail(path,'invalid workspace')
  unique(wsIds,w.id,path+'.id');const sectionIds=new Map<string,Section>(),local=new Set<string>()
  placements+=w.placements.length;if(placements>50000)fail(path,'too many placements')
  for(const [j,s] of w.sections!.entries()){const pp=path+'.sections['+j+']';if(!isObj(s)||s.workspaceId!==w.id||!text(s.title,300)||!s.title.trim()||!num(s.height,60,100000)||!['neutral','blue','green','amber','red','purple'].includes(s.color)||!bool(s.collapsed)||!bool(s.locked)||!nullableId(s.parentId))fail(pp,'invalid section');checkGeometry(s,pp);unique(recordIds,s.id,pp+'.id');sectionIds.set(s.id,s)}
  for(const s of sectionIds.values()){const seen=new Set([s.id]);let parent=s.parentId;while(parent){const p=sectionIds.get(parent);if(!p||seen.has(parent))fail(path+'.sections','invalid parent or cycle');seen.add(parent);parent=p!.parentId}}
  const parents=new Map<string,string>()
  for(const [j,r] of w.placements.entries()){
   const pp=path+'.placements['+j+']'
   if(!isObj(r)||r.workspaceId!==w.id||!id(r.itemId)||!id(r.revisionId)||!id(r.sharedRevisionId)||!['text','image','link'].includes(r.kind)||!bool(r.locked)||!bool(r.converted)||r.deleted!==false||!nullableId(r.groupId)||!nullableId(r.sectionId)||!nullableId(r.originId)||!nullableId(r.originWorkspaceId))fail(pp,'invalid placement')
   unique(recordIds,r.id,pp+'.id');local.add(r.id);allPlacements.add(r.id);checkGeometry(r,pp)
   if(r.sectionId&&!sectionIds.has(r.sectionId))fail(pp,'missing section')
   if(r.contentScale!==undefined&&(!Number.isFinite(r.contentScale)||r.contentScale<=0))fail(pp,'invalid scale')
   let parent:string|null=null
   for(const group of pathOf(r)){
    const key=JSON.stringify([parent,group.locked])
    if(!id(group.id)||parents.has(group.id)&&parents.get(group.id)!==key)fail(pp,'invalid group ancestry')
    parents.set(group.id,key);parent=group.id
   }
   try{normalizeStoredRole(r.textRole)}catch{fail(pp,'invalid text role')}
   if(r.textSize!=null&&![12,14,16,18,20,24,28,32].includes(r.textSize))fail(pp,'invalid text size')
   if(r.widthMode!==undefined&&!['auto','manual'].includes(r.widthMode))fail(pp,'invalid width mode')
   if(r.mediaHash!=null&&(!assets.has(r.mediaHash)||r.kind!=='image'))fail(pp,'missing or invalid asset')
   if(r.url!=null){if(typeof r.url!=='string')fail(pp,'invalid URL');try{webURL(r.url!)}catch{fail(pp,'invalid URL')}}
   if(r.kind==='link'&&!r.url||r.kind==='image'&&!r.url&&!r.mediaHash)fail(pp,'missing media source')
   if(r.crop!=null&&(!isObj(r.crop)||!num(r.crop.x,0,1)||!num(r.crop.y,0,1)||!num(r.crop.w,.01,1)||!num(r.crop.h,.01,1)||r.crop.x+r.crop.w>1.000001||r.crop.y+r.crop.h>1.000001))fail(pp,'invalid crop')
   const current=revs.get(r.revisionId),shared=revs.get(r.sharedRevisionId)
   if(!current||!shared||current.itemId!==r.itemId||shared.itemId!==r.itemId||JSON.stringify(current.content)!==JSON.stringify(r.content))fail(pp,'revision or ownership mismatch')
  }
  for(const [j,c] of w.connections.entries()){
   const pp=path+'.connections['+j+']',style={...defaultConnectionStyle,...c}
   const endpoint=(key:string,kind:Connection['fromKind'])=>kind==='group'?parents.has(key):kind==='section'?sectionIds.has(key):kind===undefined||kind==='placement'?local.has(key):false
   if(!isObj(c)||c.workspaceId!==w.id||!endpoint(c.fromId,c.fromKind)||!endpoint(c.toId,c.toKind)||c.fromId===c.toId||!text(c.explanation,10000)||!text(style.label,300)||!['none','forward','both'].includes(style.direction)||!['curved','straight','orthogonal'].includes(style.route)||![style.fromAnchor,style.toAnchor].every(a=>['auto','top','right','bottom','left'].includes(a)))fail(pp,'invalid connection')
   unique(recordIds,c.id,pp+'.id')
  }
 }
 const allEndpoints=new Set([...allPlacements,...p.workspaces.flatMap(w=>[...(w.sections??[]).map(s=>s.id),...w.placements.flatMap(p=>pathOf(p).map(g=>g.id))])])
 for(const [i,r] of p.outsideRefs.entries())if(!isObj(r)||!id(r.from)||!id(r.to)||!['workspace','edge'].includes(r.kind)||r.label!==undefined&&!text(r.label,10000)||!(r.kind==='edge'?allEndpoints.has(r.from)||allEndpoints.has(r.to):allPlacements.has(r.from)))fail('outsideRefs['+i+']','invalid outside reference endpoint')
 if(p.extensions!==undefined){if(!isObj(p.extensions)||JSON.stringify(p.extensions).length>1_000_000)fail('extensions','invalid or oversized extensions')
  const anchors=p.extensions.anchorIds;if(anchors!==undefined&&(!Array.isArray(anchors)||anchors.some(x=>!allPlacements.has(String(x)))||new Set(anchors).size!==anchors.length))fail('extensions.anchorIds','unknown or duplicate anchor')
  const byWorkspace=p.extensions.workspaceExtensions;if(byWorkspace!==undefined&&(!isObj(byWorkspace)||Object.entries(byWorkspace).some(([key,value])=>!wsIds.has(key)||!isObj(value))))fail('extensions.workspaceExtensions','invalid workspace scope')
 }
 return p
}
type Rect={x:number;y:number;width:number;height:number}
export type LayoutNode={id:string;width:number;height:number;x?:number;y?:number}
export function layoutPositions(nodes:LayoutNode[],edges:Pick<Connection,'fromId'|'toId'>[],occupied:Rect[],origin:{x:number;y:number},mode:LayoutMode,preferredGap?:number):Record<string,{x:number;y:number}>{
 if(!['automatic','hierarchical','mind map','horizontal flow','vertical flow','grid','clustered','freeform'].includes(mode))throw new Error('Unknown layout')
 if(!num(origin.x)||!num(origin.y))throw new Error('Invalid layout origin')
 const result:Record<string,{x:number;y:number}>=Object.create(null),placed=[...occupied],gap=preferredGap??40
 const overlaps=(r:Rect,s:Rect)=>r.x<s.x+s.width+gap&&r.x+r.width+gap>s.x&&r.y<s.y+s.height+gap&&r.y+r.height+gap>s.y
 const w=Math.max(preferredGap===undefined?280:gap,...nodes.map(n=>n.width+gap)),h=Math.max(preferredGap===undefined?140:gap,...nodes.map(n=>n.height+gap)),cols=Math.max(1,Math.ceil(Math.sqrt(nodes.length)))
 const incoming=new Map(nodes.map(n=>[n.id,0])),depth=new Map(nodes.map(n=>[n.id,0])),outgoing=new Map<string,string[]>()
 for(const e of edges)if(incoming.has(e.fromId)&&incoming.has(e.toId)){incoming.set(e.toId,incoming.get(e.toId)!+1);outgoing.set(e.fromId,[...(outgoing.get(e.fromId)??[]),e.toId])}
 const queue=nodes.filter(n=>!incoming.get(n.id)).map(n=>n.id);for(let i=0;i<queue.length;i++){const key=queue[i];for(const next of outgoing.get(key)??[]){depth.set(next,Math.max(depth.get(next)!,depth.get(key)!+1));incoming.set(next,incoming.get(next)!-1);if(!incoming.get(next))queue.push(next)}}
 // Explicit anchors are reserved before placing unpositioned nodes.
 const anchored=new Set<string>()
 for(const n of nodes)if(n.x!==undefined&&n.y!==undefined&&mode==='freeform'){
  const r={x:origin.x+n.x,y:origin.y+n.y,width:n.width,height:n.height};result[n.id]={x:r.x,y:r.y};placed.push(r);anchored.add(n.id)
 }
 const bands=new Map<number,number>(),effective=mode==='automatic'?(edges.length?'hierarchical':'grid'):mode
 const adjacent=new Map(nodes.map(n=>[n.id,new Set<string>()]))
 for(const e of edges)if(adjacent.has(e.fromId)&&adjacent.has(e.toId)){adjacent.get(e.fromId)!.add(e.toId);adjacent.get(e.toId)!.add(e.fromId)}
 const cluster=new Map<string,{offset:number;index:number;columns:number}>();let offset=0
 for(const n of nodes)if(!cluster.has(n.id)){
  const members=[n.id],seen=new Set(members)
  for(let i=0;i<members.length;i++)for(const id of adjacent.get(members[i])??[])if(!seen.has(id)){seen.add(id);members.push(id)}
  const columns=Math.ceil(Math.sqrt(members.length));members.forEach((id,index)=>cluster.set(id,{offset,index,columns}));offset+=Math.ceil(members.length/columns)*h+h
 }
 const radialBands=new Map<number,LayoutNode[]>()
 for(const n of nodes){const d=depth.get(n.id)??0;radialBands.set(d,[...(radialBands.get(d)??[]),n])}
 for(const [i,n] of nodes.entries()){
  const d=depth.get(n.id)??0,slot=bands.get(d)??0;bands.set(d,slot+1)
  let x=origin.x,y=origin.y
  if(anchored.has(n.id))continue
  if(effective==='horizontal flow'){x+=preferredGap===undefined?i*w:nodes.slice(0,i).reduce((total,p)=>total+p.width+gap,0)}
  else if(effective==='vertical flow'){y+=preferredGap===undefined?i*h:nodes.slice(0,i).reduce((total,p)=>total+p.height+gap,0)}
  else if(effective==='hierarchical'){x+=d*w;y+=slot*h}
  else if(effective==='mind map'){const band=radialBands.get(d)!,index=band.findIndex(b=>b.id===n.id);if(d===0&&band.length===1){x+=0;y+=0}else{const radius=Math.max(1,d)*Math.max(w,h)*(1+band.length/6),angle=2*Math.PI*index/Math.max(1,band.length)-Math.PI/2;x+=Math.round(radius*Math.cos(angle));y+=Math.round(radius*Math.sin(angle))}}
  else if(effective==='clustered'){const c=cluster.get(n.id)!;x+=(c.index%c.columns)*w;y+=c.offset+Math.floor(c.index/c.columns)*h}
  else {x+=i%cols*w;y+=Math.floor(i/cols)*h}
  let rect={x,y,width:n.width,height:n.height},tries=0
  while(placed.some(r=>overlaps(rect,r))){if(++tries>100000)throw new Error('Unable to find free layout space');rect={...rect,y:rect.y+h}}
  placed.push(rect);result[n.id]={x:rect.x,y:rect.y}
 }return result
}
export function estimatePortableHeight(p:Pick<Placement,'content'|'kind'|'width'>){const v=readStructured(p.content);if(v?.kind==='table')return 80+v.rows.length*36;if(v?.kind==='checklist')return 70+v.items.length*32;if(v?.kind==='code')return 60+v.source.split('\n').length*22;if(p.kind==='image')return Math.max(160,p.width*.75);return Math.max(100,Math.ceil(documentText(p.content).length/Math.max(12,p.width/9))*24+40)}
export function planPortableWorkspace(w:WorkspaceView,occupied:Placement[],offset:{x:number;y:number},mode:LayoutMode,anchors?:string[],preferredGap?:number){
 const explicit=anchors?new Set(anchors):null
 const existing=occupied.map(p=>({id:p.id,x:p.x,y:p.y,width:p.width,height:estimatePortableHeight(p)}))
 const positions=layoutPositions(w.placements.map(p=>({id:p.id,...(!explicit||explicit.has(p.id)?{x:p.x,y:p.y}:{}),width:p.width,height:estimatePortableHeight(p)})),w.connections,existing,offset,mode,preferredGap)
 const boxes=w.placements.map(p=>({id:p.id,...positions[p.id],width:p.width,height:estimatePortableHeight(p)}))
 const conflicts=boxes.filter(a=>existing.some(b=>a.x<b.x+b.width&&a.x+a.width>b.x&&a.y<b.y+b.height&&a.y+a.height>b.y)).map(b=>b.id)
 return {positions,boxes,existing,conflicts}
}
const make=(name='Imported material',kind:WorkspaceKind='Canvas'):{document:PortableDocument;view:WorkspaceView;add:(doc:Document)=>Placement}=>{
 const view:WorkspaceView={id:randomUUID(),kind,name,createdAt:Date.now(),forkOf:null,placements:[],connections:[],sections:[]}
 const document:PortableDocument={format:'ll3nn',version:1,scope:'workspace',workspaces:[view],revisions:[],assets:[],outsideRefs:[]}
 const add=(content:Document)=>{const itemId=randomUUID(),revisionId=randomUUID(),p:Placement={id:randomUUID(),workspaceId:view.id,itemId,revisionId,sharedRevisionId:revisionId,originId:null,originWorkspaceId:null,x:0,y:view.placements.length*200,width:360,kind:'text',mediaHash:null,url:null,crop:null,locked:false,converted:false,groupId:null,deleted:false,sectionId:null,content};view.placements.push(p);document.revisions.push({id:revisionId,itemId,content});return p}
 return {document,view,add}
}
export function interpretPaste(source:string):ImportInterpretation{
 if(typeof source!=='string'||source.length>100_000_000)throw new Error('Paste exceeds size limit')
 const trimmed=source.trim(),warnings:string[]=[]
 if(!trimmed)throw new Error('Nothing to paste')
 if(trimmed.startsWith('{')){try{const input=JSON.parse(trimmed);if(input?.format==='ll3nn')return {document:validatePortable(input),warnings,layout:'freeform'};
 if(Array.isArray(input?.nodes)&&Array.isArray(input?.edges)){
  const {document,view,add}=make(text(input.title,300)&&input.title.trim()?input.title:'Imported graph')
  const ids=new Map<string,Placement>(),anchors:string[]=[]
  for(const n of input.nodes){if(!isObj(n)||!id(n.id)||ids.has(n.id)||!text(n.text??n.label)||((n.x!==undefined||n.y!==undefined)&&(!num(n.x)||!num(n.y))))fail('nodes','invalid or ambiguous graph node');const p=add(textDocument(String(n.text??n.label)));if(n.x!==undefined){p.x=n.x as number;p.y=n.y as number;anchors.push(p.id)}if(n.width!==undefined){if(!num(n.width,80,100000))fail('nodes','invalid width');p.width=n.width as number}ids.set(String(n.id),p)}
  for(const e of input.edges){if(!isObj(e)||!ids.has(String(e.from))||!ids.has(String(e.to))||e.from===e.to||e.label!==undefined&&!text(e.label,300))fail('edges','invalid endpoint');view.connections.push({id:randomUUID(),workspaceId:view.id,fromId:ids.get(String(e.from))!.id,toId:ids.get(String(e.to))!.id,explanation:'',originId:null,...defaultConnectionStyle,label:String(e.label??'')})}
  document.extensions={anchorIds:anchors};return {document:validatePortable(document),warnings,layout:anchors.length?'freeform':'hierarchical'}
 }
 warnings.push('Unrecognised JSON; retained as text.')}catch(e){if(trimmed.includes('"ll3nn"'))throw e;warnings.push('Unrecognised JSON; retained as text.')}}
 const {document,view,add}=make()
 const rawGraph=trimmed.replace(/^```mermaid\s*\n/,'').replace(/\n```$/,'')
 if(/^(?:graph|flowchart)\s+(?:TD|TB|LR|RL|BT)\b/.test(rawGraph)){
  const graph=rawGraph.split(/\r?\n/).slice(1).map(s=>s.trim()).filter(Boolean),labels=new Map<string,string>(),links:[string,string][]=[]
  let valid=true
  for(const line of graph){const m=line.match(/^([\w-]+)(?:\[([^\]]+)\])?\s*-->\s*([\w-]+)(?:\[([^\]]+)\])?;?$/);if(!m){valid=false;break}for(const [key,label] of [[m[1],m[2]],[m[3],m[4]]]){if(label&&labels.has(key)&&labels.get(key)!==label){valid=false;break}if(label||!labels.has(key))labels.set(key,label??key)}links.push([m[1],m[3]])}
  if(valid&&links.length){const nodes=new Map([...labels].map(([key,label])=>[key,add(textDocument(label))]));for(const [a,b] of links){if(a===b){valid=false;break}view.connections.push({id:randomUUID(),workspaceId:view.id,fromId:nodes.get(a)!.id,toId:nodes.get(b)!.id,explanation:'',originId:null,...defaultConnectionStyle})}if(valid)return {document,warnings,layout:'hierarchical'}}
  const fallback=make();fallback.add(textDocument(source));return {document:fallback.document,warnings:['Unsupported or ambiguous Mermaid syntax; retained verbatim without invented relationships.'],layout:'grid'}
 }
 const lines=source.replace(/\r\n/g,'\n').split('\n')
 if(lines.length>=2&&!lines.some(l=>/^\s*(?:#|[-*] |\|)/.test(l))&&(lines[0].includes(',')||lines[0].includes('\t'))){try{const rows=lines[0].includes('\t')?lines.filter((l,i)=>l||i<lines.length-1).map(l=>l.split('\t')):parseCSV(source);if(rows[0].length>=2&&rows.every(r=>r.length===rows[0].length)){add(structuredDocument({kind:'table',rows,header:false,auto:rows[0].map(()=>true),widths:rows[0].map(()=>128)}));return {document,warnings,layout:'grid'}}}catch{warnings.push('Unrecognised delimited table; retained as prose.')}}
 const stack:{level:number;id:string}[]=[],prose:string[]=[]
 const append=(doc:Document)=>{const p=add(doc);p.sectionId=stack.at(-1)?.id??null;return p}
 const flush=()=>{if(prose.join('\n').trim())append(textDocument(prose.join('\n')));prose.length=0}
 for(let i=0;i<lines.length;i++){
  const l=lines[i],heading=l.match(/^(#{1,6})\s+(.+)$/)
  if(heading){flush();const level=heading[1].length,title=heading[2].trim();if(level===1&&!view.placements.length&&!view.sections!.length&&view.name==='Imported material'){view.name=title.slice(0,300);continue}while(stack.length&&stack.at(-1)!.level>=level)stack.pop();const s:Section={id:randomUUID(),workspaceId:view.id,parentId:stack.at(-1)?.id??null,title:title.slice(0,300),x:-24,y:view.placements.length*200-44,width:420,height:240,color:'neutral',collapsed:false,locked:false};view.sections!.push(s);stack.push({level,id:s.id});continue}
  const fence=l.match(/^\s*```([^\s`]*)\s*$/)
  if(fence){flush();const start=i,body:string[]=[];while(++i<lines.length&&!/^\s*```\s*$/.test(lines[i]))body.push(lines[i]);if(i>=lines.length){warnings.push('Unclosed code fence; retained as text.');append(textDocument(lines.slice(start).join('\n')));break}append(structuredDocument({kind:'code',source:body.join('\n'),language:/^[\w+#.-]{1,40}$/.test(fence[1])?fence[1]:'auto',wrap:true,numbers:false,collapsed:false}));continue}
  if(/^\s*[-*]\s+\[[ xX]\]\s*/.test(l)){flush();const items=[];let m:RegExpMatchArray|null;do{m=lines[i]?.match(/^(\s*)[-*]\s+\[([ xX])\]\s*(.*)$/)??null;if(m){items.push({text:m[3],checked:m[2].toLowerCase()==='x',indent:Math.min(8,Math.floor(m[1].length/2))});i++}}while(m&&i<lines.length);i--;append(structuredDocument({kind:'checklist',items,hideCompleted:false}));continue}
  if(/^\|.*\|\s*$/.test(l)&&/^\|[\s:|\-]+\|\s*$/.test(lines[i+1]??'')){flush();const cells=(s:string)=>s.trim().slice(1,-1).split('|').map(x=>x.trim()),rows=[cells(l)];i+=2;while(i<lines.length&&/^\|.*\|\s*$/.test(lines[i]))rows.push(cells(lines[i++]));i--;if(rows.every(r=>r.length===rows[0].length))append(structuredDocument({kind:'table',rows,header:true,widths:rows[0].map(()=>128)}));else{warnings.push('Ragged Markdown table retained as text.');append(textDocument(rows.map(r=>'| '+r.join(' | ')+' |').join('\n')))}continue}
  if(!l.trim()){flush();continue}prose.push(l)
 }
 flush();if(!view.placements.length)add(textDocument(source))
 return {document,warnings,layout:'vertical flow'}
}
export function portableText(p:PortableDocument,format:'markdown'|'csv'|'mermaid'):{text:string;losses:string[]}{
 const losses=['Placement geometry, IDs, locks, drafts and local media are not fully represented. Use .ll3nn for a lossless portable copy.']
 const elements=p.workspaces.flatMap(w=>w.placements)
 if(format!=='mermaid'&&elements.some(e=>readStructured(e.content)?.kind==='table'))losses.push('Table formatting, sizes and merged regions require a native copy. Delimited text omits header settings and Markdown treats row one as a header.')
 if(format==='csv'){const tables=elements.map(e=>readStructured(e.content)).filter(v=>v?.kind==='table');if(tables.length!==1||elements.length!==1)throw new Error('CSV requires one selected table');return {text:writeCSV(tables[0].rows),losses}}
 if(format==='mermaid'){const labels=new Map(elements.map((e,i)=>[e.id,'n'+i]));const escape=(s:string)=>s.replace(/["\r\n\[\]<>]/g,' ').slice(0,200);return {text:['flowchart TD',...elements.map(e=>'  '+labels.get(e.id)+'["'+escape(documentText(e.content))+'"]'),...p.workspaces.flatMap(w=>w.connections.map(c=>'  '+labels.get(c.fromId)+' --> '+labels.get(c.toId)))].join('\n'),losses:[...losses,'Connection presentation is simplified.']}}
 const render=(d:Document)=>{const s=readStructured(d);if(s?.kind==='code')return '```'+s.language+'\n'+s.source+'\n```';if(s?.kind==='table'){const cell=(v:string)=>v.replace(/\|/g,'\\|').replace(/\n/g,' '),row=(r:string[])=>'| '+r.map(cell).join(' | ')+' |';return [row(s.rows[0]),row(s.rows[0].map(()=> '---')),...s.rows.slice(1).map(row)].join('\n')}return documentText(d)}
 return {text:p.workspaces.map(w=>'# '+w.name+'\n\n'+w.placements.map(e=>render(e.content)).join('\n\n')).join('\n\n'),losses:[...losses,'Rich inline formatting and explicit connections may be simplified.']}
}
