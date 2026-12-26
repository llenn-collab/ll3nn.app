import {test,expect} from 'vitest'
import {openLibrary} from '../src/core/library'
import {documentText,textDocument} from '../src/core/types'
import {structuredDocument,readStructured,parseCSV,writeCSV} from '../src/core/structured'
const g={x:20,y:30,width:380}
test('tables, checklists and code use whole linkable revisions and survive copy and undo',()=>{
 const l=openLibrary(':memory:')
 try{
  // This test exercises content/revision identity, not layout; all fixtures deliberately overlap.
  l.setSetting('uiSettings',{fibonacciSpacing:false})
  const w=l.createWorkspace('Canvas','Content'),v=l.createWorkspace('Universe','Destination')
  const content=[
   structuredDocument({kind:'table',rows:[['Name','Value'],['Alpha','1']],header:true,widths:[128,128]}),
   structuredDocument({kind:'checklist',items:[{text:'One',checked:false,indent:0},{text:'Two',checked:true,indent:1}],hideCompleted:false}),
   structuredDocument({kind:'code',source:'  let x = 1;\n\n',language:'javascript',wrap:false,numbers:true,collapsed:false})
  ]
  for(const doc of content){
   const p=l.add(w.id,g,doc),q=l.pull(p.id,v.id,g,p.revisionId)
   expect(q.content).toEqual(doc);expect(readStructured(q.content)).toEqual(readStructured(doc))
   l.edit(p.id,textDocument('changed'));l.undo(w.id);expect(l.placement(p.id).content).toEqual(doc)
   const [copy]=l.duplicateSelection([p.id]);expect(copy.itemId).not.toBe(p.itemId);expect(copy.content).toEqual(doc)
   l.flags([p.id],{locked:true});expect(()=>l.edit(p.id,textDocument('blocked'))).toThrow(/lock/i)
  }
  expect(l.search('Alpha').length).toBeGreaterThan(0)
  expect(documentText(content[2])).toBe('  let x = 1;\n\n')
 }finally{l.close()}
})
test('malformed structured documents are rejected without any writes',()=>{
 const l=openLibrary(':memory:')
 try{
  const w=l.createWorkspace('Universe','A')
  for(const attrs of [{kind:'table',rows:[['a'],['b','c']],header:true,widths:[100]},{kind:'checklist',items:[{text:'a',checked:'yes',indent:0}],hideCompleted:false},{kind:'code',source:123,language:'text',wrap:true,numbers:false,collapsed:false}]){
   expect(()=>l.add(w.id,g,{type:'doc',content:[{type:'structuredElement',attrs}]})).toThrow(/invalid/i)
  }
  expect(l.readWorkspace(w.id).placements).toEqual([])
 }finally{l.close()}
})
test('CSV preserves quotes, commas, embedded breaks and empty cells, rejects malformed input',()=>{
 const rows=[['a','b','c'],['x,y','quote"',''],['multi\nline','trailing','']]
 expect(parseCSV(writeCSV(rows))).toEqual(rows)
 expect(()=>parseCSV('a,b\n"unterminated')).toThrow(/CSV/)
 expect(()=>parseCSV('a,b\nc')).toThrow(/CSV/)
})
