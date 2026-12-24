import {SidebarMenuButton} from './t3/sidebar-menu-button'
import {SettingSelect} from './t3/SettingSelect'
import {SettingsGroup} from './t3/SettingsGroup'
import {Switch} from './t3/switch'
import {Input} from './t3/input'
import {DesignGallery} from './t3/DesignGallery'
import {ChromeButton} from './t3/controls'
import {KnowledgeSettings} from './KnowledgeSettings'
import {AgentSettings} from './AgentPanel'
import {useEffect,useRef,useState,type ReactNode} from 'react'
import type {Theme,UISettings} from '../core/commands'
import {defaultUISettings,interfaceSizes,canvasSizes,codeSizes,appZooms,gridSpacings} from '../core/preferences'
import {Icon} from './Icon'
import {ShortcutSettings} from './ShortcutSettings'
import {LibrarySettings} from './LibrarySettings'
type Category='General'|'Appearance'|'Typography'|'Canvas and interaction'|'Keyboard shortcuts'|'Agents and permissions'|'GitHub synchronisation'|'Storage and recovery'|'Advanced'|'Design system'
const categories:readonly [Category,string][]=[['General','settings'],['Appearance','palette'],['Typography','text'],['Canvas and interaction','canvas'],['Keyboard shortcuts','keyboard'],['Agents and permissions','inbox'],['GitHub synchronisation','link'],['Storage and recovery','inbox'],['Advanced','settings'],['Design system','palette']]
type Row={category:Category;title:string;description:string;control:ReactNode;reset?:()=>void;changed?:boolean}
function SettingRow({row}:{row:Row}){
 return <div data-slot="settings-row" tabIndex={-1} className="group/settings-row @container/settings-row rounded-xl px-3 sm:px-4 py-3"><div className="flex flex-col gap-3 @min-[32rem]/settings-row:grid @min-[32rem]/settings-row:grid-cols-[minmax(0,1fr)_auto] @min-[32rem]/settings-row:items-center @min-[32rem]/settings-row:gap-8"><div className="min-w-0 flex-1 space-y-1"><div className="flex min-h-5 items-center gap-1.5"><h3 className="min-w-0 text-sm font-medium text-foreground">{row.title}</h3>{row.reset&&<ChromeButton variant="ghost-muted" size="icon-micro" className="disabled:opacity-0" disabled={!row.changed} title="Reset to default" aria-label={'Reset '+row.title} onClick={row.reset}><Icon name="undo" size={14}/></ChromeButton>}</div><p className="max-w-2xl text-pretty text-xs leading-normal text-muted-foreground">{row.description}</p></div><div className="flex w-full min-w-0 shrink-0 items-center gap-2 @min-[32rem]/settings-row:w-auto @min-[32rem]/settings-row:justify-end @min-[32rem]/settings-row:[&_[data-slot=select-trigger]]:min-w-40">{row.control}</div></div></div>
}
export function Settings({theme,ui,onUI,onTheme,onClose,onSwitch}:{theme:Theme;ui:UISettings;onUI:(patch:Partial<UISettings>)=>void;onTheme:(t:Theme)=>void;onClose:()=>void;onSwitch:()=>void}){
 const [tab,setTab]=useState<Category>('Appearance'),[query,setQuery]=useState('')
 const focus=useRef<HTMLButtonElement>(null);useEffect(()=>{focus.current?.focus()},[])
 const row=<K extends keyof UISettings,>(category:Category,key:K,title:string,description:string,control:ReactNode):Row=>({category,title,description,control,changed:ui[key]!==defaultUISettings[key],reset:()=>onUI({[key]:defaultUISettings[key]})})
 const select=<K extends keyof UISettings,>(key:K,title:string,options:readonly (string|number)[],suffix='')=><SettingSelect label={title} value={String(ui[key])} options={options.map(n=>({value:String(n),label:String(n)+suffix}))} onChange={value=>onUI({[key]:typeof ui[key]==='number'?Number(value):value})}/>
 const toggle=(key:'gridVisible'|'justify'|'reducedMotion'|'gridSnap'|'syncReminders',title:string)=><Switch aria-label={title} checked={ui[key]} onCheckedChange={checked=>onUI({[key]:checked})}/>
 const rows:Row[]=[
  {category:'General',title:'Local library',description:'Your work is stored on this Mac. Approval and integrity safeguards do not depend on appearance settings.',control:<ChromeButton className="secondary-button" onClick={()=>setTab('Storage and recovery')}>Storage</ChromeButton>},
  {category:'Appearance',title:'Theme',description:'Choose how ll3nn looks on this Mac.',changed:theme!=='system',reset:()=>onTheme('system'),control:<SettingSelect label="Theme" value={theme} onChange={v=>onTheme(v as Theme)} options={[{value:"system",label:"System"},{value:"light",label:"Light"},{value:"dark",label:"Dark"}]}/>},
  row('Appearance','appZoom','App zoom','Scale the interface without changing the workspace camera.',select('appZoom','App zoom',appZooms,'%')),
  {category:'Appearance',title:'Fullscreen',description:'Expand or restore the window without rearranging content.',control:<ChromeButton className="secondary-button" onClick={()=>{void window.ll3nn.toggleFullscreen();onClose()}}>Toggle fullscreen</ChromeButton>},
  row('Appearance','reducedMotion','Reduce motion','Reduce non-essential animation in the interface.',toggle('reducedMotion','Reduce motion')),
  row('Typography','fontSize','Interface size','SF Pro · controls, labels and navigation.',select('fontSize','Interface size',interfaceSizes,'px')),
  row('Typography','canvasFontSize','Canvas text size','SF Pro · default size of workspace writing.',select('canvasFontSize','Canvas text size',canvasSizes,'px')),
  row('Typography','codeFontSize','Code size','Menlo · code and technical output.',select('codeFontSize','Code size',codeSizes,'px')),
  row('Typography','justify','Justify prose','Justify suitable paragraphs; headings, lists and narrow boxes remain naturally aligned.',toggle('justify','Justify prose')),
  row('Canvas and interaction','initialTextWidth','Maximum initial text width','Auto-width text wraps at this world-space width.',<Input type="number" min={240} max={1000} value={ui.initialTextWidth} onChange={e=>onUI({initialTextWidth:Number(e.target.value)})} aria-label="Maximum initial text width"/>),
  row('Canvas and interaction','snapMode','Alignment snapping','Attract edges, centers and equal spacing near alignment; hold Option to bypass.',select('snapMode','Alignment snapping',['off','subtle','standard','strong'])),
  row('Canvas and interaction','gridSnap','Rigid grid snapping','Snap independently to the world grid.',toggle('gridSnap','Rigid grid snapping')),
  row('Canvas and interaction','gridVisible','Show grid','Show or hide the dot grid independently of snapping.',toggle('gridVisible','Show grid')),
  row('Canvas and interaction','gridSpacing','Grid spacing','Set world-space spacing between dots.',select('gridSpacing','Grid spacing',gridSpacings,'px')),
  row('Canvas and interaction','grid','Grid intensity','Adjust visibility without changing the workspace camera.',<input type="range" min={0} max={1} step={.05} value={ui.grid} onChange={e=>onUI({grid:Number(e.target.value)})} aria-label="Grid intensity"/>),
  {category:'Agents and permissions',title:'Agent access',description:'Start the local host and create scoped, revocable capabilities.',control:<ChromeButton onClick={()=>{setQuery('');setTab('Agents and permissions')}}>Manage</ChromeButton>},
  {category:'GitHub synchronisation',title:'Knowledge sync',description:'Encrypted personal knowledge uploads require explicit Sync Now. No automatic upload.',control:<ChromeButton onClick={()=>{setQuery('');setTab('GitHub synchronisation')}}>Manage</ChromeButton>},
  {category:'Advanced',title:'Application',description:'Offline local-first storage. Construction candidate; not a certified release.',control:<span className="muted">ll3nn</span>},
 ]
 const terms=query.trim().toLowerCase().split(/\s+/).filter(Boolean),matches=rows.filter(r=>terms.every(t=>(r.category+' '+r.title+' '+r.description).toLowerCase().includes(t)))
 const shown=terms.length?matches:rows.filter(r=>r.category===tab)
 return <div className="overlay" onMouseDown={e=>{if(e.target===e.currentTarget)onClose()}}>
  <section className="settings-dialog" role="dialog" aria-modal="true" aria-label="Settings">
   <header className="modal-header"><strong><span className="muted">Settings</span> / {terms.length?'Search results':tab}</strong><ChromeButton ref={focus} className="icon-button" aria-label="Close settings" onClick={onClose}><Icon name="x"/></ChromeButton></header>
   <div className="settings-body">
    <nav data-app-sidebar className="settings-nav" aria-label="Settings categories"><div className="settings-search"><Icon name="search"/><Input unstyled aria-label="Search settings" placeholder="Search settings" value={query} onChange={e=>setQuery(e.target.value)}/>{query&&<ChromeButton className="icon-button" aria-label="Clear search" onClick={()=>setQuery('')}><Icon name="x"/></ChromeButton>}</div>{categories.map(([name,icon])=><SidebarMenuButton key={name} isActive={!query&&tab===name} aria-label={name} aria-current={!query&&tab===name?'page':undefined} className={!query&&tab===name?'active':''} onClick={()=>{setQuery('');setTab(name)}}><Icon name={icon}/><span>{name}</span></SidebarMenuButton>)}</nav>
    <main className="settings-content"><h2>{terms.length?'Search results':tab}</h2>{!terms.length&&tab==='Design system'?<DesignGallery/>:!terms.length&&tab==='GitHub synchronisation'?<KnowledgeSettings onSwitch={onSwitch} reminders={ui.syncReminders} onReminders={syncReminders=>onUI({syncReminders})}/>:!terms.length&&tab==='Agents and permissions'?<AgentSettings/>:!terms.length&&tab==='Storage and recovery'?<LibrarySettings onSwitch={onSwitch}/>:!terms.length&&tab==='Keyboard shortcuts'?<ShortcutSettings shortcuts={ui.shortcuts} onChange={shortcuts=>onUI({shortcuts})}/>:shown.length?<SettingsGroup>{shown.map(r=><SettingRow key={r.title} row={r}/>)}</SettingsGroup>:<p className="muted">No matching settings.</p>}</main>
   </div>
  </section>
 </div>
}
