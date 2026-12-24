import {useState} from 'react'
import {defaultShortcuts,shortcutLabels,shortcutDisplay,updateShortcuts,type ShortcutId,type Shortcuts} from '../core/shortcuts'
import {Input} from './t3/input'
import {Button} from './t3/button'
import {Kbd} from './t3/kbd'
import {SettingsSection} from './t3/SettingsSection'
import {Dialog,DialogPopup,DialogHeader,DialogTitle,DialogDescription,DialogPanel,DialogFooter} from './t3/dialog'
import {Undo2Icon,SearchIcon,PencilIcon} from 'lucide-react'
export function ShortcutSettings({shortcuts,onChange,query=''}:{shortcuts:Shortcuts;onChange:(s:Shortcuts)=>void;query?:string}){
 const [filter,setFilter]=useState(''),[editing,setEditing]=useState<ShortcutId|null>(null),[draft,setDraft]=useState(''),[error,setError]=useState(''),[resetAll,setResetAll]=useState(false)
 const commit=(id:ShortcutId,value:string)=>{try{onChange(updateShortcuts(shortcuts,{[id]:value}));setEditing(null);setError('')}catch(e){setError(String(e))}}
 const terms=(query+' '+filter).toLowerCase().split(/\s+/).filter(Boolean)
 const ids=(Object.keys(shortcutLabels) as ShortcutId[]).filter(id=>terms.every(t=>(shortcutLabels[id]+' '+shortcuts[id]).toLowerCase().includes(t)))
 return <div className="flex min-w-0 flex-col gap-4">
 {!query&&<div className="flex items-center gap-2"><SearchIcon className="size-4 text-muted-foreground"/><Input aria-label="Search shortcuts" placeholder="Search keybindings" value={filter} onChange={e=>setFilter(e.target.value)}/><Button variant="outline" onClick={()=>setResetAll(true)}>Reset all</Button></div>}
 <SettingsSection title="Keybindings">{ids.map(id=><div key={id} className="group/settings-row flex min-w-0 items-center gap-3 px-4 py-2.5" data-slot="settings-row"><span className="min-w-0 flex-1 text-sm font-medium">{shortcutLabels[id]}</span><Button aria-label={'Edit '+shortcutLabels[id]+' shortcut'} size="sm" variant="ghost" onClick={()=>{setEditing(id);setDraft(shortcuts[id]);setError('')}}><Kbd variant="outline">{shortcutDisplay(shortcuts[id])||'Unassigned'}</Kbd><PencilIcon className="size-3 text-muted-foreground"/></Button><Button aria-label={'Reset '+shortcutLabels[id]+' shortcut'} size="icon-xs" variant="ghost-muted" disabled={shortcuts[id]===defaultShortcuts[id]} onClick={()=>commit(id,defaultShortcuts[id])}><Undo2Icon/></Button></div>)}{!ids.length&&<p className="p-4 text-sm text-muted-foreground">No matching keybindings.</p>}</SettingsSection>
 {error&&!editing&&<p role="alert" className="text-sm text-destructive">{error}</p>}
 <p className="text-xs text-muted-foreground">Canvas: F fits, +/− zoom, 0 resets zoom. Hold Space to pan or Z to zoom. Arrow keys select; Shift extends, Option nudges.</p>
 {editing&&<Dialog open onOpenChange={open=>{if(!open){setEditing(null);setError('')}}}><DialogPopup><DialogHeader><DialogTitle>Edit keybinding</DialogTitle><DialogDescription>{shortcutLabels[editing]}. Enter a shortcut using Command, Shift or Alt, or leave blank to disable.</DialogDescription></DialogHeader><DialogPanel><Input aria-label="Shortcut" value={draft} onChange={e=>setDraft(e.target.value)} onKeyDown={e=>{if(e.metaKey||e.ctrlKey){if(['Meta','Control','Shift','Alt'].includes(e.key))return;e.preventDefault();e.stopPropagation();setDraft(['Mod',...(e.altKey?['Alt']:[]),...(e.shiftKey?['Shift']:[]),e.key.length===1?e.key.toUpperCase():e.key].join('+'))}else if(e.key==='Enter')commit(editing,draft)}}/>{error&&<p role="alert" className="text-sm text-destructive">{error}</p>}</DialogPanel><DialogFooter><Button variant="outline" onClick={()=>setEditing(null)}>Cancel</Button><Button onClick={()=>commit(editing,draft)}>Save</Button></DialogFooter></DialogPopup></Dialog>}
 {resetAll&&<Dialog open onOpenChange={open=>{if(!open)setResetAll(false)}}><DialogPopup><DialogHeader><DialogTitle>Reset all keybindings?</DialogTitle><DialogDescription>All custom shortcuts will return to their defaults.</DialogDescription></DialogHeader><DialogFooter><Button variant="outline" onClick={()=>setResetAll(false)}>Cancel</Button><Button onClick={()=>{onChange({...defaultShortcuts});setResetAll(false);setError('')}}>Reset all</Button></DialogFooter></DialogPopup></Dialog>}
 </div>
}
