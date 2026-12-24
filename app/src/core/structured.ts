import type {Document} from './types'
export type CellStyle={bold?:boolean;italic?:boolean;align?:'left'|'center'|'right'}
export type Table={kind:'table';rows:string[][];header:boolean;widths:number[];styles?:(CellStyle|null)[][];heights?:number[]}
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
 return {...v,rows:order.map(i=>v.rows[i]),...(v.styles?{styles:order.map(i=>v.styles![i])}:{}),...(v.heights?{heights:order.map(i=>v.heights![i])}:{})}
}
export function resizeTable(v:Table,rows:number,columns:number):Table{
 if(!integer(rows,1,2000)||!integer(columns,1,100))return invalid()
 return {...v,rows:Array.from({length:rows},(_,r)=>Array.from({length:columns},(_,c)=>v.rows[r]?.[c]??'')),widths:Array.from({length:columns},(_,c)=>v.widths[c]??128),...(v.styles?{styles:Array.from({length:rows},(_,r)=>Array.from({length:columns},(_,c)=>v.styles?.[r]?.[c]??null))}:{}),...(v.heights?{heights:Array.from({length:rows},(_,r)=>v.heights?.[r]??36)}:{})}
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
export function initialStructured(kind:Structured['kind']):Document{
 return structuredDocument(kind==='table'?{kind,rows:[['',''],['','']],header:true,widths:[128,128]}:kind==='checklist'?{kind,items:[{text:'',checked:false,indent:0}],hideCompleted:false}:{kind,source:'',language:'auto',wrap:true,numbers:false,collapsed:false})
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
