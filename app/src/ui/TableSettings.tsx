import {useState} from 'react'
import {readStructured,type Table} from '../core/structured'
import {resizeSimpleTable} from '../core/simpleTable'
import type {Placement} from '../core/types'
import {Button} from './t3/button'
import {Input} from './t3/input'
export function TableSettings({placement,onSave,onDelete,onClose}:{placement:Placement;onSave:(table:Table)=>boolean|void;onDelete:()=>boolean|void;onClose:()=>void}){
 const table=readStructured(placement.content)
 const [rows,setRows]=useState(String(table?.kind==='table'?table.rows.length:0)),[columns,setColumns]=useState(String(table?.kind==='table'?table.widths.length:0))
 if(table?.kind!=='table'||table.format!=='simple')return null
 const r=Number(rows),c=Number(columns),valid=Number.isInteger(r)&&r>=1&&r<=2000&&Number.isInteger(c)&&c>=1&&c<=100
 return <div className="flex flex-col gap-2">
  <label>Rows<Input nativeInput type="number" min={1} max={2000} value={rows} onChange={e=>setRows(e.target.value)}/></label>
  <label>Columns<Input nativeInput type="number" min={1} max={100} value={columns} onChange={e=>setColumns(e.target.value)}/></label>
  <Button disabled={!valid||placement.locked} onClick={()=>{if(!valid||placement.locked)return;const result=resizeSimpleTable(table,r,c);if(result.removesContent&&!window.confirm('Remove populated cells?'))return;if(onSave(result.table)!==false)onClose()}}>Save</Button>
  <Button variant="destructive-outline" disabled={placement.locked} onClick={()=>{if(!placement.locked&&onDelete()!==false)onClose()}}>Delete</Button>
 </div>
}
