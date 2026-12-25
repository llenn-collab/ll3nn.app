import {ThreadDetailsCard} from './t3/ThreadDetailsCard'
import type {ReactNode,PointerEvent} from 'react'
import type {Command} from '../core/commands'
import type {WorkspaceView,Placement} from '../core/types'

// Workflow actions are supplied by the canvas so geometry, selection and placement
// mode use the same commands as keyboard and context-menu gestures.
export function DetailsPanel({width,onResize,tools}:{view:WorkspaceView|null;selected:string[];width:number;onResize:(e:PointerEvent)=>void;onClose:()=>void;onCommand:(c:Command)=>void;onActions:()=>void;onRecovery:()=>void;onSection:(id:string)=>void;onFocus:(p:Placement)=>void;onReviews:()=>void;tools?:ReactNode}){
 return <aside data-thread-details-panel="inline" aria-label="Thread details" className="ll3nn-thread-details absolute z-20" style={{right:12,top:12,width,maxWidth:'calc(100% - 24px)'}}><div className="details-resizer" role="separator" aria-label="Resize details" aria-orientation="vertical" onPointerDown={onResize}/><ThreadDetailsCard>{tools}</ThreadDetailsCard></aside>
}
