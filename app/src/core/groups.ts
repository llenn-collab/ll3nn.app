import type {Placement,Geometry} from './types'
type Member=Pick<Placement,'groupId'|'groupPath'>
export type Group={id:string;locked:boolean}

// Outermost first. A legacy flat row needs no backfill.
export function pathOf(p:Member):Group[]{
 if(p.groupPath==null)return p.groupId?[{id:p.groupId,locked:false}]:[]
 const path=typeof p.groupPath==='string'&&JSON.parse(p.groupPath)
 if(!Array.isArray(path)||!path.length||path[0]?.id!==p.groupId||
    path.some(g=>!g||typeof g.id!=='string'||!g.id||typeof g.locked!=='boolean')||
    new Set(path.map(g=>g.id)).size!==path.length)throw new Error('Invalid group path')
 return path
}
export const groupLocked=(p:Member)=>pathOf(p).some(g=>g.locked)
export function membership(path:Group[]){
 return {groupId:path[0]?.id??null,groupPath:path.length?JSON.stringify(path):null}
}
export function remap(p:Member,map:Map<string,string>,fresh:()=>string){
 return membership(pathOf(p).map(g=>{
  if(!map.has(g.id))map.set(g.id,fresh())
  return {...g,id:map.get(g.id)!}
 }))
}
type Rect=Geometry&{height:number}
export function frame(items:Rect[],keep?:Rect){
 const x=Math.min(keep?.x??Infinity,...items.map(p=>p.x-24))
 const y=Math.min(keep?.y??Infinity,...items.map(p=>p.y-44))
 return {x,y,width:Math.max(80,keep?keep.x+keep.width-x:0,...items.map(p=>p.x+p.width+24-x)),
 height:Math.max(60,keep?keep.y+keep.height-y:0,...items.map(p=>p.y+p.height+24-y))}
}

export function selectionUnit(all:Placement[],p:Placement,inside:string|null){
 const path=pathOf(p)
 const group=path[path.findIndex(g=>g.id===inside)+1]
 return group?all.filter(q=>pathOf(q).some(g=>g.id===group.id)).map(q=>q.id):[p.id]
}
