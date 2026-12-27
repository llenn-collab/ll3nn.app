import {structuralSelection} from '../core/canvasControls'
import {createConnectionGraph,projected,edgeEndpoints} from '../core/connectionGraph'
import {groupLocked} from '../core/groups'
import {useState} from 'react'
import type {Placement,WorkspaceView,Crop,ConnectionStyle} from '../core/types'
import type {Command} from '../core/commands'
import {readStructured} from '../core/structured'
import {canvasSizes} from '../core/preferences'
import {documentText} from '../core/types'
import {ActionDialog} from './t3/ActionDialog'
import {Button} from './t3/button'
import {Input} from './t3/input'
import {SettingSelect} from './t3/SettingSelect'
export function MaterialActions({view,selected,onClose,onCommand}:{view:WorkspaceView;selected:string[];onClose:()=>void;onCommand:(c:Command)=>void}){
 const chosen=view.placements.filter(p=>selected.includes(p.id)),[explanation,setExplanation]=useState(''),[crop,setCrop]=useState<Crop>(chosen[0]?.crop??{x:0,y:0,w:1,h:1}),[confirm,setConfirm]=useState(false),[edgeText,setEdgeText]=useState<Record<string,string>>({}),[edgeStyle,setEdgeStyle]=useState<Record<string,Partial<ConnectionStyle>>>({})
 const cmd=(c:Command)=>onCommand(c)
 const structural=structuralSelection(view,selected),graph=createConnectionGraph(view)
 const buttons:{label:string;command:Command;disabled?:boolean}[]=[
  {label:'Duplicate selected',command:{type:'duplicateTargets',exact:true,targets:selected.map(id=>({kind:'placement',id}))}},
  {label:structural.label,command:structural.kind==='group'?{type:'group',ids:selected,exact:true}:{type:'ungroup',ids:selected},disabled:structural.disabled},
  {label:chosen.every(p=>p.locked||groupLocked(p))?'Unlock':'Lock',command:{type:'flags',ids:selected,patch:{locked:!chosen.every(p=>p.locked||groupLocked(p))}}},
  {label:chosen.every(p=>p.converted)?'Remove conversion marker':'Convert to element',command:{type:'flags',ids:selected,patch:{converted:!chosen.every(p=>p.converted)}}},
  {label:'Align left',command:{type:'arrangeSelection',ids:selected,mode:'left'},disabled:selected.length<2},
  {label:'Align top',command:{type:'arrangeSelection',ids:selected,mode:'top'},disabled:selected.length<2},
  {label:'Distribute horizontally',command:{type:'arrangeSelection',ids:selected,mode:'distribute'},disabled:selected.length<3},
  {label:'Tidy selection',command:{type:'tidy',ids:selected}},
 ]
 const edges=view.connections.filter(c=>edgeEndpoints(c).some(e=>graph.get(e)?.members.some(p=>selected.includes(p.id))))
 const label=(e:import('../core/types').ConnectEndpoint)=>e.kind==='section'?(view.sections?.find(s=>s.id===e.id)?.title??'Section'):graph.get(e)?.members.map(p=>documentText(view.placements.find(q=>q.id===p.id)!.content).slice(0,25)).join(', ')||e.kind
 return <ActionDialog label="Material actions" title={selected.length+' selected · Actions'} closeLabel="Close actions" onClose={onClose} footer={<Button onClick={onClose}>Done</Button>}>
 <div className="action-grid">{buttons.map(b=><Button variant="outline" key={b.label} disabled={b.disabled} onClick={()=>cmd(b.command)}>{b.label}</Button>)}</div>
 {chosen.length===1&&chosen[0].kind==='text'&&!readStructured(chosen[0].content)&&<div className="review-card"><label>Text size<select aria-label="Box text size" value={chosen[0].textSize??''} onChange={e=>cmd({type:'setTextStyle',id:chosen[0].id,patch:{textSize:e.target.value?Number(e.target.value):null}})}><option value="">Default</option>{canvasSizes.map(n=><option key={n} value={n}>{n}px</option>)}</select></label></div>}
 {selected.length===2&&<><label>Connection explanation (optional)<Input nativeInput value={explanation} onChange={e=>setExplanation(e.target.value)} /></label><Button variant="outline" onClick={()=>{const [a,b]=projected(graph,{kind:'placement',id:selected[0]},{kind:'placement',id:selected[1]});cmd({type:'connect',fromId:a.id,toId:b.id,fromKind:a.kind,toKind:b.kind,explanation})}}>Connect selected elements</Button></>}
 {edges.length>0&&<><span className="section-label">Connections</span>{edges.map(c=><div className="review-card" key={c.id}><span>{c.explanation||'Connection'} · {edgeEndpoints(c).map(label).join(' → ')}</span><label>Explanation<Input nativeInput value={edgeText[c.id]??c.explanation??''} onChange={e=>setEdgeText(old=>({...old,[c.id]:e.target.value}))}/></label><Button variant="outline" onClick={()=>cmd({type:'editConnection',id:c.id,explanation:edgeText[c.id]??c.explanation??''})}>Save explanation</Button><label>Label<Input nativeInput value={edgeStyle[c.id]?.label??c.label??''} onChange={e=>setEdgeStyle(old=>({...old,[c.id]:{...old[c.id],label:e.target.value}}))}/></label>{(['direction','route','fromAnchor','toAnchor'] as const).map(k=><label key={k}>{k}<select value={edgeStyle[c.id]?.[k]??c[k]??(k==='direction'?'none':k==='route'?'curved':'auto')} onChange={e=>setEdgeStyle(old=>({...old,[c.id]:{...old[c.id],[k]:e.target.value}}))}>{(k==='direction'?['none','forward','both']:k==='route'?['curved','straight','orthogonal']:['auto','top','right','bottom','left']).map(v=><option key={v}>{v}</option>)}</select></label>)}<Button variant="outline" onClick={()=>cmd({type:'styleConnection',id:c.id,patch:edgeStyle[c.id]??{}})}>Save connection style</Button><Button variant="outline" onClick={()=>cmd({type:'removeConnection',id:c.id})}>Remove connection locally</Button></div>)}</>}
 {chosen.length===1&&chosen[0].kind==='image'&&<div className="review-card"><strong>Crop (fraction of original)</strong>{(['x','y','w','h'] as const).map(k=><label key={k}>{k}<Input nativeInput type="number" min={k==='w'||k==='h'?.01:0} max={1} step=".05" value={crop[k]} onChange={e=>setCrop(v=>({...v,[k]:Number(e.target.value)}))}/></label>)}<Button variant="outline" onClick={()=>cmd({type:'crop',id:chosen[0].id,crop})}>Apply crop</Button><Button variant="outline" onClick={()=>cmd({type:'crop',id:chosen[0].id,crop:null})}>Reset crop</Button></div>}
 {confirm?<div className="review-card"><p>Keep the selected versions independently? This sends no proposal. Origins remain recorded.</p><Button variant="outline" onClick={()=>cmd({type:'breakSharing',ids:selected})}>Confirm break sharing</Button><Button variant="outline" onClick={()=>setConfirm(false)}>Cancel</Button></div>:<Button variant="outline" onClick={()=>setConfirm(true)}>Break sharing…</Button>}
 <Button variant="outline" onClick={()=>cmd({type:'trash',ids:selected})}>Move selected to recycle bin</Button>
 </ActionDialog>
}
