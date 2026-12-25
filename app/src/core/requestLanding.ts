import type {Library} from './library'
import {estimatePortableHeight} from './portable'
import type {Geometry,Placement} from './types'

type Capture=Pick<Placement,'width'|'content'|'kind'>&Partial<Pick<Placement,'groupId'|'x'|'y'>>
export function requestLanding(l:Library,id:string,items:Capture[]):Geometry[]{
 if(!items.length)return []
 const view=l.readWorkspace(id)
 const occupied=[...view.placements.map(p=>({...p,height:estimatePortableHeight(p)})),...view.sections??[]]
 const camera=l.getSetting<Record<string,{x:number;y:number;scale:number}>>('cameras',{})[id]??{x:0,y:0,scale:1}
 const gap=8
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
 let rows=1
 while(rows*(rows+1)<units.length)rows++
 const cols=Math.min(units.length,rows+1)
 const widths=Array<number>(cols).fill(0),bottom=widths.slice()
 units.forEach((p,i)=>{widths[i%cols]=Math.max(widths[i%cols],p.width)})
 const left=(n:number)=>widths.slice(0,n).reduce((a,w)=>a+w+gap,0)
 const grid:Geometry[]=Array(items.length)
 units.forEach((p,i)=>{
  const col=i%cols,y=bottom[col]
  bottom[col]+=p.height+gap
  for(const j of p.members)grid[j]={x:left(col)+(items[j].x??0)-p.x,y:y+(items[j].y??0)-p.y,width:items[j].width}
 })
 const width=left(cols)-gap,height=Math.max(...bottom)-gap
 const x=(400-camera.x)/camera.scale-width/2,y=(300-camera.y)/camera.scale-height/2
 // Try each obstacle edge in increasing distance from the saved view.
 const candidates=[{x,y},...occupied.flatMap(b=>[
  {x:b.x+b.width+gap,y},{x:b.x-width-gap,y},{x,y:b.y+b.height+gap},{x,y:b.y-height-gap}
 ])]
 const distance=(p:{x:number;y:number})=>Math.hypot(p.x-x,p.y-y)
 const origin=candidates.sort((a,b)=>distance(a)-distance(b)).find(p=>occupied.every(b=>
  p.x+width+gap<=b.x||p.x>=b.x+b.width+gap||p.y+height+gap<=b.y||p.y>=b.y+b.height+gap))!
 return grid.map(p=>({...p,x:p.x+origin.x,y:p.y+origin.y}))
}
