import {Node,mergeAttributes} from '@tiptap/core'
import type {Reference,Workspace} from '../core/types'
type RefOptions={workspaces:()=>Workspace[];preview:(r:Reference)=>void}
export const WorkspaceReference=Node.create<RefOptions>({
 name:'workspaceReference',group:'inline',inline:true,atom:true,selectable:true,
 addOptions(){return {workspaces:()=>[],preview:()=>{}}},
 addAttributes(){return {
   targetId:{default:'',parseHTML:el=>el.getAttribute('data-target-id'),renderHTML:a=>({'data-target-id':a.targetId})},
   targetKind:{default:'Canvas',parseHTML:el=>el.getAttribute('data-target-kind'),renderHTML:a=>({'data-target-kind':a.targetKind})},
   fallback:{default:'Workspace',parseHTML:el=>el.getAttribute('data-fallback'),renderHTML:a=>({'data-fallback':a.fallback})}
 }},
 parseHTML(){return [{tag:'span[data-workspace-reference]'}]},
 renderHTML({node,HTMLAttributes}){return ['span',mergeAttributes(HTMLAttributes,{'data-workspace-reference':'','class':'context-chip'}),String(node.attrs.fallback)]},
 renderText({node}){return String(node.attrs.fallback)},
 addNodeView(){
  const options=this.options
  return ({node})=>{
    const dom=document.createElement('button');dom.type='button';dom.className='context-chip';dom.contentEditable='false'
    let ref=node.attrs as Reference
    const update=()=>{
      const w=options.workspaces().find(w=>w.id===ref.targetId&&w.kind===ref.targetKind)
      dom.dataset.state=w?.trashedAt!=null?'trashed':w?'resolved':'unresolved'
      dom.title=w?.trashedAt!=null?'In Trash: '+w.name:w?'Preview '+w.name:'Missing workspace: '+ref.fallback
      dom.replaceChildren()
      const icon=document.createElementNS('http://www.w3.org/2000/svg','svg');icon.setAttribute('width','14');icon.setAttribute('height','14');icon.setAttribute('viewBox','0 0 24 24');icon.setAttribute('fill','none');icon.setAttribute('stroke','currentColor');icon.setAttribute('stroke-width','1.7');icon.setAttribute('aria-hidden','true')
      const path=document.createElementNS('http://www.w3.org/2000/svg','path')
      path.setAttribute('d',ref.targetKind==='Universe'?'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18':'M3 3h18v18H3zM3 8h18M8 8v13')
      icon.append(path);const label=document.createElement('span');label.textContent=(w?.name??ref.fallback)+(w?.trashedAt!=null?' (In Trash)':'');dom.append(icon,label)
    }
    update()
    dom.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();options.preview(ref)})
    return {dom,update(next){if(next.type.name!=='workspaceReference')return false;ref=next.attrs as Reference;update();return true},stopEvent(event){return event.type==='click'||event.type==='mousedown'||event.type==='keydown'&&['Enter',' '].includes((event as KeyboardEvent).key)}}
  }
 }
})
