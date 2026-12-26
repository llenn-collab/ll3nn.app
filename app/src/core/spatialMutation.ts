import {buildSpatialScopes,unitRects,type SpatialInput,type SpacingPolicy} from './spatialGrammar'
import {planBatchTranslation} from './planner'
import {estimatePortableHeight} from './portable'
import type {WorkspaceView} from './types'

export type SpatialTranslation={id:string;dx:number;dy:number}
export function spatialInput(view:WorkspaceView,measured:Record<string,number>={}):SpatialInput{
 const heights=Object.fromEntries(view.placements.map(p=>{const h=measured[p.id];return [p.id,typeof h==='number'&&Number.isFinite(h)&&h>0&&h<=100000?h:estimatePortableHeight(p)]}))
 return {placements:view.placements,sections:view.sections,heights}
}
function rootSelection(input:SpatialInput,ids:string[]){
 const selected=new Set(ids),scope=buildSpatialScopes(input)[0]
 const moving=scope.units.filter(u=>u.kind!=='section'&&u.members.some(id=>selected.has(id)))
 return selected.size&&selected.size===ids.length&&!moving.some(u=>u.members.some(id=>!selected.has(id)))&&moving.flatMap(u=>u.members).length===selected.size?{scope,moving}:null
}
export function isRootTranslationSelection(input:SpatialInput,ids:string[]){return !!rootSelection(input,ids)}
function planTranslations(scope:ReturnType<typeof buildSpatialScopes>[number],moving:typeof scope.units,delta:{x:number;y:number},policy:SpacingPolicy,creating=false){
 if(!Number.isFinite(delta.x)||!Number.isFinite(delta.y))throw new Error('Invalid spatial translation')
 if(!creating&&moving.some(u=>u.locked))throw new Error('Unlock protected material first')
 const movingIds=new Set(moving.map(u=>u.id)),rects=unitRects(scope)
 const fixed=rects.filter(u=>!movingIds.has(u.id))
 const desired=rects.filter(u=>movingIds.has(u.id)).map(u=>({...u,x:u.x+delta.x,y:u.y+delta.y}))
 const planned=planBatchTranslation(fixed,desired,policy,2048,creating?fixed:rects)
 const byId=new Map(planned.map(u=>[u.id,u]))
 return moving.map(u=>{const p=byId.get(u.id)!;return {unit:u,dx:p.x-u.x,dy:p.y-u.y}})
}

// The same frozen world-coordinate input is usable by the renderer and Library.
// A rigid selection may contain independent placements and complete root groups;
// the actual sibling envelopes (not the bounding box of a multi-selection)
// are tested. No partial group is silently moved.
export function planRootTranslation(input:SpatialInput,ids:string[],delta:{x:number;y:number},policy:SpacingPolicy,creating=false):SpatialTranslation[] {
 const selection=rootSelection(input,ids)
 if(!selection)throw new Error('Select complete root spatial units')
 return planTranslations(selection.scope,selection.moving,delta,policy,creating).flatMap(({unit,dx,dy})=>unit.members.map(id=>({id,dx,dy})))
}
export function planRootSectionTranslation(input:SpatialInput,id:string,delta:{x:number;y:number},policy:SpacingPolicy):{x:number;y:number}{
 const scope=buildSpatialScopes(input)[0],unit=scope.units.find(u=>u.kind==='section'&&u.members[0]===id)
 if(!unit)throw new Error('Select a root section')
 const [plan]=planTranslations(scope,[unit],delta,policy)
 return {x:plan.dx,y:plan.dy}
}
