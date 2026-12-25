import {useState,type KeyboardEvent} from 'react'
import {defaultShortcuts,shortcutLabels,shortcutDisplay,updateShortcuts,normalizeShortcut,type ShortcutId,type Shortcuts} from '../core/shortcuts'
import {Input} from './t3/input'
import {Button} from './t3/button'
import {Kbd,KbdGroup} from './t3/kbd'
import {SettingsSection} from './t3/SettingsSection'
import {SettingSelect} from './t3/SettingSelect'
import {Menu,MenuTrigger,MenuPopup,MenuItem} from './t3/menu'
import {EllipsisIcon,SearchIcon,PlusIcon,XIcon} from 'lucide-react'
const groups:ReadonlyArray<{title:string;ids:ShortcutId[]}>= [
 {title:'Navigation',ids:['search','settings','details','review','recovery','focus']},
 {title:'Workspaces',ids:['newWorkspace','pull','push']},
 {title:'Canvas',ids:['newText','newTable','newChecklist','newCode','group','ungroup','duplicate','connect','lock','trash']},
 {title:'Editing',ids:['undo','redo']}
]
function KeybindingPill({chord}:{chord:string}){
 return <KbdGroup>{chord.split('+').filter(Boolean).map((part,i)=><Kbd key={i}>{shortcutDisplay(part+'+').replace(/\+$/,'')}</Kbd>)}</KbdGroup>
}
export function ShortcutSettings({shortcuts,onChange,query=''}:{shortcuts:Shortcuts;onChange:(s:Shortcuts)=>void;query?:string}){
 const [filter,setFilter]=useState(''),[editing,setEditing]=useState<ShortcutId|null>(null),[draft,setDraft]=useState(''),[recording,setRecording]=useState(false),[adding,setAdding]=useState(false),[error,setError]=useState('')
 const clear=()=>{setEditing(null);setRecording(false);setAdding(false);setDraft('');setError('')}
 const start=(id:ShortcutId)=>{setEditing(id);setDraft('');setRecording(true);setError('')}
 const commit=(id:ShortcutId,value:string)=>{try{onChange(updateShortcuts(shortcuts,{[id]:value}));clear()}catch(e){setError(String(e))}}
 const capture=(e:KeyboardEvent<HTMLInputElement>,id:ShortcutId)=>{
  e.preventDefault();e.stopPropagation()
  if(e.key==='Escape'&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&!e.shiftKey){clear();return}
  if(e.key==='Enter'&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&!e.shiftKey){if(draft)commit(id,draft);return}
  if(['Meta','Control','Shift','Alt'].includes(e.key))return
  try{setDraft(normalizeShortcut([...(e.metaKey||e.ctrlKey?['Mod']:[]),...(e.altKey?['Alt']:[]),...(e.shiftKey?['Shift']:[]),e.key.length===1?e.key.toUpperCase():e.key].join('+')));setRecording(false);setError('')}catch(err){setError(String(err))}
 }
 const terms=(query+' '+filter).toLowerCase().split(/\s+/).filter(Boolean)
 const matches=(id:ShortcutId)=>terms.every(t=>(shortcutLabels[id]+' '+shortcuts[id]).toLowerCase().includes(t))
 const editor=(id:ShortcutId)=><div className="flex flex-wrap items-center justify-end gap-1.5">{draft&&<Button size="sm" onClick={()=>commit(id,draft)}>Save</Button>}<Input data-keybinding-capture="" autoFocus aria-label={'Keybinding for '+shortcutLabels[id]} placeholder="Press shortcut" value={recording?'':draft?shortcutDisplay(draft):''} onFocus={()=>setRecording(true)} onBlur={()=>setRecording(false)} onKeyDown={e=>capture(e,id)} onChange={()=>{}} size="sm" font="mono" className="w-44"/><Button variant="ghost-muted" size="icon-xs" aria-label="Cancel keybinding edit" onClick={clear}><XIcon/></Button></div>
 return <div className="flex min-w-0 flex-col gap-8">
 {!query&&<SettingsSection title="Keybindings"><div className="flex flex-wrap items-center gap-2 px-3 py-3 sm:px-4"><div className="relative min-w-0 flex-1"><SearchIcon className="pointer-events-none absolute left-2 top-2 z-10 size-4 text-muted-foreground"/><Input aria-label="Search shortcuts" placeholder="Search keybindings" value={filter} onChange={e=>setFilter(e.target.value)} className="[&_input]:pl-8"/></div><Button variant="outline" onClick={()=>{clear();setAdding(true)}} disabled={adding}><PlusIcon/>Add keybinding</Button></div></SettingsSection>}
 {terms.every(t=>'developer mode mod+shift+d'.includes(t))&&<SettingsSection title="Developer mode"><div className="flex items-center justify-between gap-2 px-3 py-3 sm:px-4">Freeze interface for local annotations<KeybindingPill chord="Mod+Shift+D"/></div></SettingsSection>}
 {adding&&<SettingsSection title="Add keybinding"><div className="flex flex-wrap items-center justify-between gap-2 p-3"><SettingSelect label="Command" value={editing??''} options={[{value:'',label:'Select command'},...(Object.keys(shortcutLabels) as ShortcutId[]).map(id=>({value:id,label:shortcutLabels[id]}))]} onChange={v=>{if(v)start(v as ShortcutId)}}/>{editing?editor(editing):<Button variant="ghost" onClick={clear}>Cancel</Button>}</div></SettingsSection>}
 {groups.map(group=>{const ids=group.ids.filter(matches);return ids.length?<SettingsSection title={group.title} key={group.title}>{ids.map(id=><div key={id} className="group/row flex flex-wrap min-w-0 items-center justify-between gap-3 px-3 py-3 sm:px-4" data-slot="settings-row"><div className="min-w-0 flex-1"><span className="text-sm font-medium">{shortcutLabels[id]}</span><div className="flex h-6 items-center gap-1.5 text-xs text-muted-foreground">{shortcuts[id]?<>When <code className="text-2xs">{['undo','redo'].includes(id)?'workspace or editor':id==='search'||id==='settings'?'Always':'workspace focused'}</code></>:'No keyboard shortcut assigned.'}</div></div><div className="flex flex-wrap items-center justify-end gap-1.5"><span className="flex items-center opacity-0 transition-opacity group-focus-within/row:opacity-100 group-hover/row:opacity-100 has-data-popup-open:opacity-100 pointer-coarse:opacity-100"><Menu><MenuTrigger render={<Button variant="ghost-muted" size="icon-sm" aria-label={'Actions for '+shortcutLabels[id]}/>}><EllipsisIcon className="size-3.5"/></MenuTrigger><MenuPopup align="end">{shortcuts[id]!==defaultShortcuts[id]&&<MenuItem onClick={()=>commit(id,defaultShortcuts[id])}>Reset to default</MenuItem>}{shortcuts[id]&&<MenuItem variant="destructive" onClick={()=>commit(id,'')}>Unassign</MenuItem>}</MenuPopup></Menu></span>{!adding&&editing===id?editor(id):<button type="button" aria-label={'Edit '+shortcutLabels[id]+' shortcut'} onClick={()=>{setAdding(false);start(id)}} className="inline-flex h-8 cursor-pointer items-center rounded-md border border-transparent px-1.5 sm:h-7 outline-none transition-colors hover:border-border/70 hover:bg-accent focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-inset focus-visible:ring-ring/24">{shortcuts[id]?<KeybindingPill chord={shortcuts[id]}/>:<span className="text-sm text-muted-foreground">Unassigned</span>}</button>}</div>{!adding&&editing===id&&error&&<p role="alert" className="w-full text-xs text-destructive">{error}</p>}</div>)}</SettingsSection>:null})}
 {adding&&error&&<p role="alert" className="text-xs text-destructive">{error}</p>}
 {!Object.keys(shortcutLabels).some(id=>matches(id as ShortcutId))&&<p className="py-8 text-center text-sm text-muted-foreground">No matching keybindings.</p>}
 <p className="text-xs text-muted-foreground">Canvas: F fits, +/− zoom, 0 resets zoom. Hold Space to pan or Z to zoom. Arrow keys select; Shift extends, Option nudges.</p>
 </div>
}
