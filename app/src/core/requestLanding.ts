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
 // An authored group is one rigid grid unit; its local member offsets survive.
 const units:{x:number;y:number;width:number;height:number;members:number[]}[]=[]
 const grouped=new Map<string,number[]>()
 items.forEach((p,i)=>{if(p.groupId){const list=grouped.get(p.groupId)??[];list.push(i);grouped.set(p.groupId,list)}})
 const seen=new Set<string>()
 items.forEach((p,i)=>{
  if(p.groupId&&seen.has(p.groupId))return
  const members=p.groupId?grouped.get(p.groupId)!:[i]
  if(p.groupId)seen.add(p.groupId)
  const x=Math.min(...members.map(j=>items[j].x??0)),y=Math.min(...members.map(j=>items[j].y??0))
  const width=Math.max(...members.map(j=>(items[j].x??0)+items[j].width))-x
  const height=Math.max(...members.map(j=>(items[j].y??0)+estimatePortableHeight(items[j])))-y
  units.push({x,y,width,height,members})
 })
 const placed=compactGrid(units.map((p,i)=>({...p,id:String(i)})),{x:0,y:0},gap)
 const grid:Geometry[]=Array(items.length)
 for(const p of placed){const original=units[Number(p.id)]
  for(const j of p.members)grid[j]={x:p.x+(items[j].x??0)-original.x,y:p.y+(items[j].y??0)-original.y,width:items[j].width}
 }
 const width=Math.max(...placed.map(p=>p.x+p.width)),height=Math.max(...placed.map(p=>p.y+p.height))
 const preferred={x:(400-camera.x)/camera.scale-width/2,y:(300-camera.y)/camera.scale-height/2}
 const origin=nearestFreeOrigin(preferred,{width,height},occupied,gap)
 return grid.map(p=>({...p,x:p.x+origin.x,y:p.y+origin.y}))
}
