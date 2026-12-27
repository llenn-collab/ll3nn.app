import {validateStructured,resizeTable,pasteCells,type Table} from './structured'
export function isSimpleTable(t:Table):boolean{return t.format==='simple'}
function assertSimple(t:Table){
 if(!isSimpleTable(t))throw Error('Expected a simple table')
 validateStructured(t)
}
export function insertSimpleRow(t:Table,after:number):Table{
 assertSimple(t)
 if(!Number.isInteger(after)||after<0||after>=t.rows.length||t.rows.length>=2000)throw Error('Table row limit or invalid row')
 const rows=t.rows.map(row=>[...row])
 rows.splice(after+1,0,Array(t.widths.length).fill(''))
 return validateStructured({...t,rows}) as Table
}
export function resizeSimpleTable(t:Table,rows:number,columns:number):{table:Table;removesContent:boolean}{
 assertSimple(t)
 const table=resizeTable(t,rows,columns)
 const removesContent=t.rows.some((row,r)=>row.some((cell,c)=>(r>=rows||c>=columns)&&cell!==''))
 return {table:validateStructured(table) as Table,removesContent}
}
export function pasteSimpleCells(t:Table,r:number,c:number,cells:string[][]):{table:Table;overwrite:boolean}{
 assertSimple(t)
 return pasteCells(t,r,c,cells)
}
