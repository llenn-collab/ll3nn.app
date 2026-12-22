import {useState} from 'react'
import type {Command} from '../core/commands'
import type {Section,SectionPatch,WorkspaceView} from '../core/types'
import {Icon} from './Icon'
export function SectionActions({section,view,onClose,onCommand}:{section:Section;view:WorkspaceView;onClose:()=>void;onCommand:(c:Command)=>void}){
 const [draft,setDraft]=useState<SectionPatch>({title:section.title,color:section.color,x:section.x,y:section.y,width:section.width,height:section.height,parentId:section.parentId}),[confirm,setConfirm]=useState(false)
 const descendants=new Set([section.id]);for(let i=0;i<(view.sections??[]).length;i++)for(const s of view.sections??[])if(s.parentId&&descendants.has(s.parentId))descendants.add(s.id)
 return <div className="overlay" onMouseDown={e=>{if(e.target===e.currentTarget)onClose()}}><section className="small-dialog" role="dialog" aria-label="Section actions" aria-modal="true">
 <header className="modal-header"><strong>Section · {section.title}</strong><button className="icon-button" aria-label="Close section actions" onClick={onClose}><Icon name="x"/></button></header>
 <div className="dialog-content">
 <label>Title<input value={draft.title} onChange={e=>setDraft({...draft,title:e.target.value})}/></label>
 <label>Color<select value={draft.color} onChange={e=>setDraft({...draft,color:e.target.value as Section['color']})}>{['neutral','blue','green','amber','red','purple'].map(c=><option key={c}>{c}</option>)}</select></label>
 <label>Parent section<select value={draft.parentId??''} onChange={e=>setDraft({...draft,parentId:e.target.value||null})}><option value="">None</option>{(view.sections??[]).filter(s=>!descendants.has(s.id)).map(s=><option key={s.id} value={s.id}>{s.title}</option>)}</select></label>
 <div className="action-grid">{(['x','y','width','height'] as const).map(k=><label key={k}>{k}<input type="number" value={draft[k]} onChange={e=>setDraft({...draft,[k]:Number(e.target.value)})}/></label>)}</div>
 <button className="primary-button" disabled={section.locked} onClick={()=>onCommand({type:'updateSection',id:section.id,patch:draft})}>Save section</button>
 <button className="secondary-button" onClick={()=>onCommand({type:'updateSection',id:section.id,patch:{locked:!section.locked}})}>{section.locked?'Unlock section':'Lock section'}</button>
 <button className="secondary-button" disabled={section.locked} onClick={()=>onCommand({type:'deleteSection',id:section.id})}>Remove section, keep contents</button>
 {confirm?<><p>Move all contained elements to the recycle bin and remove nested sections?</p><button className="secondary-button" onClick={()=>onCommand({type:'deleteSection',id:section.id,deleteContents:true})}>Confirm move contents to bin</button><button className="secondary-button" onClick={()=>setConfirm(false)}>Cancel</button></>:<button className="secondary-button" disabled={section.locked} onClick={()=>setConfirm(true)}>Remove section and contents…</button>}
 </div></section></div>
}
