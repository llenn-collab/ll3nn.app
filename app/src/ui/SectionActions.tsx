import {useState} from 'react'
import type {Command} from '../core/commands'
import type {Section,SectionPatch,WorkspaceView} from '../core/types'
import {ActionDialog} from './t3/ActionDialog'
import {Button} from './t3/button'
import {Input} from './t3/input'
import {SettingSelect} from './t3/SettingSelect'
export function SectionActions({section,view,onClose,onCommand}:{section:Section;view:WorkspaceView;onClose:()=>void;onCommand:(c:Command)=>void}){
 const [draft,setDraft]=useState<SectionPatch>({title:section.title,color:section.color,x:section.x,y:section.y,width:section.width,height:section.height,parentId:section.parentId}),[confirm,setConfirm]=useState(false)
 const descendants=new Set([section.id]);for(let i=0;i<(view.sections??[]).length;i++)for(const s of view.sections??[])if(s.parentId&&descendants.has(s.parentId))descendants.add(s.id)
 return <ActionDialog label="Section actions" title={'Section · '+section.title} closeLabel="Close section actions" onClose={onClose}>
 <label>Title<Input nativeInput value={draft.title} onChange={e=>setDraft({...draft,title:e.target.value})}/></label>
 <label>Color<SettingSelect label="Color" value={draft.color??'neutral'} options={['neutral','blue','green','amber','red','purple'].map(v=>({value:v,label:v[0].toUpperCase()+v.slice(1)}))} onChange={v=>setDraft({...draft,color:v as Section['color']})}/></label>
 <label>Parent section<SettingSelect label="Parent section" value={draft.parentId??''} options={[{value:'',label:'None'},...(view.sections??[]).filter(s=>!descendants.has(s.id)).map(s=>({value:s.id,label:s.title}))]} onChange={v=>setDraft({...draft,parentId:v||null})}/></label>
 <div className="action-grid">{(['x','y','width','height'] as const).map(k=><label key={k}>{k}<Input nativeInput type="number" value={draft[k]} onChange={e=>setDraft({...draft,[k]:Number(e.target.value)})}/></label>)}</div>
 <Button disabled={section.locked} onClick={()=>onCommand({type:'updateSection',id:section.id,patch:draft})}>Save section</Button>
 <Button variant="outline" onClick={()=>onCommand({type:'updateSection',id:section.id,patch:{locked:!section.locked}})}>{section.locked?'Unlock section':'Lock section'}</Button>
 <Button variant="outline" disabled={section.locked} onClick={()=>onCommand({type:'deleteSection',id:section.id})}>Remove section, keep contents</Button>
 {confirm?<><p>Move all contained elements to the recycle bin and remove nested sections?</p><Button variant="outline" onClick={()=>onCommand({type:'deleteSection',id:section.id,deleteContents:true})}>Confirm move contents to bin</Button><Button variant="outline" onClick={()=>setConfirm(false)}>Cancel</Button></>:<Button variant="outline" disabled={section.locked} onClick={()=>setConfirm(true)}>Remove section and contents…</Button>}
 </ActionDialog>
}
