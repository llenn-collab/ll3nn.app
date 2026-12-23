import {test,expect} from 'vitest'
import {openLibrary} from '../src/core/library'
import {structuredDocument,readStructured,formatTableCell,sortTable,resizeTable,detectCodeLanguage,type Table} from '../src/core/structured'
import {validatePortableContent} from '../src/core/portable'
test('cell formatting follows records through sorting, insertion, deletion and revision persistence',()=>{
 const l=openLibrary(':memory:');try{
  const v:Table={kind:'table',rows:[['Name','Value'],['Z','2'],['A','1']],header:true,widths:[128,128]}
  const formatted=formatTableCell(v,1,0,{bold:true,align:'right'})
  const sorted=sortTable(formatted,0,'asc')
  expect(sorted.rows[2]).toEqual(['Z','2']);expect(sorted.styles?.[2][0]).toEqual({bold:true,align:'right'})
  const grown=resizeTable(sorted,4,3)
  expect(grown.styles?.[2][0]).toEqual({bold:true,align:'right'});expect(grown.styles?.[3]).toEqual([null,null,null])
  const shrunk=resizeTable(grown,2,2);expect(shrunk.styles?.length).toBe(2)
  const w=l.createWorkspace('Canvas','A'),p=l.add(w.id,{x:0,y:0,width:300},structuredDocument(v))
  l.edit(p.id,structuredDocument(sorted));expect(readStructured(l.placement(p.id).content)).toEqual(sorted)
  l.undo(w.id);expect(readStructured(l.placement(p.id).content)).toEqual(v)
  expect(()=>structuredDocument({...v,styles:[[{}]]})).toThrow(/invalid/i)
 }finally{l.close()}
})
test('conservative language detection leaves source untouched and ambiguous text plain',()=>{
 expect(detectCodeLanguage('def f(x):\n    return x')).toBe('python')
 expect(detectCodeLanguage('const n = 1;\nconsole.log(n)')).toBe('javascript')
 expect(detectCodeLanguage('{"hello": 1}')).toBe('json')
 expect(detectCodeLanguage('select * from books where id=1')).toBe('sql')
 expect(detectCodeLanguage('ordinary prose about functions')).toBe('text')
})
test('nested structured elements and malformed rich nodes are not accepted as portable content',()=>{
 expect(()=>validatePortableContent({type:'doc',content:[{type:'paragraph',content:[{type:'structuredElement',attrs:{kind:'code',source:'x',language:'text',wrap:true,numbers:false,collapsed:false}}]}]})).toThrow(/structured/i)
 expect(()=>validatePortableContent({type:'doc',content:[{type:'paragraph',content:[{type:'doc',content:[]}]}]})).toThrow(/node|content/i)
})
