import {Kbd,KbdGroup} from './t3/kbd'
import {Button} from './t3/button'
import {Command,CommandDialog,CommandDialogPopup,CommandInput,CommandList,CommandItem,CommandFooter,CommandPanel} from './t3/command'
import {SettingSelect} from './t3/SettingSelect'
import {useMemo,useState} from 'react'
import {Icon} from './Icon'
import {clickPanelOrigin,type PanelOrigin} from '../core/preferences'
import type {Workspace} from '../core/types'
export type PaletteItem={id:string;label:string;detail?:string;category?:string;workspaceIds?:string[];icon:string;disabled?:boolean;disabledReason?:string;action:(origin?:PanelOrigin)=>void}
export function CommandPalette({items,onClose,placeholder='Search commands and workspaces…',searchItems,workspaces}:{items:PaletteItem[];onClose:()=>void;placeholder?:string;searchItems?:(q:string)=>PaletteItem[];workspaces?:Workspace[]}){
 const [query,setQuery]=useState(''),[page,setPage]=useState(0),[category,setCategory]=useState('All'),[workspace,setWorkspace]=useState('')
 const material=useMemo(()=>query.trim()&&searchItems?searchItems(query):[],[query,searchItems])
 const all=[...items.filter(item=>query.toLowerCase().trim().split(/\s+/).every(term=>(item.label+' '+(item.detail??'')).toLowerCase().includes(term))),...material]
 const matches=all.filter(item=>(category==='All'||(item.category??'Commands')===category)&&(!workspace||item.workspaceIds?.includes(workspace))),pageCount=Math.max(1,Math.ceil(matches.length/40)),safePage=Math.min(page,pageCount-1),filtered=matches.slice(safePage*40,safePage*40+40)
 const highlight=(label:string)=>{const q=query.trim(),i=q?label.toLowerCase().indexOf(q.toLowerCase()):-1;return i<0?label:<>{label.slice(0,i)}<mark>{label.slice(i,i+q.length)}</mark>{label.slice(i+q.length)}</>}
 return <CommandDialog open onOpenChange={open=>{if(!open)onClose()}}>
  <CommandDialogPopup aria-label="Command palette" className="ll3nn-command-palette">
   <Command mode="none" items={filtered.map(item=>item.id)} value={query} onValueChange={v=>{setQuery(v);setPage(0)}}>
    <CommandInput placeholder={placeholder} aria-label={placeholder}/>
    {searchItems&&<div className="flex items-center gap-2 px-[var(--command-content-inset)] pb-2 text-xs text-muted-foreground"><SettingSelect label="Result category" value={category} onChange={v=>{setCategory(v);setPage(0)}} options={['All','Commands','Workspaces','Shared material','Drafts'].map(v=>({value:v,label:v}))}/>{workspaces&&<SettingSelect label="Filter workspace" value={workspace} onChange={v=>{setWorkspace(v);setPage(0)}} options={[{value:'',label:'All workspaces'},...workspaces.map(w=>({value:w.id,label:w.name}))]}/>}<span className="shrink-0">{matches.length} results</span></div>}
    <CommandPanel className="flex min-h-0 flex-1 flex-col"><CommandList className="min-h-0" scrollAreaClassName="min-h-0 flex-1">{!filtered.length?<p className="py-6 text-center text-sm text-muted-foreground">No results</p>:filtered.map(item=><CommandItem key={item.id} value={item.id} disabled={item.disabled} title={item.disabled?item.disabledReason:undefined} onClick={e=>{if(!item.disabled)item.action(clickPanelOrigin(e.detail))}}><Icon name={item.icon}/><span className="min-w-0 flex-1 truncate">{highlight(item.label)}</span>{item.detail&&<span className="max-w-[45%] truncate text-xs text-muted-foreground">{item.detail}</span>}</CommandItem>)}</CommandList></CommandPanel>
    {pageCount>1&&<div className="flex shrink-0 items-center justify-between px-[var(--command-content-inset)] py-1 text-xs text-muted-foreground"><Button size="xs" variant="ghost" disabled={safePage===0} onClick={()=>setPage(safePage-1)}>Previous</Button><span>{safePage+1} / {pageCount}</span><Button size="xs" variant="ghost" disabled={safePage+1===pageCount} onClick={()=>setPage(safePage+1)}>Next</Button></div>}
    <CommandFooter><span className="flex items-center gap-1"><KbdGroup><Kbd>↑</Kbd><Kbd>↓</Kbd></KbdGroup> Navigate</span><span className="flex items-center gap-1"><Kbd>↵</Kbd> Select</span><span className="flex items-center gap-1"><Kbd>esc</Kbd> Close</span></CommandFooter>
   </Command>
  </CommandDialogPopup>
 </CommandDialog>
}
