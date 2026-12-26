import {useState,useRef,type ReactNode,type KeyboardEvent} from 'react'
import {AlarmClockIcon,AlarmClockOffIcon,CheckIcon,CheckCircle2Icon,CircleAlertIcon,CircleHelpIcon,CircleDashedIcon,ClockIcon,GitBranchIcon,GitPullRequestIcon,LaptopIcon,LayersIcon,PinIcon,TerminalIcon,MessageSquareIcon,FolderIcon,ChevronDownIcon,Undo2Icon,WifiOffIcon,LoaderCircleIcon,SquareDashedIcon,SearchIcon} from 'lucide-react'
import {Button} from './button'
import {ProjectIdentity} from './ProjectMonogram'
import {ContextMenu,ContextMenuTrigger,ContextMenuPopup} from './ContextMenu'
import {SourceMenuTree,sourceMenu, type SourceMenuItem} from './ThreadActionMenu'
import {catalogue,fixtureById,type CatalogueFixture} from './catalogue'
import {cn} from './cn'
import {PortalContainerContext} from './portal-container'
import {DesignGallery} from './DesignGallery'
const record=(v:unknown):Record<string,unknown>=>v&&typeof v==='object'&&!Array.isArray(v)?v as Record<string,unknown>:{}
const asString=(v:unknown,fallback='')=>typeof v==='string'?v:fallback
const asNumber=(v:unknown,fallback=0)=>typeof v==='number'?v:fallback
const label=(v:unknown)=>typeof v==='string'?v:JSON.stringify(v)
const variantNames=['card','slim','folder','folder-multiline','outline'] as const
type Variant=typeof variantNames[number]
const statusIcons={approval:CircleAlertIcon,input:CircleHelpIcon,action:CircleHelpIcon,request:MessageSquareIcon,connection:WifiOffIcon,waiting:CircleDashedIcon,working:LoaderCircleIcon,failed:CircleAlertIcon,done:CheckCircle2Icon,woke:AlarmClockIcon}
const defaultMenu=()=>sourceMenu(fixtureById('menu.buildSidebarThreadMenuItems-base'))
function contextKey(e:KeyboardEvent<HTMLElement>){
 if(e.key==='ContextMenu'||e.shiftKey&&e.key==='F10'){e.preventDefault();const r=e.currentTarget.getBoundingClientRect();e.currentTarget.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true,button:2,clientX:r.left+4,clientY:r.bottom}))}
}
// Pinned resolver results are the oracle; render only synthetic data here.
// Source-directed recipes use adjustable adapters rather than pretending to
// run the full upstream runtime/provider state machine.
export function CatalogueSpecimen({fixture}:{fixture:CatalogueFixture}){
 const input=record(fixture.input),expected=record(fixture.expected)
 const axes=Object.entries(input).filter(([k,v])=>Array.isArray(v)&&v.length>0&&!['top','middle','bottom','hidden'].includes(k)) as [string,unknown[]][]
 const [values,setValues]=useState<Record<string,unknown>>(()=>Object.fromEntries(axes.map(([k,v])=>[k,v[0]])))
 const [variant,setVariant]=useState<Variant>('card'),[theme,setTheme]=useState<'light'|'dark'>('dark'),[surface,setSurface]=useState('idle')
 const [title,setTitle]=useState('Synthetic thread'),[project,setProject]=useState(asString(input.name,Array.isArray(input.name)?String(input.name[0]):'Sample project')),[rename,setRename]=useState(false),[draft,setDraft]=useState(''),[log,setLog]=useState<string[]>([])
 const cancelRename=useRef(false)
 const [previewHost,setPreviewHost]=useState<HTMLElement>()
 const [hover,setHover]=useState(false),[focus,setFocus]=useState(false),[cycle,setCycle]=useState(0),[gallery,setGallery]=useState(false)
 const local=(action:string)=>setLog(l=>[action,...l].slice(0,8))
 const value=(key:string)=>values[key]??input[key]
 const choice=(key:string,options:readonly string[],fallback:string)=>{const v=asString(value(key),fallback);return options.includes(v)?v:fallback}
 const status=record(expected.topStatus),statusLabel=asString(status.label,fixture.family==='snooze'?'Woke':'')
 const StatusIcon=statusIcons[asString(status.icon) as keyof typeof statusIcons]??ClockIcon
 const sourceVariant=asString(expected.variant)
 const effectiveVariant:Variant=variantNames.includes(sourceVariant as Variant)?sourceVariant as Variant:fixture.id==='shelf.variant'?({single:'folder',multiline:'folder-multiline',outline:'outline'}[asString(value('folder'))] as Variant??variant):variant
 const active=surface==='active'||surface==='both'||input.active===true||value('active')===true
 const selected=surface==='selected'||surface==='both'||input.selected===true||value('selected')===true
 const receded=expected.recedes===true||value('receded')===true||asString(expected.section)==='settled'
 const pinned=value('pinned')===true||asString(expected.section)==='pinned'
 const settled=value('settled')===true||asString(expected.section)==='settled'
 const snoozed=value('snoozed')===true||asString(expected.section)==='snoozed'
 const statusNode=statusLabel?<span className={cn('inline-flex min-w-0 items-center gap-1 truncate text-xs font-medium',asString(status.className,'text-secondary-label'))} data-status={asString(expected.status)}><StatusIcon className="size-3.5 shrink-0"/>{effectiveVariant!=='outline'&&statusLabel}</span>:<span className="text-xs text-secondary-label tabular-nums">1h</span>
 const count=asNumber(value('count'),1)
 const badge=fixture.family==='badge'?(()=>{
  switch(fixture.id){
   case 'badge.project':return value('project')==='missing'?<SquareDashedIcon className="size-4"/>:<ProjectIdentity name={project}/>
   case 'badge.environment':return value('state')==='missing'?null:<span className="flex items-center gap-1"><LaptopIcon className="size-3.5"/>{value('form')==='wide'&&'Local'}</span>
   case 'badge.branch':return value('branch')==='none'?null:<span className="flex items-center gap-1"><GitBranchIcon className="size-3.5"/>{value('form')==='wide'&&'sample'}</span>
   case 'badge.terminals':return count?<span className="flex items-center gap-1"><TerminalIcon className="size-3.5"/>{count}</span>:null
   case 'badge.subagents':return count?<span className="flex items-center gap-1"><LayersIcon className="size-3.5"/>{count}</span>:null
   case 'badge.providers':return value('state')==='none'?null:<span className="flex items-center gap-1"><CircleDashedIcon className="size-3.5"/>{value('state')==='stack'?'2':'1'}</span>
   case 'badge.host':return value('connection')==='disconnected'?<WifiOffIcon className="size-3.5"/>:value('cpu')||value('memory')?<CircleAlertIcon className="size-3.5"/>:null
   case 'badge.pr':return value('status')==='none'?null:<span className="flex items-center gap-1"><GitPullRequestIcon className="size-3.5"/>{count}</span>
   case 'badge.issues':return count?<span className="flex items-center gap-1"><CircleAlertIcon className="size-3.5"/>{count}</span>:null
  }
 })():null
 const menu=sourceMenu(fixture),items=fixture.family==='menu'&&Array.isArray(fixture.expected)?menu:defaultMenu()
 const commitRename=()=>{if(!rename||cancelRename.current)return;setRename(false);if(draft.trim()){setTitle(draft.trim());local('rename')}}
 const startRename=()=>{if(value('permitted')===false)return;cancelRename.current=false;setDraft(title);setRename(true)}
 const titleNode=rename?<input aria-label="Prototype thread title" autoFocus value={draft} onChange={e=>setDraft(e.target.value)} onFocus={e=>e.currentTarget.select()} onBlur={commitRename} onKeyDown={e=>{if(e.nativeEvent.isComposing)return;if(e.key==='Escape'){e.stopPropagation();cancelRename.current=true;setRename(false)}if(e.key==='Enter'){e.preventDefault();commitRename()}}}/>:<span className={cn('min-w-0 flex-1 text-sm font-normal text-sidebar-foreground/90',value('wrap')||value('reservesWrappedTitle')?'line-clamp-2':'truncate',value('regenerating')===true&&'animate-pulse')} data-slot="specimen-title">{asString(value('title'),title)}</span>
 const slots:Record<string,ReactNode>={projectIcon:<ProjectIdentity name={project}/>,projectName:<span className="truncate text-xs text-secondary-label">{project}</span>,title:titleNode,time:statusNode,environment:<span className="flex min-w-0 items-center gap-1 text-xs text-secondary-label"><LaptopIcon className="size-3.5"/>Local</span>,branch:<span className="flex items-center gap-1 text-xs text-secondary-label"><GitBranchIcon className="size-3.5"/>sample</span>,terminals:<TerminalIcon className="size-3.5"/>,subagents:<LayersIcon className="size-3.5"/>,pullRequest:<GitPullRequestIcon className="size-3.5"/>,issues:<CircleAlertIcon className="size-3.5"/>,agents:<CircleDashedIcon className="size-3.5"/>,spacer:<span className="flex-1"/>}
 const line=(key:string,fallback:string[])=>{const list=input[key];return Array.isArray(list)&&list.every(v=>typeof v==='string')?list as string[]:fallback}
 const draw=(tokens:string[])=>tokens.map((token,i)=><span key={token+i} data-layout-token={token} className={cn('inline-flex min-w-0 items-center gap-1',token==='spacer'||token==='title'?'flex-1':'shrink-0')}>{slots[token.split(':')[0]]}</span>)
 const card=effectiveVariant==='card',multiline=effectiveVariant==='folder-multiline'
 const titleLine=asString(value('titleLine'),'middle')
 const lines={top:line('top',titleLine==='top'?['projectIcon','title','spacer','time']:['projectIcon','projectName','spacer','time']),middle:line('middle',titleLine==='middle'?['title']:['projectName']),bottom:line('bottom',titleLine==='bottom'?['title']:['environment','spacer'])}
 const row=<div tabIndex={0} role="button" aria-label="Prototype thread card" aria-current={active?'page':undefined} aria-pressed={selected} data-specimen-variant={effectiveVariant} data-specimen-surface={active?'active':selected?'selected':receded?'receded':'idle'} className={cn('group/sidebar-row relative w-full cursor-pointer select-none rounded-md text-left outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring',active||selected?'bg-sidebar-row-active text-sidebar-foreground':'bg-transparent text-sidebar-foreground hover:bg-sidebar-row-hover',receded&&!active&&!selected&&!hover&&!focus?'opacity-70':'opacity-100',value('draftWarning')===true&&'ring-1 ring-warning-foreground',card?'flex flex-col items-stretch px-2.5 py-1.5':multiline?'flex flex-col justify-center ps-9 pe-2.5 py-1.5':'flex h-9 items-center gap-2.5 px-2.5',effectiveVariant==='folder'?'ps-9':effectiveVariant==='outline'?'ps-3':'')} style={card&&typeof expected.heightRem==='number'?{minHeight:expected.heightRem+'rem'}:undefined} onMouseEnter={()=>setHover(true)} onMouseLeave={()=>setHover(false)} onFocus={()=>setFocus(true)} onBlur={()=>setFocus(false)} onDoubleClick={startRename} onClick={e=>{if(!rename){setSurface(e.metaKey||e.ctrlKey||e.shiftKey?'selected':'active');local('activate')}}} onKeyDown={e=>{if(rename)return;contextKey(e);if(e.key==='F2'){e.preventDefault();startRename()}if(e.key==='Enter'||e.key===' '){e.preventDefault();setSurface('active');local('activate')}}}>
  {card?<>{(['top','middle','bottom'] as const).filter(k=>!(k==='middle'&&value('middleFolds'))&&!(k==='bottom'&&value('bottomFolds'))).map((k,i)=><div key={k} data-layout-line={k} className={cn('flex min-w-0 items-center gap-1.5',k==='bottom'?'min-h-4 text-xs text-secondary-label':'min-h-5')}>{draw(lines[k])}{k==='top'&&pinned&&<PinIcon className="size-3"/>}{k==='bottom'&&badge}</div>)}</>:<><div className={multiline?'flex h-6 min-w-0 items-center gap-2.5':'contents'}>{effectiveVariant==='slim'||effectiveVariant==='outline'?<ProjectIdentity name={project}/>:null}{titleNode}{pinned&&<PinIcon className="size-3"/>}{badge}<span className="relative ml-auto flex min-w-8 items-center justify-end text-secondary-label">{statusNode}</span></div>{multiline&&<div className="flex min-w-0 gap-2 text-xs text-secondary-label"><LaptopIcon className="size-3.5"/>Local<GitBranchIcon className="size-3.5"/>sample</div>}</>}
  {(hover||focus||value('hover')===true||value('focus')===true)&&<span className="flex justify-end gap-1"><Button size="icon-xs" variant="ghost" aria-label={snoozed?'Wake thread now':'Snooze'} onClick={e=>{e.stopPropagation();local(snoozed?'wake':'snooze')}}>{snoozed?<AlarmClockOffIcon/>:<AlarmClockIcon/>}</Button><Button size="icon-xs" variant="ghost" aria-label={settled?'Un-settle thread':'Settle thread'} onClick={e=>{e.stopPropagation();local(settled?'unsettle':'settle')}}>{settled?<Undo2Icon/>:<CheckIcon/>}</Button></span>}
 </div>
 const reset=()=>{setValues(Object.fromEntries(axes.map(([k,v])=>[k,v[0]])));setVariant('card');setTheme('dark');setSurface('idle');setTitle('Synthetic thread');setProject(asString(input.name,Array.isArray(input.name)?String(input.name[0]):'Sample project'));setRename(false);setHover(false);setFocus(false);setLog([]);setCycle(n=>n+1)}
 const motion=fixture.family==='motion'?{transform:value('reduced')===true?'none':`translateY(${Math.max(0,Math.min(40,asNumber(value('distance'),20)))*(1-asNumber(value('timeMs'))/150)}px)`,opacity:value('reduced')===true?1:asNumber(value('distance'))>40?asNumber(value('timeMs'))/150:1}:undefined
 return <section aria-label="Interactive prototype specimen" className="catalogue-stage">
  <div className="catalogue-stage-toolbar"><label>Appearance<select value={theme} onChange={e=>setTheme(e.target.value as typeof theme)}><option>dark</option><option>light</option></select></label><label>Card variant<select value={variant} onChange={e=>setVariant(e.target.value as Variant)}>{variantNames.map(v=><option key={v}>{v}</option>)}</select></label><label>Surface<select value={surface} onChange={e=>setSurface(e.target.value)}>{['idle','active','selected','both'].map(v=><option key={v}>{v}</option>)}</select></label><Button variant="outline" onClick={()=>{setCycle(n=>n+1);local('replay '+fixture.id)}}>Replay</Button><Button variant="outline" onClick={reset}>Reset specimen</Button></div>
  {axes.length>0&&<div className="catalogue-axes">{axes.map(([key,options])=><label key={key}>{key}<select aria-label={'Fixture '+key} value={String(options.findIndex(o=>JSON.stringify(o)===JSON.stringify(value(key))))} onChange={e=>{const next=options[Number(e.target.value)];setValues(v=>({...v,[key]:next}));if(key==='name'&&typeof next==='string')setProject(next)}}>{options.map((o,i)=><option key={i} value={i}>{label(o)}</option>)}</select></label>)}</div>}
  <div className={cn('catalogue-preview',theme)} data-prototype-theme={theme} ref={node=>{if(node)setPreviewHost(node)}}><PortalContainerContext.Provider value={previewHost}><div key={cycle}>
    <div className="catalogue-card-wrap" style={motion}>
     {fixture.id==="shelf.draft-search"&&<div className="flex items-center gap-2 border-b border-border p-2 text-xs"><SearchIcon className="size-4"/>{value("draft")?"Draft":"Search · "+asString(value("search"))}</div>}
     {(effectiveVariant==='folder'||multiline)&&<div className="flex h-9 items-center gap-2 px-2.5 text-sm text-sidebar-foreground"><ChevronDownIcon className="size-4"/><ProjectIdentity name={project}/>{project}</div>}
     {fixture.id==='shelf.archive'||fixture.id==='shelf.delegated'?<p className="text-secondary-label">No independent thread row</p>:<ContextMenu><ContextMenuTrigger render={fixture.id.startsWith("menu.buildThreadActionMenuItems")?<div role="button" tabIndex={0} aria-label="Prototype header menu" onKeyDown={contextKey} className="flex h-[52px] items-center gap-2 border-b border-border px-3"><ProjectIdentity name={project}/><span className="truncate">{project} / {title}</span></div>:row}/><ContextMenuPopup aria-label="Prototype source menu">{items.length?<SourceMenuTree items={items} onAction={local}/>:<p className="p-2 text-xs text-muted-foreground">No available actions</p>}</ContextMenuPopup></ContextMenu>}
    </div>
    {fixture.family==='identity'&&<div className="flex flex-col gap-2"><label>Project name<input value={project} onChange={e=>setProject(e.target.value)}/></label>{['Header','Sidebar','Picker'].map(s=><div key={s} className="flex items-center gap-2"><ProjectIdentity name={project}/>{s} · {project}</div>)}</div>}
    {fixture.family==='shell'&&<div className="border border-border rounded-lg overflow-hidden"><div className="flex h-[52px] items-center gap-2 border-b border-border px-3"><span className="inline-flex gap-1"><i className="size-3 rounded-full bg-red-500"/><i className="size-3 rounded-full bg-yellow-500"/><i className="size-3 rounded-full bg-green-500"/></span><ProjectIdentity name={project}/>{project} / Synthetic thread</div><div className="flex h-24"><div className="w-24 border-r border-border p-2">Sidebar</div><div className="flex-1 p-2">Workspace</div><div className="w-24 border-l border-border p-2">Details</div></div></div>}
  </div></PortalContainerContext.Provider></div>
  <p className="text-xs text-muted-foreground">Right-click or Shift+F10 for the source menu. F2 to rename. All actions stay in this specimen.</p>
  <div aria-label="Prototype action log" className="catalogue-action-log"><strong>Local action log</strong><p>{log.length?log.join(' · '):'No actions yet'}</p></div>
  <Button variant="outline" onClick={()=>setGallery(v=>!v)}>{gallery?'Hide':'Show'} design primitives</Button>{gallery&&<DesignGallery/>}
 </section>
}
