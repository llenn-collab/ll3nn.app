// World-unit geometry. Layout decisions never depend on camera or device pixel scale.
export type LayoutRect={id:string;x:number;y:number;width:number;height:number;locked?:boolean}
export type Axis='x'|'y'
export function edgeGap(a:LayoutRect,b:LayoutRect){
 return {x:Math.max(0,b.x-a.x-a.width,a.x-b.x-b.width),y:Math.max(0,b.y-a.y-a.height,a.y-b.y-b.height)}
}
export function gridShape(n:number){
 if(!Number.isSafeInteger(n)||n<0)throw new Error('Invalid item count')
 if(n<=1)return {columns:n,rows:n}
 const rows=Math.ceil((Math.sqrt(1+4*n)-1)/2)
 return {columns:rows+1,rows}
}
export function compactGrid<T extends LayoutRect>(nodes:T[],origin:{x:number;y:number},gap:GapRule<T>=13):T[]{
 if(!nodes.length)return []
 const {columns}=gridShape(nodes.length),bands=Array.from({length:columns},(_,c)=>nodes.filter((_,i)=>i%columns===c)),widths=bands.map(b=>Math.max(0,...b.map(n=>n.width)))
 const xs=[origin.x];for(let i=1;i<columns;i++)xs.push(xs[i-1]+widths[i-1]+bandGap(gap,'x',bands[i-1],bands[i]))
 const ys=xs.map(()=>origin.y)
 return nodes.map((n,i)=>{const c=i%columns,result={...n,x:xs[c],y:ys[c]};ys[c]+=n.height+(nodes[i+columns]?pairGap(gap,'y',n,nodes[i+columns]):0);return result})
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
export type GapRule<T extends LayoutRect=LayoutRect>=number|((axis:Axis,before:T,after:T)=>number)
const pairGap=<T extends LayoutRect>(rule:GapRule<T>,axis:Axis,a:T,b:T)=>typeof rule==='number'?rule:rule(axis,a,b)
const bandGap=<T extends LayoutRect>(rule:GapRule<T>,axis:Axis,a:T[],b:T[])=>typeof rule==='number'?rule:Math.max(0,...a.flatMap(p=>b.map(q=>pairGap(rule,axis,p,q))))
const line=<T extends LayoutRect>(items:T[],axis:Axis,gap:GapRule<T>):T[]=>{
 if(!items.length)return []
 const sorted=[...items].sort(compare(axis)),cross=other(axis)
 let next=sorted[0][axis];const align=Math.min(...sorted.map(p=>p[cross]))
 return sorted.map((n,i)=>{const p={...n,[axis]:next,[cross]:align};next+=n[length(axis)]+(sorted[i+1]?pairGap(gap,axis,n,sorted[i+1]):0);return p})
}
const banded=<T extends LayoutRect>(items:T[],axis:Axis,tolerance:number):T[][]=>{
 const cross=other(axis),out:T[][]=[]
 for(const item of [...items].sort(compare(cross))){
  const b=out.find(v=>Math.abs(item[cross]-v[0][cross])<=tolerance)
  if(b)b.push(item);else out.push([item])
 }
 return out
}
export function tidyUnits<T extends LayoutRect>(items:T[],gap:GapRule<T>=13):T[]{
 if(items.length<2)return items.map(n=>({...n}))
 // A compact grid is recognized by aligned column tops and exact vertical gaps.
 const columns=banded(items,'y',.001)
 const aligned=columns.length>=2&&columns.some(c=>c.length>=2)&&columns.every(c=>close(c[0].y,Math.min(...items.map(n=>n.y)))&&[...c].sort(compare('y')).slice(1).every((n,i,a)=>{const prev=[...c].sort(compare('y'))[i];return close(n.y-prev.y-prev.height,pairGap(gap,'y',prev,n))}))
 const colWidths=columns.map(c=>Math.max(...c.map(n=>n.width)))
 if(aligned&&columns.slice(1).every((c,i)=>close(c[0].x-columns[i][0].x-colWidths[i],bandGap(gap,'x',columns[i],c))))return items.map(n=>({...n}))
 const minX=Math.min(...items.map(n=>n.x)),minY=Math.min(...items.map(n=>n.y))
 const tolerance=Math.max(8,Math.min(34,Math.min(...items.map(n=>Math.min(n.width,n.height)))*.25))
 const rows=banded(items,'x',tolerance),cols=banded(items,'y',tolerance)
 let planned:T[]
 if(rows.length===1)planned=line(items,'x',gap)
 else if(cols.length===1)planned=line(items,'y',gap)
 else if(rows.length<=3&&rows.every(r=>r.length>=2)){
  let y=minY
  planned=rows.flatMap((r,i)=>{const row=line(r,'x',gap).map(n=>({...n,y}));y+=Math.max(...r.map(n=>n.height))+(rows[i+1]?bandGap(gap,'y',r,rows[i+1]):0);return row})
 }else if(cols.length<=3&&cols.every(c=>c.length>=2)){
  let x=minX
  planned=cols.flatMap((c,i)=>{const column=line(c,'y',gap).map(n=>({...n,x}));x+=Math.max(...c.map(n=>n.width))+(cols[i+1]?bandGap(gap,'x',c,cols[i+1]):0);return column})
 }else planned=compactGrid([...items].sort(compare('y')),{x:minX,y:minY},gap)
 // Deterministic order independent of selection order. A plan cannot move locked units.
 return checkLocks(items,planned)
}
export function planReorder<T extends LayoutRect>(items:T[],movingId:string,targetId:string,mode:'swap'|'before'|'after',axis:Axis,gap:GapRule<T>=13):T[]{
 const sorted=[...items].sort(compare(axis)),from=sorted.findIndex(p=>p.id===movingId),to=sorted.findIndex(p=>p.id===targetId)
 if(from<0||to<0||from===to)throw new Error('Invalid reorder targets')
 const ordered=[...sorted]
 if(mode==='swap'){
  ;[ordered[from],ordered[to]]=[ordered[to],ordered[from]]
  // Prefer a true slot swap when the visible rectangles fit. In particular,
  // don't repack an already stationary locked middle item just to equalize gaps.
  const slots=ordered.map((p,i)=>({...p,x:sorted[i].x,y:sorted[i].y}))
  if(!slots.some(p=>slots.some(q=>p.id!==q.id&&overlap(p,q)&&!overlap(items.find(r=>r.id===p.id)!,items.find(r=>r.id===q.id)!))))return checkLocks(items,slots)
 }else{
  const [moving]=ordered.splice(from,1),index=ordered.findIndex(p=>p.id===targetId)+(mode==='after'?1:0)
  ordered.splice(index,0,moving)
 }
 let pos=sorted[0][axis]
 const result=ordered.map((p,i)=>{const r={...p,[axis]:pos};pos+=p[length(axis)]+(ordered[i+1]?pairGap(gap,axis,p,ordered[i+1]):0);return r})
 return checkLocks(items,result)
}

export type GapMeasurement={axis:Axis;distance:number;from:{x:number;y:number};to:{x:number;y:number};targetId:string}
export function measureGaps(source:LayoutRect,targets:LayoutRect[],nearest=true):GapMeasurement[]{
 const result:GapMeasurement[]=[]
 for(const axis of ['y','x'] as const)for(const sign of [-1,1] as const){
  const cross=other(axis),dim=length(axis),cd=length(cross)
  const candidates=targets.filter(t=>t.id!==source.id).flatMap(t=>{
   const a=source[axis]+(sign>0?source[dim]:0),b=t[axis]+(sign>0?0:t[dim]),distance=(b-a)*sign
   const start=Math.max(source[cross],t[cross]),end=Math.min(source[cross]+source[cd],t[cross]+t[cd])
   if(distance<0||(nearest&&end<start))return []
   const mid=end>=start?(start+end)/2:(source[cross]+source[cd]/2+t[cross]+t[cd]/2)/2
   return [{axis,distance,from:{[axis]:a,[cross]:mid} as {x:number;y:number},to:{[axis]:b,[cross]:mid} as {x:number;y:number},targetId:t.id}]
  }).sort((a,b)=>a.distance-b.distance||a.targetId.localeCompare(b.targetId))
  if(candidates.length)result.push(candidates[0])
 }
 return result
}
export function sharedColumn<T extends LayoutRect>(items:T[],id:string):T[]{
 const p=items.find(n=>n.id===id)
 if(!p||p.locked)return []
 const sorted=items.filter(n=>Math.abs(n.x-p.x)<=3).sort(compare('y')),i=sorted.findIndex(n=>n.id===id)
 const contiguous=(a:T,b:T)=>!a.locked&&!b.locked&&b.y-a.y-a.height>=-.75&&b.y-a.y-a.height<=89
 let start=i,end=i
 while(start>0&&contiguous(sorted[start-1],sorted[start]))start--
 while(end<sorted.length-1&&contiguous(sorted[end],sorted[end+1]))end++
 return sorted.slice(start,end+1)
}
export function resizeColumn<T extends LayoutRect>(items:T[],width:number,heights:Record<string,number>):T[]{
 if(!Number.isFinite(width)||width<80||width>100000)throw new Error('Invalid shared width')
 const sorted=[...items].sort(compare('y'));let y=sorted[0]?.y??0
 return sorted.map((p,i)=>{
  if(p.locked)throw new Error('Locked material blocks resize')
  const height=heights[p.id]??p.height
  if(!Number.isFinite(height)||height<=0)throw new Error('Invalid height')
  if(i)y+=Math.max(0,p.y-sorted[i-1].y-sorted[i-1].height)
  const r={...p,width,height,y};y+=height;return r
 })
}
export type DropMode='swap'|'before'|'after'
export function dropMode(target:LayoutRect,point:{x:number;y:number},axis:Axis):DropMode|null{
 const cross=other(axis),dim=length(axis),cd=length(cross)
 if(point[axis]<target[axis]||point[axis]>target[axis]+target[dim]||point[cross]<target[cross]||point[cross]>target[cross]+target[cd])return null
 const ratio=(point[axis]-target[axis])/target[dim]
 return ratio<.23?'before':ratio>.77?'after':'swap'
}
export function arrangementAxis(items:LayoutRect[]):Axis|'grid'{
 const tolerance=Math.max(8,Math.min(34,Math.min(...items.map(n=>Math.min(n.width,n.height)))*.25))
 if(banded(items,'x',tolerance).length===1)return 'x'
 if(banded(items,'y',tolerance).length===1)return 'y'
 return 'grid'
}
// Direct hits win. Only a bounded corridor between neighbouring visible units
// is an insertion zone; distant or off-row empty space remains free placement.
export function dropTarget<T extends LayoutRect>(items:T[],movingId:string,point:{x:number;y:number}):{target:T;mode:DropMode;axis:Axis}|null{
 const arrangement=arrangementAxis(items),axis=arrangement==='grid'?'x':arrangement,cross=other(axis),dim=length(axis),cd=length(cross)
 const peers=items.filter(p=>p.id!==movingId)
 const direct=peers.filter(p=>dropMode(p,point,axis)!==null).sort((a,b)=>a.width*a.height-b.width*b.height||a.id.localeCompare(b.id))[0]
 if(direct)return {target:direct,mode:dropMode(direct,point,axis)!,axis}
 const aligned=peers.filter(p=>point[cross]>=p[cross]&&point[cross]<=p[cross]+p[cd]).sort(compare(axis))
 for(let i=1;i<aligned.length;i++){
  const left=aligned[i-1],right=aligned[i],end=left[axis]+left[dim],gap=right[axis]-end
  if(gap>0&&gap<=89&&point[axis]>=end&&point[axis]<=right[axis])return {target:right,mode:'before',axis}
 }
 return null
}
export function planDrop<T extends LayoutRect>(items:T[],movingId:string,targetId:string,mode:DropMode,gap:GapRule<T>=13):T[]{
 const axis=arrangementAxis(items)
 if(axis!=='grid')return planReorder(items,movingId,targetId,mode,axis,gap)
 const sorted=[...items].sort(compare('y')),from=sorted.findIndex(n=>n.id===movingId),to=sorted.findIndex(n=>n.id===targetId)
 if(from<0||to<0||from===to)throw new Error('Invalid reorder targets')
 const ordered=[...sorted]
 if(mode==='swap'){
  ;[ordered[from],ordered[to]]=[ordered[to],ordered[from]]
  const next=ordered.map((p,i)=>({...p,x:sorted[i].x,y:sorted[i].y}))
  for(const p of next)for(const q of next)if(p.id!==q.id&&overlap(p,q)&&!overlap(items.find(n=>n.id===p.id)!,items.find(n=>n.id===q.id)!))throw new Error('Swap would overlap material')
  return checkLocks(items,next)
 }
 const [moving]=ordered.splice(from,1)
 ordered.splice(ordered.findIndex(p=>p.id===targetId)+(mode==='after'?1:0),0,moving)
 return checkLocks(items,compactGrid(ordered,{x:Math.min(...items.map(p=>p.x)),y:Math.min(...items.map(p=>p.y))},gap))
}
export type LayoutChange={id:string;expected:{x:number;y:number;width:number;revisionId:string};geometry:{x:number;y:number;width:number}}

// Measured pre-edit heights and the post-edit height are world units, not screen pixels.
export type ReflowMeasurement={before:Record<string,number>;after:number}
export function validateReflowMeasurement(value:unknown):ReflowMeasurement{
 const valid=(n:unknown)=>typeof n==='number'&&Number.isFinite(n)&&n>0&&n<=100000
 if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).some(k=>k!=='before'&&k!=='after'))throw Error('Invalid reflow measurement')
 const {before,after}=value as ReflowMeasurement
 if(!before||typeof before!=='object'||Array.isArray(before)||!Object.values(before).every(valid)||!valid(after))throw Error('Invalid reflow measurement')
 return {before,after}
}
// Collective scale changes only the selected members.
type ScaleMember=LayoutRect&{groupId:string|null;groupPath?:string|null;sectionId?:string|null}
export function planCollectiveScale<T extends ScaleMember>(items:T[],ids:string[],anchor:{x:number;y:number},delta:{x:number;y:number},factor:number,afterHeights?:Record<string,number>):T[]{
 const selected=new Set(ids),members=items.filter(p=>selected.has(p.id))
 if(members.length!==selected.size||!members.length||!Number.isFinite(factor)||factor<=0)throw new Error('Invalid collective scale')
 const scaled=members.map(p=>({...p,x:anchor.x+(p.x-anchor.x)*factor+delta.x,y:anchor.y+(p.y-anchor.y)*factor+delta.y,width:p.width*factor,height:afterHeights?.[p.id]??p.height*factor}))
 if(scaled.some(p=>!Number.isFinite(p.height)||p.height<=0||p.height>100000))throw new Error('Invalid measured height')
 return scaled
}

// Find the closest clear top-left for an automatic batch. Expand each obstacle
// into the forbidden origin region; project onto every x boundary (and the
// preferred x). At each x, merge overlapping open y intervals and take the
// closest available endpoint. Boundary contact is allowed at exactly gap.
export function nearestFreeOrigin(origin:{x:number;y:number},size:{width:number;height:number},occupied:Pick<LayoutRect,'x'|'y'|'width'|'height'>[],gap=8):{x:number;y:number}{
 const blocked=occupied.map(p=>({left:p.x-size.width-gap,right:p.x+p.width+gap,top:p.y-size.height-gap,bottom:p.y+p.height+gap}))
 if(!blocked.some(p=>origin.x>p.left&&origin.x<p.right&&origin.y>p.top&&origin.y<p.bottom))return {...origin}
 const xs=[...new Set([origin.x,...blocked.flatMap(p=>[p.left,p.right])])].sort((a,b)=>Math.abs(a-origin.x)-Math.abs(b-origin.x)||a-b)
 let best={x:origin.x,y:origin.y},distance=Infinity
 const consider=(x:number,y:number)=>{
  const d=(x-origin.x)**2+(y-origin.y)**2
  if(d<distance||d===distance&&(x<best.x||x===best.x&&y<best.y)){best={x,y};distance=d}
 }
 for(const x of xs){
  if((x-origin.x)**2>distance)break
  const intervals=blocked.filter(p=>x>p.left&&x<p.right).sort((a,b)=>a.top-b.top||a.bottom-b.bottom)
  const merged:{top:number;bottom:number}[]=[]
  for(const p of intervals){
   const last=merged.at(-1)
   if(last&&p.top<last.bottom)last.bottom=Math.max(last.bottom,p.bottom)
   else merged.push({top:p.top,bottom:p.bottom})
  }
  const hit=merged.find(p=>origin.y>p.top&&origin.y<p.bottom)
  if(hit){consider(x,hit.top);consider(x,hit.bottom)}
  else consider(x,origin.y)
 }
 return best
}
