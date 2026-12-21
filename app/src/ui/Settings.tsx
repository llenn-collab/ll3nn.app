import {useEffect,useRef,useState} from 'react'
import type {Theme,UISettings} from '../core/commands'
import {Icon} from './Icon'
import {LibrarySettings} from './LibrarySettings'
export function Settings({theme,ui,onUI,onTheme,onClose,onSwitch}:{theme:Theme;ui:UISettings;onUI:(patch:Partial<UISettings>)=>void;onTheme:(t:Theme)=>void;onClose:()=>void;onSwitch:()=>void}){
 const [tab,setTab]=useState<'appearance'|'library'|'shortcuts'>('appearance')
 const focus=useRef<HTMLButtonElement>(null);useEffect(()=>{focus.current?.focus()},[])
 return <div className="overlay" onMouseDown={e=>{if(e.target===e.currentTarget)onClose()}}>
  <section className="settings-dialog" role="dialog" aria-modal="true" aria-label="Settings">
   <header className="modal-header"><strong><span className="muted">Settings</span> / {tab==="appearance"?"Appearance":tab==="library"?"Library":"Keyboard shortcuts"}</strong><button ref={focus} className="icon-button" aria-label="Close settings" onClick={onClose}><Icon name="x"/></button></header>
   <div className="settings-body">
    <nav className="settings-nav"><button aria-label="Appearance" className={tab==='appearance'?'active':''} onClick={()=>setTab('appearance')}><Icon name="palette"/><span>Appearance</span></button><button aria-label="Library" className={tab==='library'?'active':''} onClick={()=>setTab('library')}><Icon name="inbox"/><span>Library</span></button><button aria-label="Keyboard shortcuts" className={tab==='shortcuts'?'active':''} onClick={()=>setTab('shortcuts')}><Icon name="keyboard"/><span>Keyboard shortcuts</span></button></nav>
    <main className="settings-content">{tab==='library'?<LibrarySettings onSwitch={onSwitch}/>:tab==='appearance'?<><h2>Appearance</h2><div className="settings-group"><div className="settings-row"><div><strong>Theme</strong><p>Choose how ll3nn looks on this Mac.</p></div><select value={theme} onChange={e=>onTheme(e.target.value as Theme)} aria-label="Theme"><option value="system">System</option><option value="light">Light</option><option value="dark">Dark</option></select></div><div className="settings-row"><div><strong>Interface size</strong><p>Adjust interface and canvas writing size.</p></div><select aria-label="Interface size" value={ui.fontSize} onChange={e=>onUI({fontSize:Number(e.target.value)})}>{[12,14,16,18,20].map(n=><option key={n} value={n}>{n}px</option>)}</select></div><div className="settings-row"><div><strong>Canvas grid</strong><p>Adjust the visibility of the dot grid.</p></div><input type="range" min={0} max={1} step={.05} value={ui.grid} onChange={e=>onUI({grid:Number(e.target.value)})} aria-label="Canvas grid intensity"/></div></div></>:<><h2>Keyboard shortcuts</h2><div className="settings-group">{[['Command palette','⌘K'],['Settings','⌘,'],['Undo / redo','⌘Z / ⇧⌘Z'],['Insert reference','@'],['Pan','Drag empty space'],['Zoom','Pinch / ⌘ scroll']].map(([a,b])=><div className="settings-row" key={a}><strong>{a}</strong><kbd>{b}</kbd></div>)}</div></>}</main>
   </div>
  </section>
 </div>
}
