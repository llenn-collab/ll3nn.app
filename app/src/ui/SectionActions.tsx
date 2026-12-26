import {incident} from '../core/connectionGraph'
import {useState} from 'react'
import type {Command} from '../core/commands'
import type {Section,SectionPatch,WorkspaceView} from '../core/types'
import {ActionDialog} from './t3/ActionDialog'
import {Button} from './t3/button'
import {Input} from './t3/input'
import {SettingSelect} from './t3/SettingSelect'
export function SectionActionFields({section,view,deleteIntent,onClose,onCommand}:{section:Section;view:WorkspaceView;deleteIntent?:boolean;onClose:()=>void;onCommand:(c:Command)=>void}){
 const [draft,setDraft]=useState<SectionPatch>({title:section.title,color:section.color,x:section.x,y:section.y,width:section.width,height:section.height,parentId:section.parentId}),[confirm,setConfirm]=useState(!!deleteIntent)
 const descendants=new Set([section.id]);for(let i=0;i<(view.sections??[]).length;i++)for(const s of view.sections??[])if(s.parentId&&descendants.has(s.parentId))descendants.add(s.id)
 const subtreeEdges=view.connections.filter(e=>[...descendants].some(id=>incident(e,{kind:'section',id})))
 return <div className="flex flex-col gap-2">
 {!deleteIntent&&<><label>Title<Input nativeInput value={draft.title} onChange={e=>setDraft({...draft,title:e.target.value})}/></label>
 <label>Color<SettingSelect label="Color" value={draft.color??'neutral'} options={['neutral','blue','green','amber','red','purple'].map(v=>({value:v,label:v[0].toUpperCase()+v.slice(1)}))} onChange={v=>setDraft({...draft,color:v as Section['color']})}/></label>
 <label>Parent section<SettingSelect label="Parent section" value={draft.parentId??''} options={[{value:'',label:'None'},...(view.sections??[]).filter(s=>!descendants.has(s.id)).map(s=>({value:s.id,label:s.title}))]} onChange={v=>setDraft({...draft,parentId:v||null})}/></label>
 <div className="action-grid">{(['x','y','width','height'] as const).map(k=><label key={k}>{k}<Input nativeInput type="number" value={draft[k]} onChange={e=>setDraft({...draft,[k]:Number(e.target.value)})}/></label>)}</div>
 <Button disabled={section.locked} onClick={()=>onCommand({type:'updateSection',id:section.id,patch:draft})}>Save section</Button>
 <Button variant="outline" onClick={()=>onCommand({type:'updateSection',id:section.id,patch:{locked:!section.locked}})}>{section.locked?'Unlock section':'Lock section'}</Button>
 </>}
 {confirm?<><p>Unwrap to keep the contents and transfer connections to one direct surviving member, or move them to Trash and archive affected connections.</p>
 <Button variant="outline" onClick={()=>onCommand({type:'deleteSection',id:section.id})}>Unwrap</Button>
 <Button variant="outline" onClick={()=>onCommand({type:'deleteSection',id:section.id,deleteContents:true,...(subtreeEdges.length?{inheritance:Object.fromEntries(subtreeEdges.map(e=>[e.id,null]))}:{})})}>{subtreeEdges.length?'Delete with contents and archive '+subtreeEdges.length+' connection(s)':'Delete with contents'}</Button>
 <Button variant="outline" onClick={onClose}>Cancel</Button></>:<Button variant="outline" disabled={section.locked} onClick={()=>setConfirm(true)}>Delete section…</Button>}
 </div>
}

export function SectionActions(props:Parameters<typeof SectionActionFields>[0]){
 return <ActionDialog label="Section actions" title={'Section · '+props.section.title} closeLabel="Close section actions" onClose={props.onClose}><SectionActionFields {...props}/></ActionDialog>
}
