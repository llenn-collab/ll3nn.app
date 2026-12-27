import {useEffect,useLayoutEffect,useRef,useState} from 'react'
import {columnWidths,editCell,parseCSV,validateStructured,type Table} from '../core/structured'
import {insertSimpleRow,pasteSimpleCells} from '../core/simpleTable'
export type CellPosition={r:number;c:number}
type Props={table:Table;editable:boolean;onChange:(t:Table)=>void;onError:(message:string)=>void;initialCell?:CellPosition}
export function SimpleTableGrid({table,editable,onChange,onError,initialCell}:Props){
 const root=useRef<HTMLTableElement>(null),pendingFocus=useRef<CellPosition|null>(null)
 const [selected,setSelected]=useState<CellPosition>({r:0,c:0}),[editing,setEditing]=useState(false)
 const same=(a:CellPosition,b:CellPosition)=>a.r===b.r&&a.c===b.c
 const clamp=(p:CellPosition)=>({r:Math.max(0,Math.min(table.rows.length-1,p.r)),c:Math.max(0,Math.min(table.widths.length-1,p.c))})
 const active=clamp(selected)
 const field=(p:CellPosition)=>root.current?.querySelector<HTMLTextAreaElement>(`[data-cell="${p.r}-${p.c}"]`)
 const focus=(p:CellPosition)=>{setSelected(p);setEditing(false);pendingFocus.current=p}
 useEffect(()=>{if(editable)focus(clamp(initialCell??{r:0,c:0}));else setEditing(false)},[editable])
 useEffect(()=>{if(editable&&!same(selected,active))focus(active)},[table.rows.length,table.widths.length,editable])
 useLayoutEffect(()=>{
  if(!editable)return
  const next=pendingFocus.current
  if(next){const el=field(next);if(el){pendingFocus.current=null;el.focus({preventScroll:true});el.select()}}
 })
 const attempt=(fn:()=>void)=>{try{fn();onError('')}catch(e){onError(e instanceof Error?e.message:String(e))}}
 const change=(r:number,c:number,value:string)=>attempt(()=>onChange(validateStructured(editCell(table,r,c,value)) as Table))
 const widths=columnWidths(table)
 return <div className="table-scroll simple-table-scroll"><table aria-label="Simple table" ref={root} style={{width:widths.reduce((a,b)=>a+b,0),minWidth:0}}>
 <colgroup>{widths.map((width,c)=><col key={c} style={{width}}/>)}</colgroup>
 <tbody>{table.rows.map((row,r)=><tr key={r}>{row.map((value,c)=>{
  const point={r,c},chosen=same(active,point),typing=chosen&&editing
  return <td key={c} data-simple-cell={r+'-'+c} data-selected={editable&&chosen||undefined} aria-label={'Cell '+(r+1)+', '+(c+1)}>
  {editable?<textarea rows={1} spellCheck={false} data-cell={r+'-'+c} data-editing={typing||undefined} aria-label={'Row '+(r+1)+' column '+(c+1)} value={value} tabIndex={chosen?0:-1}
   onFocus={e=>{if(!chosen){setSelected(point);setEditing(false);e.currentTarget.select()}}}
   onClick={e=>{if(!typing){setSelected(point);setEditing(false);e.currentTarget.select()}}}
   onDoubleClick={e=>{e.stopPropagation();setSelected(point);setEditing(true);const el=e.currentTarget;el.setSelectionRange(value.length,value.length)}}
   onCompositionStart={()=>{setSelected(point);setEditing(true)}}
   onChange={e=>{setSelected(point);setEditing(true);change(r,c,e.target.value)}}
   onPaste={e=>{
    const csv=e.clipboardData.types?.includes('text/csv'),tsv=e.clipboardData.types?.includes('text/tab-separated-values')
    const source=e.clipboardData.getData(csv?'text/csv':tsv?'text/tab-separated-values':'text/plain')
    if(!source||(!csv&&!tsv&&!/[\t\r\n]/.test(source)&&typing))return
    e.preventDefault();e.stopPropagation()
    attempt(()=>{const plan=pasteSimpleCells(table,r,c,parseCSV(source,csv?',':'\t'));if(!plan.overwrite||window.confirm('Replace populated cells in this range?')){onChange(plan.table);focus(point)}})
   }}
   onKeyDown={e=>{
    if(e.nativeEvent.isComposing){e.stopPropagation();return}
    if(e.key==='Escape'){if(typing){e.preventDefault();e.stopPropagation();setEditing(false);e.currentTarget.select()}return}
    e.stopPropagation()
    if(e.metaKey||e.ctrlKey||e.altKey)return
    if(e.key==='Enter'){
     e.preventDefault()
     if(e.shiftKey){const el=e.currentTarget,start=typing?el.selectionStart:value.length,end=typing?el.selectionEnd:value.length;setEditing(true);change(r,c,value.slice(0,start)+'\n'+value.slice(end));requestAnimationFrame(()=>field(point)?.setSelectionRange(start+1,start+1));return}
     attempt(()=>{onChange(insertSimpleRow(table,r));focus({r:r+1,c})});return
    }
    if(!typing&&['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key)){
     e.preventDefault();focus(clamp({r:r+(e.key==='ArrowDown'?1:e.key==='ArrowUp'?-1:0),c:c+(e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0)}));return
    }
    if(!typing&&e.key.length===1){e.preventDefault();setEditing(true);change(r,c,e.key);requestAnimationFrame(()=>field(point)?.setSelectionRange(e.key.length,e.key.length))}
   }}/>:<div className="simple-cell-value">{value||'\u00a0'}</div>}
  </td>
 })}</tr>)}</tbody></table></div>
}
