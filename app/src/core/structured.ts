import type {Document} from './types'
export type CellStyle={bold?:boolean;italic?:boolean;align?:'left'|'center'|'right'}
export type Span={r:number;c:number;h:number;w:number}
export type Table={format?:'simple';columnHeader?:boolean;auto?:boolean[];merges?:Span[];kind:'table';rows:string[][];header:boolean;widths:number[];styles?:(CellStyle|null)[][];heights?:number[]}
export type Checklist={kind:'checklist';items:{text:string;checked:boolean;indent:number}[];hideCompleted:boolean}
export type Code={kind:'code';source:string;language:string;wrap:boolean;numbers:boolean;collapsed:boolean}
export type Structured=Table|Checklist|Code
const invalid=():never=>{throw new Error('Invalid structured element')}
const obj=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v)
const bool=(v:unknown)=>typeof v==='boolean'
const str=(v:unknown)=>typeof v==='string'&&v.length<=1_000_000
const integer=(v:unknown,min:number,max:number)=>typeof v==='number'&&Number.isInteger(v)&&v>=min&&v<=max
export function validateStructured(v:unknown):Structured{
 if(!obj(v))return invalid()
 switch(v.kind){
  case 'table':{
   const rows=v.rows,widths=v.widths
   if(!Array.isArray(rows)||!rows.length||rows.length>2000||!Array.isArray(rows[0])||!rows[0].length||rows[0].length>100||!rows.every(r=>Array.isArray(r)&&r.length===rows[0].length&&r.every(str))||!Array.isArray(widths)||widths.length!==rows[0].length||!widths.every(n=>integer(n,48,1000))||!bool(v.header))return invalid()
   if(v.format!==undefined&&v.format!=='simple')return invalid()
   if(v.format==='simple'&&(v.header!==false||v.columnHeader===true||v.merges!==undefined||v.styles!==undefined||v.heights!==undefined||!Array.isArray(v.auto)||!v.auto.every(a=>a===true)))return invalid()
   if(v.columnHeader!==undefined&&!bool(v.columnHeader))return invalid()
   if(v.auto!==undefined&&(!Array.isArray(v.auto)||v.auto.length!==widths.length||!v.auto.every(bool)))return invalid()
   if(v.merges!==undefined){
    if(!Array.isArray(v.merges))return invalid()
    const seen=new Set<number>()
    for(const m of v.merges){
     if(!obj(m)||!integer(m.r,0,rows.length-1)||!integer(m.c,0,widths.length-1))return invalid()
     const {r,c,h,w}=m as Span
     if(!integer(h,1,rows.length-r)||!integer(w,1,widths.length-c)||h*w===1)return invalid()
     for(let i=r;i<r+h;i++)for(let j=c;j<c+w;j++){
      const key=i*100+j
      if(seen.has(key))return invalid()
      seen.add(key)
     }
    }
   }
   if(v.heights!==undefined&&(!Array.isArray(v.heights)||v.heights.length!==rows.length||!v.heights.every(n=>integer(n,24,1000))))return invalid()
   const validStyle=(style:unknown)=>style===null||obj(style)&&Object.keys(style).every(k=>['bold','italic','align'].includes(k))&&(style.bold===undefined||bool(style.bold))&&(style.italic===undefined||bool(style.italic))&&(style.align===undefined||['left','center','right'].includes(String(style.align)))
   if(v.styles!==undefined&&(!Array.isArray(v.styles)||v.styles.length!==rows.length||!v.styles.every(r=>Array.isArray(r)&&r.length===rows[0].length&&r.every(validStyle))))return invalid()
   break
  }
  case 'checklist':
   if(!Array.isArray(v.items)||!v.items.length||v.items.length>2000||!v.items.every(i=>obj(i)&&str(i.text)&&bool(i.checked)&&integer(i.indent,0,8))||!bool(v.hideCompleted))return invalid()
   break
  case 'code':
   if(!str(v.source)||typeof v.language!=='string'||!/^[\w+#.-]{1,40}$/.test(v.language)||![v.wrap,v.numbers,v.collapsed].every(bool))return invalid()
   break
  default:return invalid()
 }
 return v as Structured
}
export function structuredDocument(value:Structured):Document{
 const v=validateStructured(value)
 return {type:'doc',content:[{type:'structuredElement',attrs:{...v}}]}
}
export function readStructured(doc:Document):Structured|null{
 const nodes=doc.content??[]
 if(nodes.some(n=>n.type==='structuredElement')){
  if(nodes.length!==1||nodes[0].type!=='structuredElement')return invalid()
  return validateStructured(nodes[0].attrs)
 }
 return null
}
export function structuredText(v:Structured):string{
 switch(v.kind){case 'code':return v.source;case 'table':return v.rows.map(r=>r.join('\t')).join('\n');case 'checklist':return v.items.map(i=>'  '.repeat(i.indent)+(i.checked?'- [x] ':'- [ ] ')+i.text).join('\n')}
}
export function formatTableCell(v:Table,row:number,column:number,patch:CellStyle):Table{
 if(!integer(row,0,v.rows.length-1)||!integer(column,0,v.widths.length-1))return invalid()
 const styles=v.rows.map((r,i)=>r.map((_,j)=>i===row&&j===column?{...v.styles?.[i]?.[j],...patch}:v.styles?.[i]?.[j]??null))
 return validateStructured({...v,styles}) as Table
}
export function sortTable(v:Table,column:number,direction:'asc'|'desc'):Table{
 if(!integer(column,0,v.widths.length-1)||!['asc','desc'].includes(direction))return invalid()
 const ids=v.rows.map((_,i)=>i),head=v.header?ids.slice(0,1):[],tail=ids.slice(head.length).sort((a,b)=>(direction==='asc'?1:-1)*v.rows[a][column].localeCompare(v.rows[b][column],undefined,{numeric:true}))
 const order=[...head,...tail]
 return permute(v,"row",order)
}
function reorderRows(v:Table,order:number[]){
 return {...v,rows:order.map(i=>v.rows[i]),...(v.styles?{styles:order.map(i=>v.styles![i])}:{}),...(v.heights?{heights:order.map(i=>v.heights![i])}:{})}
}
export function resizeTable(v:Table,rows:number,columns:number):Table{
 if(!integer(rows,1,2000)||!integer(columns,1,100))return invalid()
 if(v.merges?.some(m=>m.r+m.h>rows||m.c+m.w>columns))throw Error('Split merged cells before shrinking')
 return {...v,...(v.auto?{auto:Array.from({length:columns},(_,i)=>v.auto?.[i]??true)}:{}),rows:Array.from({length:rows},(_,r)=>Array.from({length:columns},(_,c)=>v.rows[r]?.[c]??'')),widths:Array.from({length:columns},(_,c)=>v.widths[c]??128),...(v.styles?{styles:Array.from({length:rows},(_,r)=>Array.from({length:columns},(_,c)=>v.styles?.[r]?.[c]??null))}:{}),...(v.heights?{heights:Array.from({length:rows},(_,r)=>v.heights?.[r]??36)}:{})}
}
export function detectCodeLanguage(source:string){
 const s=source.trim();if(!s)return 'text'
 if(/^[{\[]/.test(s))try{JSON.parse(s);return 'json'}catch{}
 if(/^<(?:!DOCTYPE|html|[a-z][\w-]*[\s>])/i.test(s))return 'html'
 if(/^(?:SELECT\b[\s\S]+\bFROM\b|(?:INSERT INTO|CREATE TABLE|UPDATE|DELETE FROM)\b)/i.test(s))return 'sql'
 if(/(?:^|\n)\s*(?:def\s+\w+\([^)]*\)\s*:|from\s+\w+\s+import\s+|class\s+\w+\([^)]*\)\s*:)/.test(s))return 'python'
 if(/(?:^|\n)\s*(?:interface\s+\w+|type\s+\w+\s*=|(?:const|let)\s+\w+\s*:\s*[\w[]+)/.test(s))return 'typescript'
 if(/(?:^|\n)\s*(?:(?:const|let|var)\s+\w+\s*=|function\s+\w+\s*\(|import\s+.+\s+from\s+|console\.log\()/m.test(s))return 'javascript'
 if(/^#!.*(?:bash|sh|zsh)/.test(s))return 'bash'
 if(/^[.#][\w-]+\s*\{[\s\S]*[\w-]+\s*:[^}]+}/.test(s))return 'css'
 return 'text'
}
export function initialStructured(kind:Structured['kind'],[rows,columns]:[number,number]=[2,2]):Document{
 if(kind==='table'){
  if(!integer(rows,1,2000)||!integer(columns,1,100))return invalid()
  return structuredDocument({kind,format:'simple',header:false,rows:Array.from({length:rows},()=>Array(columns).fill('')),
   widths:Array(columns).fill(128),auto:Array(columns).fill(true)})
 }
 return structuredDocument(kind==='checklist'?{kind,items:[{text:'',checked:false,indent:0}],hideCompleted:false}:{kind,source:'',language:'auto',wrap:true,numbers:false,collapsed:false})
}
export function parseCSV(source:string,delimiter=','):string[][]{
 if(typeof source!=='string'||source.length>8_000_000)throw new Error('CSV exceeds size limit')
 const rows:string[][]=[];let row:string[]=[],cell='',quoted=false,closed=false
 const bad=()=>{throw new Error('Invalid CSV')}
 const next=()=>{row.push(cell);cell='';closed=false}
 const finish=()=>{next();rows.push(row);row=[]}
 for(let i=0;i<source.length;i++){
  const c=source[i]
  if(quoted){if(c==='"'){if(source[i+1]==='"'){cell+='"';i++}else{quoted=false;closed=true}}else cell+=c;continue}
  if(c===delimiter){next();continue}
  if(c==='\r'||c==='\n'){if(c==='\r'&&source[i+1]==='\n')i++;finish();continue}
  if(closed)bad()
  if(c==='"'){if(cell)bad();quoted=true}else cell+=c
 }
 if(quoted)bad()
 if(row.length||cell||closed||!rows.length)finish()
 if(rows.length>2000||!rows.every(r=>r.length===rows[0].length)||rows[0].length>100)bad()
 return rows
}
export const writeCSV=(rows:string[][])=>rows.map(r=>r.map(c=>/[",\r\n]/.test(c)?'"'+c.replace(/"/g,'""')+'"':c).join(',')).join('\r\n')

export function spanIndex(t:Table){
 const map=new Map<number,Span>()
 for(const m of t.merges??[])for(let i=m.r;i<m.r+m.h;i++)for(let j=m.c;j<m.c+m.w;j++)map.set(i*100+j,m)
 return (r:number,c:number)=>map.get(r*100+c)
}
export function mergeCells(t:Table,m:Span){
 return validateStructured({...t,merges:[...t.merges??[],m]}) as Table
}
export function splitCell(t:Table,r:number,c:number){
 const selected=spanIndex(t)(r,c)
 return {...t,merges:t.merges?.filter(m=>m!==selected)}
}
export function cellText(t:Table,r:number,c:number,m=spanIndex(t)(r,c)){
 return m?t.rows.slice(m.r,m.r+m.h).flatMap(row=>row.slice(m.c,m.c+m.w)).filter(Boolean).join('\n'):t.rows[r][c]
}
export function editCell(t:Table,r:number,c:number,text:string){
 const m=spanIndex(t)(r,c)??{r,c,h:1,w:1}
 const rows=t.rows.slice()
 for(let i=m.r;i<m.r+m.h;i++)rows[i]=rows[i].slice().fill('',m.c,m.c+m.w)
 rows[m.r][m.c]=text
 return {...t,rows}
}
export function pasteCells(t:Table,r:number,c:number,grid:string[][]){
 if(!grid.length||!grid[0].length||grid.some(row=>row.length!==grid[0].length)||!integer(r,0,t.rows.length-1)||!integer(c,0,t.widths.length-1))return invalid()
 const table=resizeTable(t,Math.max(t.rows.length,r+grid.length),Math.max(t.widths.length,c+grid[0].length))
 const span=spanIndex(t)
 let overwrite=false
 grid.forEach((row,i)=>row.forEach((text,j)=>{
  if(span(r+i,c+j))throw Error('Split merged cells before pasting a range')
  overwrite ||= !!table.rows[r+i][c+j]
  table.rows[r+i][c+j]=text
 }))
 validateStructured(table)
 return {table,overwrite}
}

type Axis='row'|'column'
function permute(t:Table,axis:Axis,order:number[]):Table{
 const positions:number[]=[]
 order.forEach((old,i)=>positions[old]=i)
 const key=axis==='row'?'r':'c'
 const merges=t.merges?.map(m=>{
  const start=m[key],length=axis==='row'?m.h:m.w
  for(let i=1;i<length;i++)if(positions[start+i]!==positions[start]+i)throw Error('Move would break a merged cell')
  return {...m,[key]:positions[start]}
 })
 const columns=<T>(values:T[])=>order.map(i=>values[i])
 const result=axis==='row'?reorderRows(t,order):{...t,widths:columns(t.widths),rows:t.rows.map(columns),
  ...(t.styles?{styles:t.styles.map(columns)}:{}),...(t.auto?{auto:columns(t.auto)}:{})}
 return merges?{...result,merges}:result
}
export function moveLine(t:Table,axis:Axis,from:number,to:number,mode:'swap'|'before'|'after'){
 const order=(axis==='row'?t.rows:t.widths).map((_,i)=>i)
 if(!integer(from,0,order.length-1)||!integer(to,0,order.length-1))return invalid()
 if(from===to)return t
 if(mode==='swap')[order[from],order[to]]=[to,from]
 else{
  order.splice(from,1)
  order.splice(order.indexOf(to)+Number(mode==='after'),0,from)
 }
 return permute(t,axis,order)
}
export function tableStep(t:Table,r:number,c:number,key:string):[number,number]{
 const span=spanIndex(t),m=span(r,c),n=t.widths.length
 let i=r,j=c
 if(key==='Tab'||key==='Back'){
  const delta=key==='Tab'?1:-1
  for(let k=r*n+c+delta;k>=0;k+=delta){
   i=Math.floor(k/n);j=k%n
   const s=span(i,j)
   if(!s||s.r===i&&s.c===j)return [i,j]
  }
  return [r,c]
 }
 if(key==='ArrowUp')i--
 if(key==='ArrowDown'||key==='Enter')i+=m?.h??1
 if(key==='ArrowLeft')j--
 if(key==='ArrowRight')j+=m?.w??1
 if(i<0||j<0||i>=t.rows.length||j>=n)return [r,c]
 const target=span(i,j)
 return target?[target.r,target.c]:[i,j]
}
export function columnWidths(t:Table){
 const span=spanIndex(t)
 return t.widths.map((width,c)=>{
  if(!t.auto?.[c])return width
  let size=96
  for(let r=0;r<t.rows.length&&size<360;r++){
   const m=span(r,c)
   if(m&&(m.r!==r||m.c!==c))continue
   for(const line of (m?cellText(t,r,c,m):t.rows[r][c]).split('\n'))size=Math.max(size,Math.ceil((line.length*9+24)/(m?.w??1)))
  }
  return Math.min(360,size)
 })
}
