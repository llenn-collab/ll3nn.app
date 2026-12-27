import {test,expect} from 'vitest'
import {initialStructured,readStructured,structuredDocument,validateStructured,type Table} from '../src/core/structured'
import {isSimpleTable,insertSimpleRow,resizeSimpleTable,pasteSimpleCells} from '../src/core/simpleTable'
import {openLibrary} from '../src/core/library'
const blank=(r=2,c=3)=>readStructured(initialStructured('table',[r,c])) as Table
test('new ordinary tables have explicit simple format and automatic geometry',()=>{
 const t=blank()
 expect(t).toEqual({kind:'table',format:'simple',header:false,rows:[['','',''],['','','']],widths:[128,128,128],auto:[true,true,true]})
 expect(isSimpleTable(t)).toBe(true)
 expect(()=>validateStructured({...t,format:'unknown'})).toThrow()
 expect(()=>validateStructured({...t,header:true})).toThrow()
 expect(()=>validateStructured({...t,merges:[{r:0,c:0,h:1,w:2}]})).toThrow()
})
test('insert and resize preserve cell values and detect actual truncated content',()=>{
 const t={...blank(),rows:[['A','',''],['B','','C']]}
 expect(insertSimpleRow(t,0).rows).toEqual([['A','',''],['','',''],['B','','C']])
 expect(resizeSimpleTable(t,1,2)).toMatchObject({removesContent:true,table:{rows:[['A','']],auto:[true,true]}})
 expect(resizeSimpleTable(blank(),1,2).removesContent).toBe(false)
 expect(t.rows).toEqual([['A','',''],['B','','C']])
})
test('rectangular paste expands, detects overwrites and fails closed at bounds',()=>{
 const t={...blank(),rows:[['','',''],['','','old']]}
 const p=pasteSimpleCells(t,1,2,[['A','B'],['C','D']])
 expect(p.overwrite).toBe(true)
 expect(p.table.rows).toEqual([['','','',''],['','','A','B'],['','','C','D']])
 expect(p.table.auto).toEqual([true,true,true,true])
 expect(pasteSimpleCells(blank(),1,2,[['']]).overwrite).toBe(false)
 expect(()=>pasteSimpleCells(t,1,2,[Array(99).fill('x')])).toThrow()
 expect(()=>pasteSimpleCells(t,0,0,[['a'],['b','c']])).toThrow()
 expect(()=>resizeSimpleTable(t,2001,1)).toThrow()
 expect(()=>insertSimpleRow(t,2)).toThrow()
 expect(t.rows[1][2]).toBe('old')
})
test('legacy metadata and simple marker survive portable import, history and exact read',()=>{
 const l=openLibrary(':memory:')
 try{
  const w=l.createWorkspace('Canvas','Source'),dest=l.createWorkspace('Canvas','Destination')
  const legacy:Table={kind:'table',header:true,columnHeader:true,rows:[['A','B'],['C','D']],widths:[90,110],heights:[40,50],auto:[false,true],merges:[{r:0,c:0,h:1,w:2}],styles:[[{bold:true},null],[null,{align:'right'}]]}
  expect(isSimpleTable(legacy)).toBe(false)
  expect(()=>insertSimpleRow(legacy,0)).toThrow()
  const old=l.add(w.id,{x:0,y:0,width:400},structuredDocument(legacy)),simple=l.add(w.id,{x:500,y:0,width:400},structuredDocument(blank()))
  const pkg=JSON.parse(JSON.stringify(l.exportPortable({workspaceIds:[w.id],outside:'preserve'})))
  const copy=l.importPortable(dest.id,pkg,{x:0,y:0},'freeform')
  expect(copy.placementIds.map(id=>l.placement(id).content)).toEqual([l.placement(old.id).content,l.placement(simple.id).content])
  const t=readStructured(l.placement(simple.id).content) as Table
  l.edit(simple.id,structuredDocument(insertSimpleRow(t,0)))
  l.undo(w.id);expect(l.placement(simple.id).content).toEqual(structuredDocument(t))
  expect(readStructured(l.placement(old.id).content)).toEqual(legacy)
 }finally{l.close()}
})
