import type {Document} from './types'
export type Table={kind:'table';rows:string[][];header:boolean;widths:number[]}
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
export function initialStructured(kind:Structured['kind']):Document{
 return structuredDocument(kind==='table'?{kind,rows:[['',''],['','']],header:true,widths:[128,128]}:kind==='checklist'?{kind,items:[{text:'',checked:false,indent:0}],hideCompleted:false}:{kind,source:'',language:'text',wrap:true,numbers:false,collapsed:false})
}
export function parseCSV(source:string):string[][]{
 if(typeof source!=='string'||source.length>8_000_000)throw new Error('CSV exceeds size limit')
 const rows:string[][]=[];let row:string[]=[],cell='',quoted=false,closed=false
 const bad=()=>{throw new Error('Invalid CSV')}
 const next=()=>{row.push(cell);cell='';closed=false}
 const finish=()=>{next();rows.push(row);row=[]}
 for(let i=0;i<source.length;i++){
  const c=source[i]
  if(quoted){if(c==='"'){if(source[i+1]==='"'){cell+='"';i++}else{quoted=false;closed=true}}else cell+=c;continue}
  if(c===','){next();continue}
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
