import {useEffect,useRef} from 'react'
import type {Theme} from '../core/commands'
import {Icon} from './Icon'
export function Settings({theme,onTheme,onClose}:{theme:Theme;onTheme:(t:Theme)=>void;onClose:()=>void}){
 const focus=useRef<HTMLButtonElement>(null);useEffect(()=>{focus.current?.focus()},[])
 return <div className="overlay" onMouseDown={e=>{if(e.target===e.currentTarget)onClose()}}>
  <section className="settings-dialog" role="dialog" aria-modal="true" aria-label="Settings">
   <header className="modal-header"><strong>Settings</strong><button ref={focus} className="icon-button" aria-label="Close settings" onClick={onClose}><Icon name="x"/></button></header>
   <div className="settings-body">
    <nav className="settings-nav"><button className="active"><Icon name="settings"/><span>Appearance</span></button></nav>
    <main className="settings-content"><h2>Appearance</h2><div className="settings-group"><div className="settings-row"><div><strong>Theme</strong><p>Choose how ll3nn looks on this Mac.</p></div><select value={theme} onChange={e=>onTheme(e.target.value as Theme)} aria-label="Theme"><option value="system">System</option><option value="light">Light</option><option value="dark">Dark</option></select></div></div><h2>Keyboard shortcuts</h2><div className="settings-group">{[['Command palette','⌘K'],['Settings','⌘,'],['Undo / redo','⌘Z / ⇧⌘Z'],['Insert reference','@'],['Pan','Drag empty space'],['Zoom','Pinch / ⌘ scroll']].map(([a,b])=><div className="settings-row" key={a}><strong>{a}</strong><kbd>{b}</kbd></div>)}</div></main>
   </div>
  </section>
 </div>
}
