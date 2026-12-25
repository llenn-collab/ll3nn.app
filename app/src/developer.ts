export type Box={x:number;y:number;width:number;height:number}
export type Part={kind:string;name:string;box:Box;source?:string;layer?:number;group?:number}
export type Note={target:string;state:string;comment:string;measurement:string;steps:string;image:string;refs:string[];box:Box}
export function shortcut(e:Pick<KeyboardEvent,'code'|'metaKey'|'ctrlKey'|'shiftKey'|'altKey'>){
 return e.code==='KeyD'&&(e.metaKey!==e.ctrlKey)&&e.shiftKey&&!e.altKey
}
export function hit(parts:Part[],x:number,y:number){
 const found=parts.filter(({box:b,kind})=>{
  const pad=kind==='Snapping guide'||kind==='Divider'||kind==='Section border'?3:0
  return x>=b.x-pad&&x<b.x+b.width+pad&&y>=b.y-pad&&y<b.y+b.height+pad
 })
 const groups=new Set(found.map(p=>p.group).filter(Boolean))
 for(const p of parts){
  if(p.group&&groups.has(p.group)&&!found.includes(p))found.push(p)
 }
 const rank=(p:Part)=>p.kind==='Panel'?4:p.kind==='Container'?3:['Icon','Label'].includes(p.kind)?2:p.kind==='Control'?1:0
 found.sort((a,b)=>(b.layer??0)-(a.layer??0)||rank(a)-rank(b)||a.box.width*a.box.height-b.box.width*b.box.height)
 return found.filter(p=>p.layer===found[0].layer)
}
export function crop(b:Box,w:number,h:number,pad=0):Box{
 const x=Math.max(0,Math.floor(b.x-pad)),y=Math.max(0,Math.floor(b.y-pad))
 return {x,y,width:Math.min(w,Math.ceil(b.x+b.width+pad))-x,height:Math.min(h,Math.ceil(b.y+b.height+pad))-y}
}
