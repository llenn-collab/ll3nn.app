import {useRef,useState,type DragEvent} from 'react'
import {cellText,columnWidths,editCell,mergeCells,moveLine,parseCSV,pasteCells,resizeTable,spanIndex,splitCell,tableStep,type Table} from '../core/structured'

type Point={r:number;c:number}
type Line={axis:'row'|'column';index:number}
type Drop=Line & {mode:'before'|'after'|'swap';blocked:boolean}
type Props={t:Table;edit:boolean;update:(t:Table)=>void;select:(p:Point)=>void;sort:(c:number)=>void;error:(message:string)=>void}

export function TableGrid({t,edit,update,select,sort,error}:Props){
 const root=useRef<HTMLTableElement>(null)
 const [start,setStart]=useState<Point>({r:0,c:0}),[end,setEnd]=useState(start)
 const [navigate,setNavigate]=useState(false)
 const [drag,setDrag]=useState<Line>(),[drop,setDrop]=useState<Drop>()
 const span=spanIndex(t),widths=columnWidths(t)
 const a=span(start.r,start.c),b=span(end.r,end.c)
 const top=Math.min(start.r,end.r),left=Math.min(start.c,end.c)
 const bottom=Math.max(start.r+(a?.h??1),end.r+(b?.h??1)),right=Math.max(start.c+(a?.w??1),end.c+(b?.w??1))
 const range=start.r!==end.r||start.c!==end.c
 function attempt(action:()=>void){
  try{action()}catch(e){error(String(e))}
 }
 function activate(p:Point){
  setStart(p);setEnd(p);select(p);setNavigate(false)
 }
 function focus(r:number,c:number){
  activate({r,c})
  requestAnimationFrame(()=>root.current?.querySelector<HTMLTextAreaElement>(`[data-cell="${r}-${c}"]`)?.focus())
 }
 function resetDrag(){setDrag(undefined);setDrop(undefined)}
 function handle(axis:Line['axis'],index:number){
  const source=drag?.axis===axis&&drag.index===index
  const target=drop?.axis===axis&&drop.index===index
  function preview(e:DragEvent<HTMLButtonElement>,commit=false){
   if(drag?.axis!==axis)return
   e.preventDefault();e.stopPropagation()
   const rect=e.currentTarget.getBoundingClientRect()
   const fraction=axis==='row'?(e.clientY-rect.top)/rect.height:(e.clientX-rect.left)/rect.width
   const mode=fraction<.25?'before':fraction>.75?'after':'swap'
   try{
    const next=moveLine(t,axis,drag.index,index,mode)
    if(commit){update(next);activate({r:0,c:0})}
    else setDrop({axis,index,mode,blocked:false})
   }catch(err){
    if(commit)error(String(err))
    else{e.dataTransfer.dropEffect='none';setDrop({axis,index,mode,blocked:true})}
   }
   if(commit)resetDrag()
  }
  return <button draggable className={'line-handle '+axis} aria-label={'Move '+axis+' '+(index+1)}
   data-preview={target?(drop.blocked?'blocked':drop.mode):source?'swap':undefined}
   onDragStart={e=>{e.stopPropagation();e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('application/x-ll3nn-line',String(index));setDrag({axis,index})}}
   onDragOver={e=>preview(e)} onDragLeave={()=>setDrop(undefined)} onDrop={e=>preview(e,true)} onDragEnd={resetDrag}>⠿ {index+1}</button>
 }
 return <>
 {edit&&<small>Shift-click to select a range. Escape for arrows, F2 to edit.</small>}
 {edit&&(range||a)&&<div className="structured-toolbar">
 {range?<button onClick={()=>attempt(()=>{
  update(mergeCells(t,{r:top,c:left,h:bottom-top,w:right-left}));focus(top,left)
 })}>Merge cells</button>:<button onClick={()=>{update(splitCell(t,start.r,start.c));focus(start.r,start.c)}}>Split cell</button>}
 </div>}
 <div className="table-scroll" onDragOver={e=>{if(drag)e.stopPropagation()}} onDrop={e=>{if(drag){e.preventDefault();e.stopPropagation();resetDrag()}}}>
 <table ref={root} style={{width:widths.reduce((sum,w)=>sum+w,edit?52:0),minWidth:0}}>
 <colgroup>{edit&&<col style={{width:52}}/>}{widths.map((width,c)=><col key={c} style={{width}}/>)}</colgroup>
 {edit&&<thead><tr><td/>{widths.map((width,c)=><td key={c}>
 {handle('column',c)}
 <div className="column-options">
 <button aria-label={'Sort column '+(c+1)} onClick={()=>attempt(()=>{sort(c);activate({r:0,c:0})})}>Sort</button>
 <input aria-label={'Column '+(c+1)+' width'} type="number" min={48} max={1000} key={width} defaultValue={width} onKeyDown={e=>{if(e.key==='Enter')e.currentTarget.blur()}}
 onBlur={e=>{
  const n=e.target.valueAsNumber
  if(e.target.value===String(width))return
  e.target.value=String(width)
  if(Number.isInteger(n)&&n>=48&&n<=1000)update({...t,widths:t.widths.map((w,i)=>i===c?n:w),auto:t.widths.map((_,i)=>i!==c&&!!t.auto?.[i])})
 }}/>
 <button aria-pressed={!!t.auto?.[c]} onClick={()=>update({...t,auto:t.widths.map((_,i)=>i===c||!!t.auto?.[i])})}>Auto</button>
 </div></td>)}</tr></thead>}
 <tbody>{t.rows.map((row,r)=><tr key={r} style={{height:t.heights?.[r]}}>
 {edit&&<td>{handle('row',r)}</td>}
 {row.map((raw,c)=>{
  const m=span(r,c)
  if(m&&(m.r!==r||m.c!==c))return null
  const text=m?cellText(t,r,c,m):raw
  const Cell=t.header&&r===0||t.columnHeader&&c===0?'th':'td',style=t.styles?.[r]?.[c]
  return <Cell key={c} colSpan={m?.w} rowSpan={m?.h}
   data-selected={edit&&r>=top&&r<bottom&&c>=left&&c<right||undefined}
   style={{fontWeight:style?.bold?700:undefined,fontStyle:style?.italic?'italic':undefined}}>
   <div className="cell-content"><div className={style?.align?'aligned':'cell-copy'} style={{textAlign:style?.align}}>
   {edit?<textarea rows={1} data-cell={r+'-'+c} autoFocus={!r&&!c} aria-label={'Row '+(r+1)+' column '+(c+1)}
    value={text} readOnly={navigate}
    onPointerDown={e=>{if(e.shiftKey){e.preventDefault();setEnd({r,c})}else activate({r,c})}}
    onFocus={()=>activate({r,c})}
    onChange={e=>update(editCell(t,r,c,e.target.value))}
    onPaste={e=>{
     const csv=e.clipboardData.types?.includes('text/csv')
     const tsv=e.clipboardData.types?.includes('text/tab-separated-values')
     const source=e.clipboardData.getData(csv?'text/csv':tsv?'text/tab-separated-values':'text/plain')
     if(!csv&&!tsv&&!/[\t\r\n]/.test(source))return
     e.preventDefault();e.stopPropagation()
     attempt(()=>{
      const plan=pasteCells(t,r,c,parseCSV(source,csv?',':'\t'))
      if(!plan.overwrite||window.confirm('Replace populated cells in this range?'))update(plan.table)
     })
    }}
    onKeyDown={e=>{
     if(e.nativeEvent.isComposing)return
     if(e.key==='Escape'&&!navigate){e.preventDefault();e.stopPropagation();setNavigate(true);setEnd(start);return}
     if(navigate&&e.key==='F2'){e.preventDefault();setNavigate(false);return}
     if(e.key!=='Tab'&&!(e.key==='Enter'&&!e.shiftKey)&&!(navigate&&e.key.startsWith('Arrow')))return
     e.preventDefault();e.stopPropagation()
     if(navigate&&e.shiftKey&&e.key.startsWith('Arrow')){
      const [row,column]=tableStep(t,end.r,end.c,e.key)
      setEnd({r:row,c:column})
      return
     }
     const [i,j]=tableStep(t,r,c,e.key==='Tab'&&e.shiftKey?'Back':e.key)
     if(i===t.rows.length){
      if(i===2000){error('Table row limit reached');return}
      update(resizeTable(t,i+1,t.widths.length))
     }
     if(navigate&&e.key.startsWith('Arrow')){
      root.current?.querySelector<HTMLTextAreaElement>(`[data-cell="${i}-${j}"]`)?.focus()
      setNavigate(true)
     }else focus(i,j)
    }}/>:text||'\u00a0'}
   </div></div>
  </Cell>
 })}
 </tr>)}</tbody></table></div>
 </>
}
