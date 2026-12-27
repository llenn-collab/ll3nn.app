import {test,expect} from 'vitest'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {openLibrary} from '../src/core/library'
import {initialStructured,readStructured,structuredDocument,resizeTable,mergeCells,splitCell,moveLine,pasteCells,cellText,tableStep,columnWidths,type Table} from '../src/core/structured'
const t:Table={kind:'table',rows:[['a','b','c'],['d','e','f'],['g','h','i']],styles:[[null,{bold:true},null],[null,null,null],[null,null,null]],widths:[90,100,110],heights:[40,50,60],header:false}
const box={r:0,c:0,h:2,w:2}
test('ordinary defaults and legacy widths',()=>{
 expect(readStructured(initialStructured('table'))).toMatchObject({header:false})
 expect(columnWidths(t)).toEqual(t.widths)
 expect(columnWidths({...t,auto:[true,false,true],rows:[['x'.repeat(300),'','']]})).toEqual([360,100,96])
})
test('merge reads across then down and splits losslessly',()=>{
 const m=mergeCells(t,box)
 expect(cellText(m,0,0)).toBe('a\nb\nd\ne')
 expect(splitCell(m,1,1).rows).toEqual(t.rows)
 expect(()=>resizeTable(m,1,3)).toThrow()
 expect(()=>structuredDocument({...m,merges:[box,box]})).toThrow()
 expect(()=>moveLine(m,'row',0,2,'swap')).toThrow()
 expect(moveLine(m,'row',2,0,'before')).toMatchObject({heights:[60,40,50],merges:[{...box,r:1}]})
 expect(moveLine(t,'column',0,1,'swap').styles![0][0]).toEqual({bold:true})
 expect(tableStep(m,0,0,'Tab')).toEqual([0,2])
 expect(tableStep(m,0,0,'Enter')).toEqual([2,0])
 expect(tableStep(m,2,2,'Tab')).toEqual([3,0])
 expect(tableStep(m,0,2,'Back')).toEqual([0,0])
})
test('paste plans extension without mutation',()=>{
 expect(pasteCells(t,2,2,[['x','y'],['z','']])).toMatchObject({overwrite:true,table:{widths:[90,100,110,128]}})
 expect(pasteCells(resizeTable(t,4,3),3,0,[['z']]).overwrite).toBe(false)
 expect(t.rows[2][2]).toBe('i')
})
test('undo, redo, reopen and native portable import',()=>{
 const path=join(tmpdir(),'tables.sqlite')
 let l=openLibrary(path)
 try{
 const w=l.createWorkspace('Canvas','Tables'),p=l.add(w.id,{x:0,y:0,width:400},structuredDocument(t))
 const doc=structuredDocument(mergeCells({...t,columnHeader:true,auto:[false,true,true]},box))
 l.edit(p.id,doc);l.undo(w.id);expect(l.placement(p.id).content).toEqual(structuredDocument(t))
 l.redo(w.id);l.close();l=openLibrary(path)
 expect(l.placement(p.id).content).toEqual(doc)
 const pkg=JSON.parse(JSON.stringify(l.exportPortable({workspaceIds:[w.id],outside:'preserve'})))
 const copy=l.importPortable(l.createWorkspace('Canvas','Copy').id,pkg,{x:0,y:0},'freeform')
 expect(l.placement(copy.placementIds[0]).content).toEqual(doc)
 }finally{l.close()}
})
test('picker creates the requested ordinary rectangle',()=>{
 const table=readStructured(initialStructured('table',[3,1])) as Table
 expect(table.rows).toEqual([[''],[''],['']])
 expect(table.auto).toEqual([true]);expect(table.format).toBe('simple')
})
