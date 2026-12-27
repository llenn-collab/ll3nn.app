import type {Placement,JsonNode} from './types'
import {readStructured} from './structured'

export const storedTextRoles=['heading','subheading','body','quotation','conclusion','question','insight','exception','principle'] as const
export type StoredTextRole=typeof storedTextRoles[number]
export type TextRole=StoredTextRole|'code'
export type SpecialKind=Exclude<TextRole,'heading'|'subheading'|'body'>
export type RoleAssignment={role:TextRole;language?:string}
export function normalizeStoredRole(raw:unknown):StoredTextRole|null{
 if(raw==null)return null
 if(typeof raw!=='string'||!(storedTextRoles as readonly string[]).includes(raw))throw Error('Invalid stored text role')
 return raw as StoredTextRole
}
export function effectiveRole(p:Pick<Placement,'kind'|'content'|'textRole'>):TextRole|null{
 if(p.kind!=='text')return null
 const structured=readStructured(p.content)
 if(structured)return structured.kind==='code'?'code':null
 return normalizeStoredRole(p.textRole)??'body'
}

export const rankKeys=['heading','subheading','body','special'] as const
export type RhythmRank=typeof rankKeys[number]
export const proseRoles=['heading','subheading','body'] as const
export const specialKinds=['code','quotation','conclusion','question','insight','exception','principle'] as const
export type Axis='x'|'y'
export type GapMatrix=Record<RhythmRank,Record<RhythmRank,number>>
export type RoleStyle={size?:number;weight:number;opacity:number;italic:boolean;underline:boolean;letterSpacing:number;lineHeight:number}
export type SpecialStyle=RoleStyle&{colorLight:string;colorDark:string}
type SubtypeGaps=Partial<Record<SpecialKind,Partial<Record<Axis,Partial<{before:number;after:number}>>>>>
export type SpacingProfile={magnetic:boolean;horizontal:GapMatrix;vertical:GapMatrix;special:SubtypeGaps}
type SizePatch<T extends RoleStyle>=Partial<Omit<T,'size'>>&{size?:number|null}
export type TypographyStyleOverrides={roles?:Partial<Record<typeof proseRoles[number],Partial<RoleStyle>>>;special?:Partial<Record<SpecialKind,Partial<SpecialStyle>>>;pastel?:boolean;allowInlineFormatting?:boolean}
type StylePatch=Omit<TypographyStyleOverrides,'roles'|'special'>&{roles?:Partial<Record<typeof proseRoles[number],SizePatch<RoleStyle>>>;special?:Partial<Record<SpecialKind,SizePatch<SpecialStyle>>>}
export type SpacingOverrides={magnetic?:boolean;horizontal?:Partial<Record<RhythmRank,Partial<Record<RhythmRank,number>>>>;vertical?:Partial<Record<RhythmRank,Partial<Record<RhythmRank,number>>>>;special?:SubtypeGaps}
export type TypographyProfile={roles:Record<typeof proseRoles[number],RoleStyle>;special:Record<SpecialKind,SpecialStyle>;pastel:boolean;allowInlineFormatting:boolean;spacing:SpacingProfile}
export type TypographyPreferences={global:TypographyProfile;projects:Record<string,SpacingOverrides>;workspaces:Record<string,TypographyStyleOverrides>}
export type TypographyPatch={scope:'global';patch:StylePatch&{spacing?:SpacingOverrides}}|{scope:'project';id:string;patch:SpacingOverrides|null}|{scope:'workspace';id:string;patch:StylePatch|null}
export type EffectiveTypography=TypographyProfile&{baseSize:number;codeSize:number}
export type ResolvedRoleStyle=Omit<RoleStyle,'size'>&{size:number;color:string}
export type RoleMeasurement={before:Record<string,number>;after:Record<string,number>}
const baseStyle=(weight=400,opacity=1):RoleStyle=>({weight,opacity,italic:false,underline:false,letterSpacing:0,lineHeight:1.45})
const matrix=(values:number[][])=>Object.fromEntries(rankKeys.map((r,i)=>[r,Object.fromEntries(rankKeys.map((c,j)=>[c,values[i][j]]))])) as GapMatrix
const specialStyle=(colorLight:string,colorDark:string,italic=false):SpecialStyle=>({...baseStyle(),italic,colorLight,colorDark})
export const defaultTypography:TypographyPreferences={
 global:{roles:{heading:baseStyle(600),subheading:baseStyle(500,.85),body:baseStyle(400,.7)},special:{
  code:specialStyle('#35485f','#c6d9ef'),quotation:specialStyle('#62449b','#d1b8fc',true),conclusion:specialStyle('#805311','#ffdc9c'),
  question:specialStyle('#245892','#abcffc'),insight:specialStyle('#14665c','#a2e1d5'),exception:specialStyle('#923c4a','#f9bac2'),principle:specialStyle('#4a4e9b','#c3c7ff')
 },pastel:true,allowInlineFormatting:false,spacing:{magnetic:true,horizontal:matrix(Array.from({length:4},()=>[21,21,21,21])),vertical:matrix([[55,21,13,21],[55,34,8,13],[55,34,13,21],[55,34,21,21]]),special:{}}},
 projects:{},workspaces:{}
}
// Invalid stored leaves are ignored; invalid explicit patches throw before any write.
type RecordValue=Record<string,unknown>
const object=(v:unknown):v is RecordValue=>!!v&&typeof v==='object'&&!Array.isArray(v)
const bounded=(v:unknown,min:number,max:number)=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max
const bool=(v:unknown)=>typeof v==='boolean'
const color=(v:unknown)=>typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v)
const validId=(v:string)=>v.length>0&&v.length<=200&&v!=='__proto__'&&v!=='constructor'&&v!=='prototype'
function parser(strict:boolean){
 const bad=()=>{if(strict)throw Error('Invalid typography patch')}
 const record=(raw:unknown,keys:readonly string[],visit:(k:string,v:unknown)=>unknown):RecordValue=>{
  if(!object(raw)){bad();return {}}
  const out:RecordValue={}
  for(const [k,v] of Object.entries(raw)){if(!keys.includes(k)){bad();continue}const value=visit(k,v);if(value!==undefined)out[k]=value}
  return out
 }
 const leaf=(v:unknown,valid:(v:unknown)=>boolean)=>{if(valid(v))return v;bad();return undefined}
 const style=(raw:unknown,special=false)=>record(raw,['size','weight','opacity','italic','underline','letterSpacing','lineHeight',...(special?['colorLight','colorDark']:[])],(k,v)=>{
  switch(k){
   case 'size':return strict&&v===null?null:leaf(v,n=>bounded(n,8,128))
   case 'weight':return leaf(v,n=>bounded(n,100,900))
   case 'opacity':return leaf(v,n=>bounded(n,0,1))
   case 'letterSpacing':return leaf(v,n=>bounded(n,-5,20))
   case 'lineHeight':return leaf(v,n=>bounded(n,.8,3))
   case 'colorLight':case 'colorDark':return leaf(v,color)
   default:return leaf(v,bool)
  }
 })
 const gap=(v:unknown)=>leaf(v,n=>bounded(n,0,1000))
 const spacing=(raw:unknown)=>record(raw,['magnetic','horizontal','vertical','special'],(k,v)=>{
  if(k==='magnetic')return leaf(v,bool)
  if(k==='special')return record(v,specialKinds,(_,subtype)=>record(subtype,['x','y'],(_,axis)=>record(axis,['before','after'],(_,value)=>gap(value))))
  return record(v,rankKeys,(_,row)=>record(row,rankKeys,(_,value)=>gap(value)))
 })
 const styles=(raw:unknown,global=false)=>record(raw,['roles','special','pastel','allowInlineFormatting',...(global?['spacing']:[])],(k,v)=>k==='roles'?record(v,proseRoles,(_,r)=>style(r)):k==='special'?record(v,specialKinds,(_,r)=>style(r,true)):k==='spacing'?spacing(v):leaf(v,bool))
 return {bad,record,spacing,styles}
}
function merge<T>(old:T,patch:RecordValue):T{
 const result={...old} as RecordValue
 for(const [key,value] of Object.entries(patch)){
  if(value===null&&key==='size')delete result[key]
  else result[key]=object(value)?merge(object(result[key])?result[key]:{},value):value
 }
 return result as T
}
export function normalizeTypography(raw:unknown):TypographyPreferences{
 const p=parser(false),r=object(raw)?raw:{}
 const global=merge(defaultTypography.global,p.styles(r.global,true))
 const projects:Record<string,SpacingOverrides>={},workspaces:Record<string,TypographyStyleOverrides>={}
 if(object(r.projects))for(const [id,value] of Object.entries(r.projects))if(validId(id)&&object(value))projects[id]=p.spacing(value) as SpacingOverrides
 if(object(r.workspaces))for(const [id,value] of Object.entries(r.workspaces))if(validId(id)&&object(value))workspaces[id]=p.styles(value) as TypographyStyleOverrides
 return structuredClone({global,projects,workspaces})
}
export function updateTypography(old:TypographyPreferences,patch:TypographyPatch):TypographyPreferences{
 const p=parser(true),current=normalizeTypography(old)
 if(!object(patch)||!['global','project','workspace'].includes(patch.scope)||Object.keys(patch).some(k=>!['scope','id','patch'].includes(k)))throw Error('Invalid typography scope')
 if(patch.scope==='global'){
  if(Object.hasOwn(patch,'id'))throw Error('Invalid global typography scope')
  current.global=merge(current.global,p.styles(patch.patch,true))
 }else{
  if(typeof patch.id!=='string'||!validId(patch.id))throw Error('Invalid typography scope ID')
  if(patch.scope==='project'){
   if(patch.patch===null)delete current.projects[patch.id]
   else current.projects[patch.id]=merge(current.projects[patch.id]??{},p.spacing(patch.patch))
  }else{
   if(patch.patch===null)delete current.workspaces[patch.id]
   else current.workspaces[patch.id]=merge(current.workspaces[patch.id]??{},p.styles(patch.patch))
  }
 }
 return current
}
export function resolveTypography(ui:Pick<import('./preferences').UISettings,'typography'|'canvasFontSize'|'codeFontSize'>,projectId:string|null,workspaceId:string):EffectiveTypography{
 const prefs=normalizeTypography(ui.typography)
 const result=merge(prefs.global,(prefs.workspaces[workspaceId]??{}) as RecordValue)
 return {...result,spacing:merge(prefs.global.spacing,(projectId&&prefs.projects[projectId]||{}) as RecordValue),baseSize:ui.canvasFontSize,codeSize:ui.codeFontSize}
}
export function resolveRoleStyle(effective:EffectiveTypography,role:TextRole,theme:'light'|'dark'):ResolvedRoleStyle{
 const phi=(1+Math.sqrt(5))/2
 if(role==='heading'||role==='subheading'||role==='body'){
  const style=effective.roles[role],size=style.size??Math.round(effective.baseSize*(role==='heading'?phi**2:role==='subheading'?phi:1))
  return {...style,size,color:theme==='dark'?'#ffffff':'#000000'}
 }
 const {colorLight,colorDark,...style}=effective.special[role]
 return {...style,size:style.size??(role==='code'?effective.codeSize:effective.baseSize),color:theme==='dark'?colorDark:colorLight}
}

export function validateRoleAssignment(value:unknown):RoleAssignment{
 if(!object(value)||Object.keys(value).some(k=>k!=='role'&&k!=='language'))throw Error('Invalid role assignment')
 const role=value.role
 if(role!=='code'&&(typeof role!=='string'||!(storedTextRoles as readonly string[]).includes(role)))throw Error('Invalid role assignment')
 if(value.language!==undefined&&(role!=='code'||typeof value.language!=='string'||!/^[\w+#.-]{1,40}$/.test(value.language)))throw Error('Invalid role language')
 return value as RoleAssignment
}
export function validateRoleMeasurement(value:unknown):RoleMeasurement{
 if(!object(value)||Object.keys(value).some(k=>k!=='before'&&k!=='after'))throw Error('Invalid role measurements')
 for(const key of ['before','after']){const record=value[key];if(!object(record)||Object.entries(record).some(([id,n])=>!validId(id)||!bounded(n,0.01,100000)))throw Error('Invalid role measurements')}
 return value as RoleMeasurement
}
export function richCodeConversion(node:JsonNode):boolean{
 return !['doc','paragraph','text','hardBreak'].includes(node.type)||!!node.marks?.length||!!node.content?.some(richCodeConversion)
}
export function resolvePlacementStyle(effective:EffectiveTypography,p:Pick<Placement,'kind'|'content'|'textRole'|'textSize'|'contentScale'>,theme:'light'|'dark'):ResolvedRoleStyle|null{
 const role=effectiveRole(p)
 if(!role)return null
 const style=resolveRoleStyle(effective,role,theme)
 return {...style,size:(role!=='code'&&p.textSize!=null?p.textSize:style.size)*(p.contentScale??1)}
}
