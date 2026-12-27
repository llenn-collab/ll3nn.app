import {SimpleTableGrid,type CellPosition} from './SimpleTableGrid'
import {isSimpleTable} from '../core/simpleTable'
import {TableGrid} from './TableGrid'
import {useState} from 'react'
import {CodeEditor} from './CodeEditor'
import {parseCSV,writeCSV,structuredDocument,readStructured,formatTableCell,sortTable,resizeTable,type Structured,type Table} from '../core/structured'
import type {Document} from '../core/types'
type Props={content:Document;onEdit?:(doc:Document)=>void;initialCell?:CellPosition}
export function StructuredElement({content,onEdit,initialCell}:Props){
 const value=readStructured(content)
 if(!value)return null
 return <StructuredSurface initialCell={initialCell} value={value} onChange={onEdit?next=>onEdit(structuredDocument(next)):undefined}/>
}
function StructuredSurface({value,onChange,initialCell}:{value:Structured;onChange?: (v:Structured)=>void;initialCell?:CellPosition}){
 const [error,setError]=useState(''),[csv,setCsv]=useState(false),[csvSource,setCsvSource]=useState(''),[copied,setCopied]=useState(false),[cell,setCell]=useState<{r:number;c:number}|null>(null),[sortDirections,setSortDirections]=useState<Record<number,'asc'|'desc'>>({})
 const edit=!!onChange
 const copy=async(source:string)=>{try{await navigator.clipboard.writeText(source);setCopied(true);setError('')}catch(e){setError(String(e))}}
 const update=(next:Structured)=>{try{onChange?.(next);setError('')}catch(e){setError(String(e))}}
 const resize=(t:Table,r:number,c:number)=>{
  try{update(resizeTable(t,r,c));setCell(null)}catch(e){setError(String(e))}
 }
 const sort=(v:Table,c:number)=>{const direction=sortDirections[c]??'asc';update(sortTable(v,c,direction));setSortDirections(old=>({...old,[c]:direction==='asc'?'desc':'asc'}));setCell(null)}
 return <div className={'structured-element structured-'+value.kind} onDoubleClick={e=>{if(edit)e.stopPropagation()}} onPointerDown={e=>{if(edit)e.stopPropagation()}}>
 {value.kind==='table'&&isSimpleTable(value)&&<SimpleTableGrid table={value} editable={edit} onChange={next=>onChange?.(next)} onError={setError} initialCell={initialCell}/>}
 {value.kind==='table'&&!isSimpleTable(value)&&<>
  {edit&&<div className="structured-toolbar"><button onClick={()=>update({...value,header:!value.header})} aria-pressed={value.header}>Header row</button><button onClick={()=>update({...value,columnHeader:!value.columnHeader})} aria-pressed={!!value.columnHeader}>Header column</button><button disabled={value.rows.length>=2000} onClick={()=>resize(value,value.rows.length+1,value.widths.length)}>Add row</button><button disabled={value.rows.length<=1} onClick={()=>resize(value,value.rows.length-1,value.widths.length)}>Remove last row</button><button disabled={value.widths.length>=100} onClick={()=>resize(value,value.rows.length,value.widths.length+1)}>Add column</button><button disabled={value.widths.length<=1} onClick={()=>resize(value,value.rows.length,value.widths.length-1)}>Remove last column</button><button onClick={()=>{setCsv(v=>!v);setCsvSource(writeCSV(value.rows))}}>CSV</button></div>}
  {csv&&edit&&<div className="structured-toolbar"><textarea aria-label="CSV content" value={csvSource} onChange={e=>setCsvSource(e.target.value)}/><button onClick={()=>{try{const rows=parseCSV(csvSource);update({...value,rows,widths:rows[0].map((_,i)=>value.widths[i]??128),styles:undefined,heights:undefined,merges:undefined,auto:rows[0].map((_,i)=>value.auto?.[i]??false)});setCsv(false)}catch(e){setError(String(e))}}}>Import CSV</button><button onClick={()=>void copy(writeCSV(value.rows))}>Copy CSV</button></div>}
  {edit&&cell&&value.rows[cell.r]?.[cell.c]!==undefined&&<div className="structured-toolbar cell-format"><span>R{cell.r+1} C{cell.c+1}</span><button aria-label="Bold cell" aria-pressed={!!value.styles?.[cell.r]?.[cell.c]?.bold} onClick={()=>update(formatTableCell(value,cell.r,cell.c,{bold:!value.styles?.[cell.r]?.[cell.c]?.bold}))}><b>B</b></button><button aria-label="Italic cell" aria-pressed={!!value.styles?.[cell.r]?.[cell.c]?.italic} onClick={()=>update(formatTableCell(value,cell.r,cell.c,{italic:!value.styles?.[cell.r]?.[cell.c]?.italic}))}><i>I</i></button><select aria-label="Cell alignment" value={value.styles?.[cell.r]?.[cell.c]?.align??'left'} onChange={e=>update(formatTableCell(value,cell.r,cell.c,{align:e.target.value as 'left'|'center'|'right'}))}>{['left','center','right'].map(x=><option key={x}>{x}</option>)}</select><label>Row height <input type="number" aria-label="Row height" min={24} max={1000} value={value.heights?.[cell.r]??36} onChange={e=>{const n=Number(e.target.value);if(n>=24&&n<=1000)update({...value,heights:value.rows.map((_,i)=>i===cell.r?n:value.heights?.[i]??36)})}}/></label></div>}
  <TableGrid t={value} edit={edit} update={update} select={setCell} sort={c=>sort(value,c)} error={setError}/>

 </>}
 {value.kind==='checklist'&&<>
  <div className="structured-toolbar"><span>{value.items.filter(i=>i.checked).length} / {value.items.length} complete</span>{edit&&<button aria-pressed={value.hideCompleted} onClick={()=>update({...value,hideCompleted:!value.hideCompleted})}>{value.hideCompleted?'Show completed':'Hide completed'}</button>}</div>
  {value.items.map((item,i)=>value.hideCompleted&&item.checked?null:<div className="checklist-row" key={i} style={{paddingLeft:item.indent*16}}><input type="checkbox" aria-label={'Check item '+(i+1)} checked={item.checked} disabled={!edit} onChange={e=>update({...value,items:value.items.map((v,j)=>j===i?{...v,checked:e.target.checked}:v)})}/>{edit?<input aria-label={'Checklist item '+(i+1)} value={item.text} onChange={e=>update({...value,items:value.items.map((v,j)=>j===i?{...v,text:e.target.value}:v)})} onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();update({...value,items:[...value.items.slice(0,i+1),{text:'',checked:false,indent:item.indent},...value.items.slice(i+1)]});const root=e.currentTarget.closest('.structured-checklist');requestAnimationFrame(()=>root?.querySelector<HTMLInputElement>('[aria-label="Checklist item '+(i+2)+'"]')?.focus())}}}/>:<span className={item.checked?'completed':''}>{item.text}</span>}{edit&&<div className="checklist-actions"><button aria-label={'Indent item '+(i+1)} disabled={item.indent===8} onClick={()=>update({...value,items:value.items.map((v,j)=>j===i?{...v,indent:v.indent+1}:v)})}>→</button><button aria-label={'Outdent item '+(i+1)} disabled={!item.indent} onClick={()=>update({...value,items:value.items.map((v,j)=>j===i?{...v,indent:v.indent-1}:v)})}>←</button><button aria-label={'Move item '+(i+1)+' up'} disabled={!i} onClick={()=>{const items=[...value.items];[items[i-1],items[i]]=[items[i],items[i-1]];update({...value,items})}}>↑</button><button aria-label={'Remove item '+(i+1)} disabled={value.items.length===1} onClick={()=>update({...value,items:value.items.filter((_,j)=>i!==j)})}>×</button></div>}</div>)}
  {edit&&<button onClick={()=>update({...value,items:[...value.items,{text:'',checked:false,indent:0}]})}>Add checklist item</button>}
 </>}
 {value.kind==='code'&&<CodeEditor value={value} onChange={update} readOnly={!edit}/> }
 {error&&<p role="alert">{error}</p>}
 </div>
}
