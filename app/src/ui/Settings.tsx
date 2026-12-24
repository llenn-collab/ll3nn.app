import {KnowledgeSettings} from './KnowledgeSettings'
import {AgentSettings} from './AgentPanel'
import {useEffect,useRef,useState,type ReactNode} from 'react'
import type {Theme,UISettings} from '../core/commands'
import {defaultUISettings,interfaceSizes,canvasSizes,codeSizes,appZooms,gridSpacings} from '../core/preferences'
import {Icon} from './Icon'
import {ShortcutSettings} from './ShortcutSettings'
import {LibrarySettings} from './LibrarySettings'
type Category='General'|'Appearance'|'Typography'|'Canvas and interaction'|'Keyboard shortcuts'|'Agents and permissions'|'GitHub synchronisation'|'Storage and recovery'|'Advanced'
const categories:readonly [Category,string][]=[['General','settings'],['Appearance','palette'],['Typography','text'],['Canvas and interaction','canvas'],['Keyboard shortcuts','keyboard'],['Agents and permissions','inbox'],['GitHub synchronisation','link'],['Storage and recovery','inbox'],['Advanced','settings']]
type Row={category:Category;title:string;description:string;control:ReactNode;reset?:()=>void;changed?:boolean}
function SettingRow({row}:{row:Row}){
 return <div className="settings-row" data-slot="settings-row"><div><strong>{row.title}</strong><p>{row.description}</p></div><div className="setting-controls">{row.reset&&<button className="icon-button setting-reset" disabled={!row.changed} title="Reset to default" aria-label={'Reset '+row.title} onClick={row.reset}><Icon name="undo" size={14}/></button>}{row.control}</div></div>
}
export function Settings({theme,ui,onUI,onTheme,onClose,onSwitch}:{theme:Theme;ui:UISettings;onUI:(patch:Partial<UISettings>)=>void;onTheme:(t:Theme)=>void;onClose:()=>void;onSwitch:()=>void}){
 const [tab,setTab]=useState<Category>('Appearance'),[query,setQuery]=useState('')
 const focus=useRef<HTMLButtonElement>(null);useEffect(()=>{focus.current?.focus()},[])
 const row=<K extends keyof UISettings,>(category:Category,key:K,title:string,description:string,control:ReactNode):Row=>({category,title,description,control,changed:ui[key]!==defaultUISettings[key],reset:()=>onUI({[key]:defaultUISettings[key]})})
 const select=<K extends keyof UISettings,>(key:K,title:string,options:readonly (string|number)[],suffix='')=><select aria-label={title} value={String(ui[key])} onChange={e=>onUI({[key]:typeof ui[key]==='number'?Number(e.target.value):e.target.value})}>{options.map(n=><option key={n} value={n}>{n}{suffix}</option>)}</select>
 const toggle=(key:'gridVisible'|'justify'|'reducedMotion'|'gridSnap'|'syncReminders',title:string)=><button type="button" className="setting-switch" role="switch" aria-label={title} aria-checked={ui[key]} onClick={()=>onUI({[key]:!ui[key]})}><span/></button>
 const rows:Row[]=[
  {category:'General',title:'Local library',description:'Your work is stored on this Mac. Approval and integrity safeguards do not depend on appearance settings.',control:<button className="secondary-button" onClick={()=>setTab('Storage and recovery')}>Storage</button>},
  {category:'Appearance',title:'Theme',description:'Choose how ll3nn looks on this Mac.',changed:theme!=='system',reset:()=>onTheme('system'),control:<select value={theme} onChange={e=>onTheme(e.target.value as Theme)} aria-label="Theme"><option value="system">System</option><option value="light">Light</option><option value="dark">Dark</option></select>},
  row('Appearance','appZoom','App zoom','Scale the interface without changing the workspace camera.',select('appZoom','App zoom',appZooms,'%')),
  {category:'Appearance',title:'Fullscreen',description:'Expand or restore the window without rearranging content.',control:<button className="secondary-button" onClick={()=>{void window.ll3nn.toggleFullscreen();onClose()}}>Toggle fullscreen</button>},
  row('Appearance','reducedMotion','Reduce motion','Reduce non-essential animation in the interface.',toggle('reducedMotion','Reduce motion')),
  row('Typography','fontSize','Interface size','SF Pro · controls, labels and navigation.',select('fontSize','Interface size',interfaceSizes,'px')),
  row('Typography','canvasFontSize','Canvas text size','SF Pro · default size of workspace writing.',select('canvasFontSize','Canvas text size',canvasSizes,'px')),
  row('Typography','codeFontSize','Code size','Menlo · code and technical output.',select('codeFontSize','Code size',codeSizes,'px')),
  row('Typography','justify','Justify prose','Justify suitable paragraphs; headings, lists and narrow boxes remain naturally aligned.',toggle('justify','Justify prose')),
  row('Canvas and interaction','initialTextWidth','Maximum initial text width','Auto-width text wraps at this world-space width.',<input type="number" min={240} max={1000} value={ui.initialTextWidth} onChange={e=>onUI({initialTextWidth:Number(e.target.value)})} aria-label="Maximum initial text width"/>),
  row('Canvas and interaction','snapMode','Alignment snapping','Attract edges, centers and equal spacing near alignment; hold Option to bypass.',select('snapMode','Alignment snapping',['off','subtle','standard','strong'])),
  row('Canvas and interaction','gridSnap','Rigid grid snapping','Snap independently to the world grid.',toggle('gridSnap','Rigid grid snapping')),
  row('Canvas and interaction','gridVisible','Show grid','Show or hide the dot grid independently of snapping.',toggle('gridVisible','Show grid')),
  row('Canvas and interaction','gridSpacing','Grid spacing','Set world-space spacing between dots.',select('gridSpacing','Grid spacing',gridSpacings,'px')),
  row('Canvas and interaction','grid','Grid intensity','Adjust visibility without changing the workspace camera.',<input type="range" min={0} max={1} step={.05} value={ui.grid} onChange={e=>onUI({grid:Number(e.target.value)})} aria-label="Grid intensity"/>),
  {category:'Agents and permissions',title:'Agent access',description:'Start the local host and create scoped, revocable capabilities.',control:<button onClick={()=>{setQuery('');setTab('Agents and permissions')}}>Manage</button>},
  {category:'GitHub synchronisation',title:'Knowledge sync',description:'Encrypted personal knowledge uploads require explicit Sync Now. No automatic upload.',control:<button onClick={()=>{setQuery('');setTab('GitHub synchronisation')}}>Manage</button>},
  {category:'Advanced',title:'Application',description:'Offline local-first storage. Construction candidate; not a certified release.',control:<span className="muted">ll3nn</span>},
 ]
 const terms=query.trim().toLowerCase().split(/\s+/).filter(Boolean),matches=rows.filter(r=>terms.every(t=>(r.category+' '+r.title+' '+r.description).toLowerCase().includes(t)))
 const shown=terms.length?matches:rows.filter(r=>r.category===tab)
 return <div className="overlay" onMouseDown={e=>{if(e.target===e.currentTarget)onClose()}}>
  <section className="settings-dialog" role="dialog" aria-modal="true" aria-label="Settings">
   <header className="modal-header"><strong><span className="muted">Settings</span> / {terms.length?'Search results':tab}</strong><button ref={focus} className="icon-button" aria-label="Close settings" onClick={onClose}><Icon name="x"/></button></header>
   <div className="settings-body">
    <nav className="settings-nav" aria-label="Settings categories"><div className="settings-search"><Icon name="search"/><input aria-label="Search settings" placeholder="Search settings" value={query} onChange={e=>setQuery(e.target.value)}/>{query&&<button className="icon-button" aria-label="Clear search" onClick={()=>setQuery('')}><Icon name="x"/></button>}</div>{categories.map(([name,icon])=><button key={name} aria-label={name} aria-current={!query&&tab===name?'page':undefined} className={!query&&tab===name?'active':''} onClick={()=>{setQuery('');setTab(name)}}><Icon name={icon}/><span>{name}</span></button>)}</nav>
    <main className="settings-content"><h2>{terms.length?'Search results':tab}</h2>{!terms.length&&tab==='GitHub synchronisation'?<KnowledgeSettings onSwitch={onSwitch} reminders={ui.syncReminders} onReminders={syncReminders=>onUI({syncReminders})}/>:!terms.length&&tab==='Agents and permissions'?<AgentSettings/>:!terms.length&&tab==='Storage and recovery'?<LibrarySettings onSwitch={onSwitch}/>:!terms.length&&tab==='Keyboard shortcuts'?<ShortcutSettings shortcuts={ui.shortcuts} onChange={shortcuts=>onUI({shortcuts})}/>:shown.length?<div className="settings-group" data-slot="settings-group">{shown.map(r=><SettingRow key={r.title} row={r}/>)}</div>:<p className="muted">No matching settings.</p>}</main>
   </div>
  </section>
 </div>
}
