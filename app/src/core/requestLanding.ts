import {compactGrid,nearestFreeOrigin} from './arrangement'
import type {Library} from './library'
import {estimatePortableHeight} from './portable'
import type {Geometry,Placement} from './types'

type Capture=Pick<Placement,'width'|'content'|'kind'>&Partial<Pick<Placement,'groupId'|'x'|'y'>>
export function requestLanding(l:Library,id:string,items:Capture[]):Geometry[]{
 if(!items.length)return []
 const view=l.readWorkspace(id)
 const occupied=[...view.placements.map(p=>({...p,height:estimatePortableHeight(p)})),...view.sections??[]]
 const camera=l.getSetting<Record<string,{x:number;y:number;scale:number}>>('cameras',{})[id]??{x:0,y:0,scale:1}
 const gap=l.preferredPlacementGap()??8
 const placed=compactGrid(items.map((p,i)=>({id:String(i),x:0,y:0,width:p.width,height:estimatePortableHeight(p)})),{x:0,y:0},gap)
 const width=Math.max(...placed.map(p=>p.x+p.width)),height=Math.max(...placed.map(p=>p.y+p.height))
 const preferred={x:(400-camera.x)/camera.scale-width/2,y:(300-camera.y)/camera.scale-height/2}
 const origin=nearestFreeOrigin(preferred,{width,height},occupied,gap)
 const grid:Geometry[]=Array(items.length)
 for(const p of placed)grid[Number(p.id)]={x:p.x+origin.x,y:p.y+origin.y,width:p.width}
 return grid
}
