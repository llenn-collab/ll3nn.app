import {useState} from 'react'
import type {Placement,WorkspaceView,Crop,ConnectionStyle} from '../core/types'
import type {Command} from '../core/commands'
import {readStructured} from '../core/structured'
import {canvasSizes} from '../core/preferences'
import {documentText} from '../core/types'
import {Icon} from './Icon'
export function MaterialActions({view,selected,onClose,onCommand}:{view:WorkspaceView;selected:string[];onClose:()=>void;onCommand:(c:Command)=>void}){
 const chosen=view.placements.filter(p=>selected.includes(p.id)),[explanation,setExplanation]=useState(''),[crop,setCrop]=useState<Crop>(chosen[0]?.crop??{x:0,y:0,w:1,h:1}),[confirm,setConfirm]=useState(false),[edgeText,setEdgeText]=useState<Record<string,string>>({}),[edgeStyle,setEdgeStyle]=useState<Record<string,Partial<ConnectionStyle>>>({})
 const cmd=(c:Command)=>onCommand(c)
 const buttons:{label:string;command:Command;disabled?:boolean}[]=[
  {label:'Duplicate selected',command:{type:'duplicateSelection',ids:selected}},
  {label:'Group selected',command:{type:'group',ids:selected},disabled:selected.length<2},
  {label:'Ungroup',command:{type:'flags',ids:selected,patch:{groupId:null}}},
  {label:chosen.every(p=>p.locked)?'Unlock':'Lock',command:{type:'flags',ids:selected,patch:{locked:!chosen.every(p=>p.locked)}}},
  {label:chosen.every(p=>p.converted)?'Remove conversion marker':'Convert to element',command:{type:'flags',ids:selected,patch:{converted:!chosen.every(p=>p.converted)}}},
  {label:'Align left',command:{type:'arrangeSelection',ids:selected,mode:'left'},disabled:selected.length<2},
  {label:'Align top',command:{type:'arrangeSelection',ids:selected,mode:'top'},disabled:selected.length<2},
  {label:'Distribute horizontally',command:{type:'arrangeSelection',ids:selected,mode:'distribute'},disabled:selected.length<3},
  {label:'Tidy selection',command:{type:'tidy',ids:selected}},
 ]
 const edges=view.connections.filter(c=>selected.some(id=>id===c.fromId||id===c.toId))
 return <div className="overlay" onMouseDown={e=>{if(e.target===e.currentTarget)onClose()}}><section className="small-dialog" role="dialog" aria-modal="true" aria-label="Material actions">
 <header className="modal-header"><strong>{selected.length} selected · Actions</strong><button className="icon-button" aria-label="Close actions" onClick={onClose}><Icon name="x"/></button></header>
 <div className="dialog-content">
 <div className="action-grid">{buttons.map(b=><button className="secondary-button" key={b.label} disabled={b.disabled} onClick={()=>cmd(b.command)}>{b.label}</button>)}</div>
 {chosen.length===1&&chosen[0].kind==='text'&&!readStructured(chosen[0].content)&&<div className="review-card"><button className="secondary-button" onClick={()=>cmd({type:'setTextStyle',id:chosen[0].id,patch:{widthMode:'auto'}})}>Reset to content size</button><label>Text size<select aria-label="Box text size" value={chosen[0].textSize??''} onChange={e=>cmd({type:'setTextStyle',id:chosen[0].id,patch:{textSize:e.target.value?Number(e.target.value):null}})}><option value="">Default</option>{canvasSizes.map(n=><option key={n} value={n}>{n}px</option>)}</select></label></div>}
 {selected.length===2&&<><label>Connection explanation (optional)<input value={explanation} onChange={e=>setExplanation(e.target.value)} /></label><button className="secondary-button" onClick={()=>cmd({type:'connect',fromId:selected[0],toId:selected[1],explanation})}>Connect selected elements</button></>}
 {edges.length>0&&<><span className="section-label">Connections</span>{edges.map(c=><div className="review-card" key={c.id}><span>{c.explanation||'Connection'} · {documentText(view.placements.find(p=>p.id===c.fromId)!.content).slice(0,25)} → {documentText(view.placements.find(p=>p.id===c.toId)!.content).slice(0,25)}</span><label>Explanation<input value={edgeText[c.id]??c.explanation??''} onChange={e=>setEdgeText(old=>({...old,[c.id]:e.target.value}))}/></label><button className="secondary-button" onClick={()=>cmd({type:'editConnection',id:c.id,explanation:edgeText[c.id]??c.explanation??''})}>Save explanation</button><label>Label<input value={edgeStyle[c.id]?.label??c.label??''} onChange={e=>setEdgeStyle(old=>({...old,[c.id]:{...old[c.id],label:e.target.value}}))}/></label>{(['direction','route','fromAnchor','toAnchor'] as const).map(k=><label key={k}>{k}<select value={edgeStyle[c.id]?.[k]??c[k]??(k==='direction'?'none':k==='route'?'curved':'auto')} onChange={e=>setEdgeStyle(old=>({...old,[c.id]:{...old[c.id],[k]:e.target.value}}))}>{(k==='direction'?['none','forward','both']:k==='route'?['curved','straight','orthogonal']:['auto','top','right','bottom','left']).map(v=><option key={v}>{v}</option>)}</select></label>)}<button className="secondary-button" onClick={()=>cmd({type:'styleConnection',id:c.id,patch:edgeStyle[c.id]??{}})}>Save connection style</button><button className="secondary-button" onClick={()=>cmd({type:'removeConnection',id:c.id})}>Remove connection locally</button></div>)}</>}
 {chosen.length===1&&chosen[0].kind==='image'&&<div className="review-card"><strong>Crop (fraction of original)</strong>{(['x','y','w','h'] as const).map(k=><label key={k}>{k}<input type="number" min={k==='w'||k==='h'?.01:0} max={1} step=".05" value={crop[k]} onChange={e=>setCrop(v=>({...v,[k]:Number(e.target.value)}))}/></label>)}<button className="secondary-button" onClick={()=>cmd({type:'crop',id:chosen[0].id,crop})}>Apply crop</button><button className="secondary-button" onClick={()=>cmd({type:'crop',id:chosen[0].id,crop:null})}>Reset crop</button></div>}
 {confirm?<div className="review-card"><p>Keep the selected versions independently? This sends no proposal. Origins remain recorded.</p><button className="secondary-button" onClick={()=>cmd({type:'breakSharing',ids:selected})}>Confirm break sharing</button><button className="secondary-button" onClick={()=>setConfirm(false)}>Cancel</button></div>:<button className="secondary-button" onClick={()=>setConfirm(true)}>Break sharing…</button>}
 <button className="secondary-button" onClick={()=>cmd({type:'trash',ids:selected})}>Move selected to recycle bin</button>
 </div><footer className="dialog-footer"><button className="primary-button" onClick={onClose}>Done</button></footer></section></div>
}
