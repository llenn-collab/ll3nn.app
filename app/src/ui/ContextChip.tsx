import type {Reference,Workspace} from '../core/types'
import {Icon} from './Icon'
export function ContextChip({reference,workspaces,onPreview}:{reference:Reference;workspaces:Workspace[];onPreview:(ref:Reference)=>void}){
 const target=workspaces.find(w=>w.id===reference.targetId&&w.kind===reference.targetKind)
 return <button type="button" className="context-chip" data-state={target?'resolved':'unresolved'} onClick={e=>{e.stopPropagation();onPreview(reference)}} title={target?'Preview '+target.name:'Missing workspace: '+reference.fallback}><Icon name={reference.targetKind==='Universe'?'universe':'canvas'} size={14}/><span>{target?.name??reference.fallback}</span></button>
}
