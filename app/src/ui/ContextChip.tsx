import type {Reference,Workspace} from '../core/types'
import {Icon} from './Icon'
export function ContextChip({reference,workspaces,onPreview}:{reference:Reference;workspaces:Workspace[];onPreview:(ref:Reference)=>void}){
 const target=workspaces.find(w=>w.id===reference.targetId&&w.kind===reference.targetKind)
 return <button type="button" className="context-chip" data-kind={reference.targetKind==='Universe'?'mention':'thread'} data-state={target?.trashedAt!=null?'trashed':target?'resolved':'unresolved'} onClick={e=>{e.stopPropagation();onPreview(reference)}} title={target?.trashedAt!=null?'In Trash: '+target.name:target?'Preview '+target.name:'Missing workspace: '+reference.fallback}><Icon name={reference.targetKind==='Universe'?'universe':'canvas'} size="1em"/><span>{target?.name??reference.fallback}{target?.trashedAt!=null?' (In Trash)':''}</span></button>
}
