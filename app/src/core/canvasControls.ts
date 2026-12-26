import {pathOf,groupLocked} from './groups'
import type {WorkspaceView} from './types'
// Canvas control state tables for Wayfinder #22 (annotations 1–5).
// The helpers are pure so the menu, keyboard and selection matrices can be
// verified without mounting the canvas.
export type GroupControlState = {kind: 'group' | 'ungroup'; label: string; disabled: boolean; reason: string}
// Q23/Q24: one contextual control. Group is unavailable with no selection or a
// single independent element; Ungroup appears for exactly one fully selected
// group and removes one level only.
export function groupControl(input: {selectedUnits: number; selectedGroups: string[]; fullySelectedGroups?: string[]; protectedSelection?: boolean}): GroupControlState {
  const groups = input.fullySelectedGroups ?? input.selectedGroups
  if (input.selectedUnits === 0) return {kind: 'group', label: 'Group', disabled: true, reason: 'Select material first'}
  if (groups.length === 1 && input.selectedUnits === 1) return {kind: 'ungroup', label: 'Ungroup', disabled: !!input.protectedSelection, reason: input.protectedSelection ? 'Unlock protected material first' : 'Remove one level'}
  if (input.selectedUnits < 2) return {kind: 'group', label: 'Group', disabled: true, reason: 'Select at least two independent units'}
  return {kind: 'group', label: 'Group', disabled: !!input.protectedSelection, reason: input.protectedSelection ? 'Unlock protected material first' : 'Group the selection'}
}
export type FitMode = 'selection' | 'canvas'
// Q25: Fit selection, then Fit canvas without clearing the selection; a new
// selection restarts at Fit selection and an empty selection always fits canvas.
export function nextFitMode(input: {selection: string[]; previous: {mode: FitMode; selection: string[]} | null}): FitMode {
  if (!input.selection.length) return 'canvas'
  if (!input.previous) return 'selection'
  if (JSON.stringify([...input.previous.selection].sort()) !== JSON.stringify([...input.selection].sort())) return 'selection'
  return input.previous.mode === 'selection' ? 'canvas' : 'selection'
}
export type SectionGearState = {visible: boolean; label: string; disabled: boolean}
// Q24/Q50: section settings sit on the trailing edge, aligned with the existing
// chevrons. The on-canvas action button is removed; the same popover stays
// reachable by right-click and the Details row.
export function sectionGear(input: {collapsed: boolean; locked: boolean}): SectionGearState {
  return {visible: true, label: input.locked ? 'Section settings (locked)' : 'Section settings', disabled: false}
}
// Q24: a section with no selected material can still expose its own gear, but
// creating material inside it requires the owner to select material first.
export function sectionSelectionState(input: {hasSelection: boolean; sectionLocked: boolean; collapsed: boolean}) {
  return {
    gearVisible: true,
    draggable: !input.sectionLocked,
    createMaterial: input.hasSelection && !input.sectionLocked && !input.collapsed,
    resizeVisible: !input.sectionLocked && !input.collapsed,
    deleteEnabled: !input.sectionLocked
  }
}
// Feedback 5: the move handle is removed; dragging the body remains the gesture.
// The resize handle is retained where it is appropriate (direct selection).
export const moveHandleRemoved = true
export function resizeHandleVisible(input: {hideResize?: boolean; locked: boolean; groupDirect?: boolean}) {
  return !input.hideResize && !input.locked && !!input.groupDirect
}

// Resolve the actual selected units, not the number of selected rows. A
// fully selected nested group is one unit at its shallowest complete level.
export function structuralSelection(view:WorkspaceView,ids:readonly string[]){
 const picked=new Set(ids),rows=view.placements.filter(p=>picked.has(p.id)),sections=view.sections??[]
 const groups=new Map<string,string[]>()
 for(const p of view.placements)for(const g of pathOf(p))groups.set(g.id,[...(groups.get(g.id)??[]),p.id])
 const complete=(id:string)=>!!groups.get(id)?.every(p=>picked.has(p))
 const units=rows.map(p=>({p,path:pathOf(p),group:pathOf(p).find(g=>complete(g.id))}))
 const scope=(u:typeof units[number])=>JSON.stringify([u.p.sectionId??null,u.path.slice(0,u.group?u.path.findIndex(g=>g.id===u.group!.id):u.path.length).map(g=>g.id)])
 const protectedSelection=rows.some(p=>{if(p.locked||groupLocked(p))return true;let id=p.sectionId;while(id){const s=sections.find(s=>s.id===id);if(!s||s.locked)return true;id=s.parentId}return false})
 const selectedGroups=[...new Set(units.flatMap(u=>u.group?[u.group.id]:[]))]
 const selectedUnits=new Set(units.map(u=>u.group?'group:'+u.group.id:'placement:'+u.p.id)).size
 const state=groupControl({selectedUnits,selectedGroups,fullySelectedGroups:selectedGroups,protectedSelection})
 if(new Set(units.map(scope)).size>1)return {...state,disabled:true,reason:'Select sibling units in the same container'}
 return state
}

export function sectionStructuralSelection(view:WorkspaceView,ids:readonly string[]){
 const sections=view.sections??[],selected=sections.filter(s=>ids.includes(s.id))
 const descendants=(id:string)=>{const all=new Set([id]);for(let i=0;i<sections.length;i++)for(const s of sections)if(s.parentId&&all.has(s.parentId))all.add(s.id);return all}
 const protectedSelection=selected.some(s=>{const tree=descendants(s.id);let id:string|null=s.id;while(id){const p=sections.find(x=>x.id===id);if(!p||p.locked)return true;id=p.parentId}return sections.some(p=>tree.has(p.id)&&p.locked)||view.placements.some(p=>p.sectionId&&tree.has(p.sectionId)&&(p.locked||groupLocked(p)))})
 const singleGroup=selected.length===1&&sections.some(s=>s.parentId===selected[0].id)
 const state=groupControl({selectedUnits:selected.length,selectedGroups:singleGroup?[selected[0].id]:[],protectedSelection})
 if(new Set(selected.map(s=>s.parentId)).size>1)return {...state,disabled:true,reason:'Select sibling sections'}
 return state
}
