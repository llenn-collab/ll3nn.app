import type {Reference,Workspace} from '../core/types'
import {Icon} from './Icon'
import {ContextChip as T3ContextChip,ContextChipLabel} from './t3/ContextChip'
export function ContextChip({reference,workspaces,onPreview}:{reference:Reference;workspaces:Workspace[];onPreview:(ref:Reference)=>void}){
 const target=workspaces.find(w=>w.id===reference.targetId&&w.kind===reference.targetKind)
 return <T3ContextChip render={<button type="button"/>} kind={reference.targetKind==='Universe'?'mention':'thread'} state={target?.trashedAt!=null?'unresolved':target?undefined:'unresolved'} className="context-chip align-baseline" data-kind={reference.targetKind==='Universe'?'mention':'thread'} onClick={e=>{e.stopPropagation();onPreview(reference)}} title={target?.trashedAt!=null?'In Trash: '+target.name:target?'Preview '+target.name:'Missing workspace: '+reference.fallback}><Icon name={reference.targetKind==='Universe'?'universe':'canvas'} size="1em"/><ContextChipLabel>{target?.name??reference.fallback}{target?.trashedAt!=null?' (In Trash)':''}</ContextChipLabel></T3ContextChip>
}
