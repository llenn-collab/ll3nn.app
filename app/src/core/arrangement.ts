// World-unit geometry. Layout decisions never depend on camera or device pixel scale.
export type LayoutRect={id:string;x:number;y:number;width:number;height:number;locked?:boolean}
export type Axis='x'|'y'
export const FIBONACCI_GAPS=[0,1,2,3,5,8,13,21,34,55,89,144,233,377,610,987,1597,2584,4181,6765] as const
export function nearestFibonacci(n:number):number{
 if(!Number.isFinite(n))throw new Error('Invalid gap')
 return FIBONACCI_GAPS.reduce<number>((a,b)=>Math.abs(n-b)<Math.abs(n-a)?b:a,0)
}
export function edgeGap(a:LayoutRect,b:LayoutRect){
 return {x:Math.max(0,b.x-a.x-a.width,a.x-b.x-b.width),y:Math.max(0,b.y-a.y-a.height,a.y-b.y-b.height)}
}
export function gridShape(n:number){
 if(!Number.isSafeInteger(n)||n<0)throw new Error('Invalid item count')
 if(n<=1)return {columns:n,rows:n}
 const rows=Math.ceil((Math.sqrt(1+4*n)-1)/2)
 return {columns:rows+1,rows}
}
export function compactGrid<T extends LayoutRect>(nodes:T[],origin:{x:number;y:number},gap=13):T[]{
 if(!nodes.length)return []
 const {columns}=gridShape(nodes.length),widths=Array.from({length:columns},(_,c)=>Math.max(0,...nodes.filter((_,i)=>i%columns===c).map(n=>n.width)))
 const xs=widths.map((_,i)=>origin.x+widths.slice(0,i).reduce((a,b)=>a+b+gap,0)),ys=xs.map(()=>origin.y)
 return nodes.map((n,i)=>{const c=i%columns,result={...n,x:xs[c],y:ys[c]};ys[c]+=n.height+gap;return result})
}
const other=(axis:Axis):Axis=>axis==='x'?'y':'x'
const length=(axis:Axis):'width'|'height'=>axis==='x'?'width':'height'
const compare=(axis:Axis)=>(a:LayoutRect,b:LayoutRect)=>a[axis]-b[axis]||a[other(axis)]-b[other(axis)]||a.id.localeCompare(b.id)
const close=(a:number,b:number)=>Math.abs(a-b)<.001
const overlap=(a:LayoutRect,b:LayoutRect)=>a.x+a.width>b.x+.001&&b.x+b.width>a.x+.001&&a.y+a.height>b.y+.001&&b.y+b.height>a.y+.001
const same=(a:LayoutRect,b:LayoutRect)=>close(a.x,b.x)&&close(a.y,b.y)
function checkLocks<T extends LayoutRect>(before:T[],after:T[]){
 for(const n of before)if(n.locked&&!same(n,after.find(a=>a.id===n.id)!))throw new Error('Locked material blocks arrangement')
 return after
}
const line=<T extends LayoutRect>(items:T[],axis:Axis,gap:number):T[]=>{
 if(!items.length)return []
 const sorted=[...items].sort(compare(axis)),cross=other(axis)
 let next=sorted[0][axis];const align=Math.min(...sorted.map(p=>p[cross]))
 return sorted.map(n=>{const p={...n,[axis]:next,[cross]:align};next+=n[length(axis)]+gap;return p})
}
const banded=<T extends LayoutRect>(items:T[],axis:Axis,tolerance:number):T[][]=>{
 const cross=other(axis),out:T[][]=[]
 for(const item of [...items].sort(compare(cross))){
  const b=out.find(v=>Math.abs(item[cross]-v[0][cross])<=tolerance)
  if(b)b.push(item);else out.push([item])
 }
 return out
}
export function tidyUnits<T extends LayoutRect>(items:T[],gap=13):T[]{
 if(items.length<2)return items.map(n=>({...n}))
 // A compact grid is recognized by aligned column tops and exact vertical gaps.
 const columns=banded(items,'y',.001)
 const aligned=columns.length>=2&&columns.some(c=>c.length>=2)&&columns.every(c=>close(c[0].y,Math.min(...items.map(n=>n.y)))&&[...c].sort(compare('y')).slice(1).every((n,i,a)=>{const prev=[...c].sort(compare('y'))[i];return close(n.y-prev.y-prev.height,gap)}))
 const colWidths=columns.map(c=>Math.max(...c.map(n=>n.width)))
 if(aligned&&columns.slice(1).every((c,i)=>close(c[0].x-columns[i][0].x-colWidths[i],gap)))return items.map(n=>({...n}))
 const minX=Math.min(...items.map(n=>n.x)),minY=Math.min(...items.map(n=>n.y))
 const tolerance=Math.max(8,Math.min(34,Math.min(...items.map(n=>Math.min(n.width,n.height)))*.25))
 const rows=banded(items,'x',tolerance),cols=banded(items,'y',tolerance)
 let planned:T[]
 if(rows.length===1)planned=line(items,'x',gap)
 else if(cols.length===1)planned=line(items,'y',gap)
 else if(rows.length<=3&&rows.every(r=>r.length>=2)){
  let y=minY
  planned=rows.flatMap(r=>{const row=line(r,'x',gap).map(n=>({...n,y}));y+=Math.max(...r.map(n=>n.height))+gap;return row})
 }else if(cols.length<=3&&cols.every(c=>c.length>=2)){
  let x=minX
  planned=cols.flatMap(c=>{const column=line(c,'y',gap).map(n=>({...n,x}));x+=Math.max(...c.map(n=>n.width))+gap;return column})
 }else planned=compactGrid([...items].sort(compare('y')),{x:minX,y:minY},gap)
 // Deterministic order independent of selection order. A plan cannot move locked units.
 return checkLocks(items,planned)
}
export function reflowColumn<T extends LayoutRect>(items:T[],id:string,height:number):T[]{
 if(!Number.isFinite(height)||height<=0)throw new Error('Invalid height')
 const sorted=[...items].sort(compare('y')),idx=sorted.findIndex(n=>n.id===id)
 if(idx<0)throw new Error('Missing resize target')
 const changed=sorted[idx],result=sorted.map(n=>({...n}))
 if(changed.locked)throw new Error('Locked material cannot resize')
 result[idx].height=height
 // Follow only the contiguous aligned column; stop at isolated material.
 for(let i=idx+1;i<sorted.length;i++){
  const prev=sorted[i-1],next=sorted[i],gap=next.y-prev.y-prev.height
  if(Math.abs(next.x-changed.x)>1||gap<0||gap>89||!FIBONACCI_GAPS.includes(gap as never))break
  result[i].y=result[i-1].y+result[i-1].height+gap
 }
 checkLocks(items,result)
 for(const p of result)for(const q of result)if(p.id!==q.id&&overlap(p,q)&&!overlap(items.find(n=>n.id===p.id)!,items.find(n=>n.id===q.id)!))throw new Error('Resize would overlap material')
 return items.map(n=>result.find(p=>p.id===n.id)!)
}
export function planReorder<T extends LayoutRect>(items:T[],movingId:string,targetId:string,mode:'swap'|'before'|'after',axis:Axis,gap=13):T[]{
 const sorted=[...items].sort(compare(axis)),from=sorted.findIndex(p=>p.id===movingId),to=sorted.findIndex(p=>p.id===targetId)
 if(from<0||to<0||from===to)throw new Error('Invalid reorder targets')
 const ordered=[...sorted]
 if(mode==='swap'){
  ;[ordered[from],ordered[to]]=[ordered[to],ordered[from]]
 }else{
  const [moving]=ordered.splice(from,1),index=ordered.findIndex(p=>p.id===targetId)+(mode==='after'?1:0)
  ordered.splice(index,0,moving)
 }
 let pos=sorted[0][axis]
 const result=ordered.map(p=>{const r={...p,[axis]:pos};pos+=p[length(axis)]+gap;return r})
 return checkLocks(items,result)
}
