import type {Placement} from './types'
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
