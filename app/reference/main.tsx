import {createRoot} from 'react-dom/client'
import {useState,useRef} from 'react'
import {DesignGallery} from '../src/ui/t3/DesignGallery'
import {AppearanceModeTiles} from '../src/ui/t3/AppearanceModeTiles'
import {SettingsSection} from '../src/ui/t3/SettingsSection'
import {ShortcutSettings} from '../src/ui/ShortcutSettings'
import {defaultShortcuts} from '../src/core/shortcuts'
import {Button} from '../src/ui/t3/button'
import {Input} from '../src/ui/t3/input'
import {SettingSelect} from '../src/ui/t3/SettingSelect'
import {Dialog,DialogPopup,DialogHeader,DialogTitle,DialogPanel,DialogFooter} from '../src/ui/t3/dialog'
import {Switch} from '../src/ui/t3/switch'
import type {Theme} from '../src/core/commands'
import catalogue from './generated.json'
import '../src/ui/t3/upstream.css'
import '../src/ui/tokens.css'
function Reference(){
 const [theme,setTheme]=useState<Theme>('dark'),[q,setQ]=useState(''),[screen,setScreen]=useState<'catalogue'|'settings'|'primitives'>('catalogue'),[shortcuts,setShortcuts]=useState({...defaultShortcuts}),[option,setOption]=useState('System'),[dialog,setDialog]=useState(false),[enabled,setEnabled]=useState(true)
 const recording=useRef<HTMLVideoElement>(null)
 const choose=(v:Theme)=>{setTheme(v);const dark=v==='dark'||v==='system'&&matchMedia('(prefers-color-scheme:dark)').matches;document.documentElement.classList.toggle('dark',dark);document.documentElement.dataset.theme=dark?'dark':'light';document.documentElement.style.colorScheme=dark?'dark':'light'}
 const term=q.toLowerCase().trim()
 const sources=catalogue.settings.filter(f=>!term||f.path.toLowerCase().includes(term)||f.snippets.some(s=>s.text.toLowerCase().includes(term)))
 return <div className="mx-auto max-w-6xl px-6 py-8 text-foreground">
 <header className="mb-8 flex flex-wrap items-center justify-between gap-3"><div><h1 className="text-xl font-semibold">T3 Code · developer reference</h1><p className="text-sm text-muted-foreground">Offline specimen library. No ll3nn database, IPC or product actions.</p></div><Button variant="outline" onClick={()=>choose(theme==='dark'?'light':'dark')}>{theme==='dark'?'Light':'Dark'} mode</Button></header>
 <nav className="mb-6 flex gap-2">{(['catalogue','settings','primitives'] as const).map(v=><Button key={v} variant={screen===v?'secondary':'ghost'} onClick={()=>setScreen(v)}>{v[0].toUpperCase()+v.slice(1)}</Button>)}</nav>
 {screen==='catalogue'&&<div className="flex flex-col gap-6"><p className="text-sm text-muted-foreground">Original source files and source maps are authoritative. Kit previews are interactive reconstructions, not a running T3 instance. Dynamic options require reading their original runtime data.</p><div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{catalogue.families.map(f=><div key={f.name} className="rounded-xl border border-border/60 bg-card/40 p-4"><h2 className="text-sm font-medium">{f.name}</h2><p className="text-xs text-muted-foreground">{f.components.length} indexed source recipes</p><div className="mt-3 flex flex-wrap gap-3 text-sm">{f.preview&&<a className="underline" target="_blank" href={f.preview}>Interactive preview</a>}{f.catalog&&<a className="underline" target="_blank" href={f.catalog}>Full source catalogue</a>}</div></div>)}</div><SettingsSection title="Settings recording index" variant="plain"><video ref={recording} controls preload="metadata" src="/recording/settings-recording.mp4" className="w-full rounded-xl border border-border/60" aria-label="Original T3 Settings recording"/>{catalogue.recording.map(([time,description,source])=><div className="border-b border-border/60 py-3" key={time}><button className="text-left text-sm font-medium hover:underline" onClick={()=>{const [min,sec]=time.split("–")[0].split(":").map(Number);if(recording.current){recording.current.currentTime=min*60+sec;recording.current.pause()}}}>{time} · {description}</button><p className="text-xs text-muted-foreground">{source}</p></div>)}</SettingsSection><Input aria-label="Search source" placeholder="Search settings source, options, labels and classes…" value={q} onChange={e=>setQ(e.target.value)}/><p className="text-sm text-muted-foreground">{sources.length} matching source files. Open source for exact code, including dynamic dropdown options.</p>{sources.map(f=><details className="rounded-xl border border-border/60 p-3" key={f.path}><summary className="cursor-pointer text-sm">{f.path.split('/').at(-1)} · {f.snippets.length} recipes</summary><a href={f.url} target="_blank" className="text-sm underline">Original source</a><p className="break-all text-xs text-muted-foreground">SHA-256 {f.sha256}</p>{f.snippets.filter(s=>!term||f.path.toLowerCase().includes(term)||s.text.toLowerCase().includes(term)).map((s,i)=><div key={i} className="mt-3"><p className="text-xs text-muted-foreground">{s.tag} · line {s.line}{s.truncated?' · excerpt':''}</p><pre className="max-h-72 overflow-auto whitespace-pre-wrap rounded-md bg-muted/40 p-2 text-xs">{s.text}</pre></div>)}</details>)}</div>}
 {screen==='settings'&&<div className="flex flex-col gap-8"><SettingsSection title="Color scheme" variant="plain"><AppearanceModeTiles appearanceMode={theme} setMode={choose}/></SettingsSection><SettingsSection title="Interface"><div className="flex items-center justify-between gap-4 p-4"><span className="text-sm">Sample selection</span><SettingSelect label="Sample selection" value={option} options={['System','Light','Dark','Disabled'].map(v=>({value:v,label:v}))} onChange={setOption}/></div><div className="flex items-center justify-between p-4"><span className="text-sm">Sample switch</span><Switch checked={enabled} onCheckedChange={setEnabled}/></div><div className="p-4"><Button variant="outline" onClick={()=>setDialog(true)}>Open nested dialog</Button></div></SettingsSection><ShortcutSettings shortcuts={shortcuts} onChange={setShortcuts}/></div>}
 {screen==='primitives'&&<DesignGallery/>}
 {dialog&&<Dialog open onOpenChange={open=>setDialog(open)}><DialogPopup><DialogHeader><DialogTitle>Sample dialog</DialogTitle></DialogHeader><DialogPanel><Input placeholder="Sample input"/></DialogPanel><DialogFooter><Button onClick={()=>setDialog(false)}>Done</Button></DialogFooter></DialogPopup></Dialog>}
 </div>
}
createRoot(document.getElementById('root')!).render(<Reference/>)
