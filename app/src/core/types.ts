import type {StoredTextRole} from './typography'
import {readStructured,structuredText} from './structured'
export type WorkspaceKind = 'Universe' | 'Canvas'
export type JsonNode = { type: string; text?: string; attrs?: Record<string, unknown>; marks?: {type:string;attrs?:Record<string,unknown>}[]; content?: JsonNode[] }
export type Document = JsonNode
export type Workspace = {id:string;kind:WorkspaceKind;name:string;createdAt:number;forkOf:string|null;trashedAt?:number|null;purgedAt?:number|null;lifecycle?:number}
export type Geometry = {x:number;y:number;width:number}
export type Placement = Geometry & {id:string;workspaceId:string;itemId:string;revisionId:string;sharedRevisionId:string;originId:string|null;originWorkspaceId:string|null;content:Document;kind:'text'|'image'|'link';mediaHash:string|null;url:string|null;crop:Crop|null;locked:boolean;converted:boolean;groupId:string|null;groupPath?:string|null;contentScale?:number;deleted:boolean;sectionId?:string|null;widthMode?:'auto'|'manual';textSize?:number|null;textRole?:StoredTextRole|null;deletedAt?:number|null}
export type Crop = {x:number;y:number;w:number;h:number}
export type Anchor='auto'|'top'|'right'|'bottom'|'left'
export type ConnectionStyle={label:string;direction:'none'|'forward'|'both';route:'curved'|'straight'|'orthogonal';fromAnchor:Anchor;toAnchor:Anchor}
export const defaultConnectionStyle:ConnectionStyle={label:'',direction:'none',route:'curved',fromAnchor:'auto',toAnchor:'auto'}
export type ConnectionKind='placement'|'group'|'section'
export type ConnectEndpoint={id:string;kind:ConnectionKind}
export type Connection = {id:string;workspaceId:string;fromId:string;toId:string;explanation:string;originId:string|null;fromKind?:ConnectionKind;toKind?:ConnectionKind}&Partial<ConnectionStyle>
export type SectionColor='neutral'|'blue'|'green'|'amber'|'red'|'purple'
export type Section=Geometry&{id:string;workspaceId:string;parentId:string|null;title:string;height:number;color:SectionColor;collapsed:boolean;locked:boolean}
export type SectionPatch=Partial<Pick<Section,'parentId'|'title'|'x'|'y'|'width'|'height'|'color'|'collapsed'|'locked'>>
export type WorkspaceView = Workspace & {placements:Placement[];connections:Connection[];sections?:Section[]}
export type Reference = {targetId:string;targetKind:WorkspaceKind;fallback:string}
export type ResolvedReference = Reference & {label:string;missing:boolean}
export function textDocument(text:string):Document {
  return {type:'doc',content:text.split('\n').map(line=>({type:'paragraph',...(line?{content:[{type:'text',text:line}]}:{})}))}
}
export function documentText(node:JsonNode):string {
  if(node.type==='doc'){const structured=readStructured(node);if(structured)return structuredText(structured)}
  if(node.type==='workspaceReference') return String(node.attrs?.fallback??'')
  if(node.type==='hardBreak') return '\n'
  return node.text??(node.content??[]).map(documentText).join(node.type==='doc'?'\n':'')
}
export function resolveReferences(node:JsonNode,workspaces:Workspace[]):ResolvedReference[] {
  const results:ResolvedReference[]=[]
  const visit=(n:JsonNode)=>{
    if(n.type==='workspaceReference'){
      const targetId=String(n.attrs?.targetId??''),targetKind=n.attrs?.targetKind as WorkspaceKind,fallback=String(n.attrs?.fallback??'')
      const target=workspaces.find(w=>w.id===targetId&&w.kind===targetKind)
      results.push({targetId,targetKind,fallback,label:target?.name??fallback,missing:!target})
    }
    n.content?.forEach(visit)
  }
  visit(node); return results
}
