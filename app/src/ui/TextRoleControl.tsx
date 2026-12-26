import {useState} from 'react'
import {ChevronDownIcon,SettingsIcon,TypeIcon} from 'lucide-react'
import {effectiveRole,richCodeConversion,specialKinds,type TextRole} from '../core/typography'
import {readStructured,structuredDocument} from '../core/structured'
import type {Placement} from '../core/types'
import type {Command} from '../core/commands'
import {ThreadDetailsControl} from './t3/ThreadDetailsControl'
import {Menu,MenuTrigger,MenuPopup,MenuItem} from './t3/menu'
import {Popover,PopoverTrigger,PopoverPopup} from './t3/popover'
import {THREAD_DETAILS_PANEL_SPLIT_GROUP_CLASS,THREAD_DETAILS_PANEL_SPLIT_SEPARATOR_CLASS} from './t3/threadDetailsPanelStyles'
import {SettingSelect} from './t3/SettingSelect'

const labels:Record<TextRole,string>={heading:'Heading',subheading:'Subheading',body:'Body copy',quotation:'Quotation',conclusion:'Conclusion',question:'Question',insight:'Insight',exception:'Exception',principle:'Principle',code:'Code'}
const languages=['auto','text','javascript','typescript','python','json','html','css','sql','bash','markdown','rust','go','java','cpp','swift']
export function TextRoleControl({placements,disabled,onCommand}:{placements:Placement[];disabled?:boolean;onCommand:(c:Command)=>void|boolean}){
 const [open,setOpen]=useState(false)
 const roles=placements.map(effectiveRole)
 if(!placements.length||roles.some(r=>!r))return null
 const current=roles.every(r=>r===roles[0])?roles[0]:null
 const special=!!current&&specialKinds.includes(current as typeof specialKinds[number]),single=placements.length===1?placements[0]:null
 const code=single&&readStructured(single.content)
 const assign=(role:TextRole)=>{
  if(disabled)return
  if(role==='code'&&placements.some(p=>!readStructured(p.content)&&richCodeConversion(p.content))&&!window.confirm('Convert to code? Inline formatting and workspace references will become plain text. The original revision remains available through Undo and history.'))return
  if(onCommand({type:'setTextRole',ids:placements.map(p=>p.id),assignment:{role}})!==false)setOpen(false)
 }
 const trigger=<Menu><MenuTrigger render={<ThreadDetailsControl aria-label="Text role" part={special&&single?'primary':'row'} disabled={disabled}/>}>
  <TypeIcon/><span className="truncate">{current?(special?'Special · ':'')+labels[current]:'Mixed text roles'}</span><ChevronDownIcon className="ml-auto size-3"/>
 </MenuTrigger><MenuPopup side="left" align="end" aria-label="Text roles">{(['heading','subheading','body'] as const).map(role=><MenuItem key={role} onClick={()=>assign(role)}>{labels[role]}</MenuItem>)}<div className="px-2 py-1 text-xs text-muted-foreground">Special</div>{specialKinds.map(role=><MenuItem key={role} onClick={()=>assign(role)}>{labels[role]}</MenuItem>)}</MenuPopup></Menu>
 if(!special||!single)return trigger
 return <div className={THREAD_DETAILS_PANEL_SPLIT_GROUP_CLASS}>{trigger}<span aria-hidden className={THREAD_DETAILS_PANEL_SPLIT_SEPARATOR_CLASS}/>
  <Popover open={open} onOpenChange={setOpen}><PopoverTrigger render={<ThreadDetailsControl part="secondary" aria-label="Special settings" disabled={disabled}/>}><SettingsIcon/></PopoverTrigger>
   <PopoverPopup aria-label="Special settings" width="sm" side="left" align="end"><div className="flex flex-col gap-2">
    <div className="text-xs text-muted-foreground">Special type</div>
    <div className="flex flex-wrap gap-1">{specialKinds.map(role=><button key={role} type="button" aria-pressed={current===role} className="secondary-button" onClick={()=>assign(role)}>{labels[role]}</button>)}</div>
    {code?.kind==='code'&&<><SettingSelect label="Code language" value={code.language} options={[...new Set([...languages,code.language])].map(value=>({value,label:value==='text'?'Plain text':value}))} onChange={language=>onCommand({type:'edit',id:single.id,content:structuredDocument({...code,language}),expectedRevisionId:single.revisionId})}/>
     <label><input type="checkbox" checked={code.wrap} onChange={e=>onCommand({type:'edit',id:single.id,content:structuredDocument({...code,wrap:e.target.checked}),expectedRevisionId:single.revisionId})}/> Wrap lines</label>
     <label><input type="checkbox" checked={code.numbers} onChange={e=>onCommand({type:'edit',id:single.id,content:structuredDocument({...code,numbers:e.target.checked}),expectedRevisionId:single.revisionId})}/> Line numbers</label></>}
   </div></PopoverPopup>
  </Popover>
 </div>
}
