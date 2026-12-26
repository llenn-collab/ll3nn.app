import {SidebarMenuButton} from './t3/sidebar-menu-button'
import {SettingSelect} from './t3/SettingSelect'
import {SettingSlider} from './t3/SettingsFields'
import {Switch} from './t3/switch'
import {Input} from './t3/input'
import {AppearanceModeTiles} from './t3/AppearanceModeTiles'
import {SettingsRouteModal} from './t3/SettingsRouteModal'
import {SettingsSection} from './t3/SettingsSection'
import {WorkspacePageContainer} from './t3/WorkspacePageContainer'
import {SidebarContent,SidebarGroup,SidebarMenu,SidebarMenuItem,SidebarInput} from './t3/sidebar-layout'
import {Settings2Icon,PaletteIcon,TypeIcon,PanelsTopLeftIcon,KeyboardIcon,BotIcon,Link2Icon,ArchiveIcon,InfoIcon,SearchIcon,XIcon,RulerIcon} from 'lucide-react'
import {shortcutLabels} from '../core/shortcuts'
import {Kbd} from './t3/kbd'
import {ChromeButton} from './t3/controls'
import {KnowledgeSettings} from './KnowledgeSettings'
import {AgentSettings} from './AgentPanel'
import {useEffect,useRef,useState,type ReactNode} from 'react'
import type {Theme,UISettings} from '../core/commands'
import {defaultUISettings,interfaceSizes,canvasSizes,codeSizes,appZooms,gridSpacings,resetFibonacciSettings} from '../core/preferences'
import {FIBONACCI_SEQUENCE,reflowStrategies} from '../core/spatialGrammar'
import {Icon} from './Icon'
import {ShortcutSettings} from './ShortcutSettings'
import {LibrarySettings} from './LibrarySettings'
export type Category='General'|'Appearance'|'Typography'|'Canvas and interaction'|'Fibonacci spacing'|'Keyboard shortcuts'|'Agents and permissions'|'GitHub synchronisation'|'Storage and recovery'|'Advanced'
const groups=[
 {heading:'Preferences',hidden:true,items:[['General',Settings2Icon],['Appearance',PaletteIcon],['Typography',TypeIcon],['Canvas and interaction',PanelsTopLeftIcon],['Fibonacci spacing',RulerIcon],['Keyboard shortcuts',KeyboardIcon]]},
 {heading:'Agents',items:[['Agents and permissions',BotIcon]]},
 {heading:'Connections',items:[['GitHub synchronisation',Link2Icon]]},
 {heading:'More',hidden:true,items:[['Storage and recovery',ArchiveIcon],['Advanced',InfoIcon]]}
] as const
type Row={category:Category;title:string;description:string;control:ReactNode;reset?:()=>void;changed?:boolean}
function SettingRow({row}:{row:Row}){
 return <div data-slot="settings-row" tabIndex={-1} className="group/settings-row @container/settings-row rounded-xl px-3 sm:px-4 py-3"><div className="flex flex-col gap-3 @min-[32rem]/settings-row:grid @min-[32rem]/settings-row:grid-cols-[minmax(0,1fr)_auto] @min-[32rem]/settings-row:items-center @min-[32rem]/settings-row:gap-8"><div className="min-w-0 flex-1 space-y-1"><div className="flex min-h-5 items-center gap-1.5"><h3 className="min-w-0 text-sm font-medium text-foreground">{row.title}</h3>{row.reset&&<ChromeButton variant="ghost-muted" size="icon-micro" className="disabled:opacity-0" disabled={!row.changed} title="Reset to default" aria-label={'Reset '+row.title} onClick={row.reset}><Icon name="undo" size={14}/></ChromeButton>}</div><p className="max-w-2xl text-pretty text-xs leading-normal text-muted-foreground">{row.description}</p></div><div className="flex w-full min-w-0 shrink-0 items-center gap-2 @min-[32rem]/settings-row:w-auto @min-[32rem]/settings-row:justify-end @min-[32rem]/settings-row:[&_[data-slot=select-trigger]]:min-w-40">{row.control}</div></div></div>
}
export function Settings({initialTab,theme,ui,onUI,onTheme,onClose,onSwitch,onNormalize}:{initialTab?:Category;theme:Theme;ui:UISettings;onUI:(patch:Partial<UISettings>)=>void;onTheme:(t:Theme)=>void;onClose:()=>void;onSwitch:()=>void;onNormalize?:()=>void}){
 const [tab,setTab]=useState<Category>(initialTab??'Appearance'),[query,setQuery]=useState('')
 const [compactSearch,setCompactSearch]=useState(false);const search=useRef<HTMLInputElement>(null);const page=useRef<HTMLElement>(null);useEffect(()=>{page.current?.scrollTo?.({top:0})},[tab,query])
 const row=<K extends keyof UISettings,>(category:Category,key:K,title:string,description:string,control:ReactNode):Row=>({category,title,description,control,changed:ui[key]!==defaultUISettings[key],reset:()=>onUI({[key]:defaultUISettings[key]})})
 const select=<K extends keyof UISettings,>(key:K,title:string,options:readonly (string|number)[],suffix='')=><SettingSelect label={title} value={String(ui[key])} options={options.map(n=>({value:String(n),label:String(n)+suffix}))} onChange={value=>onUI({[key]:typeof ui[key]==='number'?Number(value):value})}/>
 const toggle=(key:'gridVisible'|'justify'|'reducedMotion'|'gridSnap'|'syncReminders'|'fibonacciSpacing'|'showMeasurements'|'autoTextWidth'|'columnWidthInheritance'|'rowHeightAdaptation'|'manualWidthPrecedence'|'readabilityOptimization'|'developerEnabled',title:string)=><Switch aria-label={title} checked={ui[key]} onCheckedChange={checked=>onUI({[key]:checked})}/>
 const rows:Row[]=[
  {category:'General',title:'Local library',description:'Your work is stored on this Mac. Approval and integrity safeguards do not depend on appearance settings.',control:<ChromeButton className="secondary-button" onClick={()=>navigate('Storage and recovery')}>Storage</ChromeButton>},
  {category:'Appearance',title:'Color scheme',description:'Choose how ll3nn looks on this Mac.',control:<AppearanceModeTiles appearanceMode={theme} setMode={onTheme}/>},
  row('Appearance','appearanceContrast','Contrast','Adjust the contrast of colors and borders across the interface.',<SettingSlider label="Contrast" min={50} max={200} value={ui.appearanceContrast} onChange={appearanceContrast=>onUI({appearanceContrast})}/>),
  row('Appearance','glassOpacity','Glass opacity','Higher values make menus and dialogs more solid.',<SettingSlider label="Glass opacity" min={40} max={100} value={ui.glassOpacity} onChange={glassOpacity=>onUI({glassOpacity})}/>),
  row('Appearance','appZoom','App zoom','Scale the interface without changing the workspace camera.',select('appZoom','App zoom',appZooms,'%')),
  row('Appearance','reducedMotion','Reduce motion','Reduce non-essential animation in the interface.',toggle('reducedMotion','Reduce motion')),
  row('Typography','fontSize','Interface size','SF Pro · controls, labels and navigation.',select('fontSize','Interface size',interfaceSizes,'px')),
  row('Typography','canvasFontSize','Canvas text size','SF Pro · default size of workspace writing.',select('canvasFontSize','Canvas text size',canvasSizes,'px')),
  row('Typography','codeFontSize','Code size','Menlo · code and technical output.',select('codeFontSize','Code size',codeSizes,'px')),
  row('Typography','justify','Justify prose','Justify suitable paragraphs; headings, lists and narrow boxes remain naturally aligned.',toggle('justify','Justify prose')),
  row('Canvas and interaction','autoTextWidth','Automatic text width','New prose inherits its visual column and grows with the content. There is no fixed maximum width; manual widths remain unchanged.',toggle('autoTextWidth','Automatic text width')),
  row('Canvas and interaction','snapMode','Alignment snapping','Attract edges, centers and equal spacing near alignment. Fibonacci spacing remains authoritative.',select('snapMode','Alignment snapping',['off','subtle','standard','strong'])),
  row('Canvas and interaction','gridSnap','Rigid grid snapping','Snap independently to the world grid.',toggle('gridSnap','Rigid grid snapping')),
  row('Canvas and interaction','gridVisible','Show grid','Show or hide the dot grid independently of snapping.',toggle('gridVisible','Show grid')),
  row('Canvas and interaction','gridSpacing','Grid spacing','Set world-space spacing between dots.',select('gridSpacing','Grid spacing',gridSpacings,'px')),
  row('Canvas and interaction','grid','Grid intensity','Adjust visibility without changing the workspace camera.',<SettingSlider label="Grid intensity" value={Math.round(ui.grid*100)} onChange={n=>onUI({grid:n/100})}/>),
  row('Fibonacci spacing','fibonacciSpacing','Fibonacci spacing','Hard constraint on horizontal and vertical gaps between neighbouring units. Only this switch disables it; there is no Option bypass and existing arrangements stay unchanged until they are edited or normalized.',toggle('fibonacciSpacing','Fibonacci spacing')),
  row('Fibonacci spacing','fibonacciMin','Minimum gap','Lowest allowed Fibonacci gap. Contact (0) and fractional gaps are never allowed while the constraint is on.',select('fibonacciMin','Minimum gap',FIBONACCI_SEQUENCE.filter(n=>n<=ui.fibonacciMax),' px')),
  row('Fibonacci spacing','fibonacciMax','Maximum gap','Highest allowed neighbouring gap. It is a per-gap limit, not a canvas extent limit.',select('fibonacciMax','Maximum gap',FIBONACCI_SEQUENCE.filter(n=>n>=ui.fibonacciMin),' px')),
  row('Fibonacci spacing','preferredGap','Preferred gap','Used for creation, import, duplicate and Tidy. It is always clamped into the sequence range.',select('preferredGap','Preferred gap',FIBONACCI_SEQUENCE.filter(n=>n>=ui.fibonacciMin&&n<=ui.fibonacciMax),' px')),
  row('Fibonacci spacing','hierarchyGap','Hierarchy spacing','Preferred gap inside a new group or section. Internal sibling scopes follow the same hard constraint.',select('hierarchyGap','Hierarchy spacing',FIBONACCI_SEQUENCE.filter(n=>n>=ui.fibonacciMin&&n<=ui.fibonacciMax),' px')),
  row('Fibonacci spacing','reflowStrategy','Reflow preset','Every preset obeys the same oracle. Adaptive is the default; Preserve positions never moves a neighbour.',select('reflowStrategy','Reflow preset',reflowStrategies)),
  row('Fibonacci spacing','showMeasurements','Show measurements','Display exact world-unit edge gaps and their compliance while arranging.',toggle('showMeasurements','Show measurements')),
  row('Fibonacci spacing','autoTextWidth','Automatic text width','Automatic prose follows the context-aware sizing model. Manual widths take precedence and are never re-synchronized implicitly.',toggle('autoTextWidth','Automatic text width')),
  row('Fibonacci spacing','columnWidthInheritance','Column width inheritance','An automatic text box inherits the established visual column width.',toggle('columnWidthInheritance','Column width inheritance')),
  row('Fibonacci spacing','rowHeightAdaptation','Row height adaptation','Row height is a soft preference when choosing between otherwise equal width candidates.',toggle('rowHeightAdaptation','Row height adaptation')),
  row('Fibonacci spacing','manualWidthPrecedence','Manual width precedence','A manually sized visual neighbour is a stronger precedent than an automatic width.',toggle('manualWidthPrecedence','Manual width precedence')),
  row('Fibonacci spacing','readabilityOptimization','Readability optimization','Keep the longest unbreakable word on one line. This is derived from typography, never a fixed world-unit cap.',toggle('readabilityOptimization','Readability optimization')),
  {category:'Fibonacci spacing',title:'Normalize canvas spacing',description:'Explicit, undoable repair of invalid gaps in the open canvas. Changing settings never moves existing material by itself; locked or infeasible arrangements are reported instead of relaxed.',control:<ChromeButton variant="outline" disabled={!onNormalize||!ui.fibonacciSpacing} onClick={()=>onNormalize?.()}>Normalize canvas spacing</ChromeButton>},
  {category:'Fibonacci spacing',title:'Reset section',description:'Restore the Fibonacci range, preferred gaps, reflow preset, measurement and text-sizing preferences. Existing content and geometry are not changed.',control:<ChromeButton variant="outline" onClick={()=>onUI(resetFibonacciSettings(ui))}>Reset section</ChromeButton>},
  {category:'Agents and permissions',title:'Agent access',description:'Start the local host and create scoped, revocable capabilities.',control:<ChromeButton onClick={()=>{setQuery('');setTab('Agents and permissions')}}>Manage</ChromeButton>},
  {category:'GitHub synchronisation',title:'Knowledge sync',description:'Encrypted personal knowledge uploads require explicit Sync Now. No automatic upload.',control:<ChromeButton onClick={()=>{setQuery('');setTab('GitHub synchronisation')}}>Manage</ChromeButton>},
  row('Advanced','developerEnabled','Developer mode','Enable the local annotation shortcut (⌘⇧D). Capture a frozen interface and export only reviewed drafts.',toggle('developerEnabled','Developer mode')),
  {category:'Advanced',title:'Reset preferences',description:'Reset interface, canvas and shortcut settings to their defaults. Existing content and saved geometry do not change.',control:<ChromeButton variant="outline" onClick={()=>{if(window.confirm('Reset all interface and keyboard preferences?')){onUI(defaultUISettings);onTheme('system')}}}>Reset all preferences</ChromeButton>},
  {category:'Advanced',title:'Application',description:'Offline local-first storage. Construction candidate; not a certified release.',control:<span className="muted">ll3nn</span>},
 ]
 const terms=query.trim().toLowerCase().split(/\s+/).filter(Boolean),matches=rows.filter(r=>terms.every(t=>(r.category+' '+r.title+' '+r.description+(r.title==='Color scheme'?' theme dark light system':'')).toLowerCase().includes(t)))
 const shown=terms.length?matches:rows.filter(r=>r.category===tab)
 const shortcutMatch=terms.length>0&&(terms.every(t=>'developer mode mod+shift+d'.includes(t))||Object.entries(shortcutLabels).some(([id,label])=>terms.every(t=>(label+' '+ui.shortcuts[id as keyof typeof ui.shortcuts]).toLowerCase().includes(t))))
 const categoryMatches=groups.flatMap(g=>g.items.map(([name])=>name)).filter(name=>terms.length&&terms.every(t=>(name.toLowerCase()+(name==='Storage and recovery'?' backup restore':name==='GitHub synchronisation'?' sync remote':'')).includes(t)))
 const navigate=(name:Category)=>{setQuery('');setCompactSearch(false);setTab(name)}
 const themeRow=shown.find(r=>r.title==='Color scheme')
 const normalRows=shown.filter(r=>r!==themeRow)
 return <SettingsRouteModal onClose={onClose}>
 <div className={'ll3nn-settings-grid grid h-full min-h-0 w-full grid-rows-[48px_minmax(0,1fr)] md:grid-cols-[240px_minmax(0,1fr)] '+(compactSearch?'grid-cols-[min(220px,42%)_minmax(0,1fr)]':'grid-cols-[56px_minmax(0,1fr)]')} data-settings-shell>
  <nav data-app-sidebar aria-label="Settings categories" className={'row-span-2 flex min-h-0 min-w-0 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground '}>
  <SidebarContent fixedHeader={<SidebarGroup><div className="flex h-8 items-center gap-2 rounded-md px-2 text-sidebar-muted-foreground"><button className="shrink-0" aria-label="Open settings search" onClick={()=>{setCompactSearch(v=>!v);requestAnimationFrame(()=>search.current?.focus())}}><SearchIcon className="size-4"/></button><SidebarInput ref={search} aria-label="Search settings" placeholder="Search" value={query} className={compactSearch?'min-w-0 flex-1':'max-md:hidden min-w-0 flex-1'} onChange={e=>setQuery(e.target.value)}/>{query?<ChromeButton size="icon-micro" aria-label="Clear search" onClick={()=>setQuery('')}><XIcon/></ChromeButton>:<Kbd className="max-md:hidden">/</Kbd>}</div></SidebarGroup>}>
  <SidebarGroup className="gap-4">{groups.map((group,i)=><div key={group.heading} className="flex flex-col gap-1 max-md:border-t max-md:border-sidebar-border max-md:pt-4 max-md:first:border-t-0 max-md:first:pt-0"><h3 id={'settings-nav-group-'+i} className={'px-2 text-xs font-medium text-sidebar-muted-foreground/80 '+('hidden' in group?'sr-only':compactSearch?'':'max-md:sr-only')}>{group.heading}</h3><div role="group" aria-labelledby={'settings-nav-group-'+i}><SidebarMenu>{group.items.map(([name,Glyph])=><SidebarMenuItem key={name}><SidebarMenuButton aria-label={name} isActive={!query&&tab===name} aria-current={!query&&tab===name?'page':undefined} onClick={()=>navigate(name)}><Glyph/><span className={'truncate '+(compactSearch?'':'max-md:sr-only')}>{name}</span></SidebarMenuButton></SidebarMenuItem>)}</SidebarMenu></div></div>)}</SidebarGroup></SidebarContent>
  </nav>
  <header className="col-start-2 row-start-1 flex min-w-0 items-center gap-3 border-b border-border/60 px-5"><span className="text-sm text-muted-foreground">Settings</span><span className="text-sm text-muted-foreground">/</span><span className="min-w-0 flex-1 truncate text-sm font-medium">{terms.length?'Search results':tab}</span><ChromeButton variant="ghost-muted" size="icon-sm" aria-label="Close settings" onClick={onClose}><XIcon/></ChromeButton></header>
  <main ref={page} className="col-start-2 row-start-2 min-h-0 min-w-0 overflow-y-auto topbar-scroll-fade scrollbar-gutter-both" data-settings-page-scroll onKeyDown={e=>{if(e.key==='/'&&!(e.target as HTMLElement).closest('input,textarea,[contenteditable]')){e.preventDefault();setCompactSearch(true);search.current?.focus()}}}>
  <WorkspacePageContainer className="gap-8">
   {!terms.length&&tab==='GitHub synchronisation'?<KnowledgeSettings onSwitch={onSwitch} reminders={ui.syncReminders} onReminders={syncReminders=>onUI({syncReminders})}/>:!terms.length&&tab==='Agents and permissions'?<AgentSettings/>:!terms.length&&tab==='Storage and recovery'?<LibrarySettings onSwitch={onSwitch}/>:!terms.length&&tab==='Keyboard shortcuts'?<ShortcutSettings shortcuts={ui.shortcuts} onChange={shortcuts=>onUI({shortcuts})}/>:<>
   {themeRow&&<SettingsSection title="Color scheme" variant="plain">{themeRow.control}</SettingsSection>}
   {!!normalRows.length&&<SettingsSection title={terms.length?'Matching settings':tab==='Appearance'?'Interface':tab}>{normalRows.map(r=><SettingRow key={r.title} row={r}/>)}</SettingsSection>}
   {shortcutMatch&&<SettingsSection title="Keyboard shortcuts" variant="plain"><ShortcutSettings query={query} shortcuts={ui.shortcuts} onChange={shortcuts=>onUI({shortcuts})}/></SettingsSection>}
   {!!categoryMatches.length&&<SettingsSection title="Categories">{categoryMatches.map(name=><SettingRow key={name} row={{category:name,title:name,description:'Open settings section',control:<ChromeButton variant="outline" onClick={()=>navigate(name)}>Open</ChromeButton>}}/>)}</SettingsSection>}
   {!shown.length&&!shortcutMatch&&!categoryMatches.length&&<p className="py-8 text-center text-sm text-muted-foreground">No matching settings. Try another search.</p>}
   </>}
  </WorkspacePageContainer>
  </main>
 </div></SettingsRouteModal>
}
