import {expect,test} from 'vitest'
import {readFileSync,readdirSync,mkdtempSync} from 'node:fs'
import {join} from 'node:path'
import {saveDrafts,loadDrafts,exportNotes} from '../src/developerStore'
import {crop,hit,shortcut,type Note} from '../src/developer'

const box={x:10,y:20,width:25,height:12}
const png='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII='
const note:Note={target:'Resize handle',state:'dragging',comment:'align',measurement:'8px',steps:'drag right',image:png,refs:[png],box}
test('dedicated shortcut consumes repeats without toggling twice',()=>{
 expect(shortcut({code:'KeyD',metaKey:true,ctrlKey:false,shiftKey:true,altKey:false})).toBe(true)
 expect(shortcut({code:'KeyD',metaKey:true,ctrlKey:false,shiftKey:false,altKey:false})).toBe(false)
})
test('small parts refine the control and crops never extend beyond the frame',()=>{
 const parts=['Icon','Control','Panel'].map(kind=>({kind,box,name:kind}))
 expect(hit(parts,12,22).map(p=>p.kind)).toEqual(['Control','Icon','Panel'])
 expect(hit(parts,0,0)).toEqual([])
 expect(crop(box,100,100)).toEqual(box)
 expect(crop(box,30,30,16)).toEqual({x:0,y:4,width:30,height:26})
})
test('restart, export selected content only, retain drafts until discard',()=>{
 const dir=mkdtempSync(join(process.env.LL3NN_TEST_ROOT!,'notes-'))
 saveDrafts(dir,[note,{...note,comment:'private'}])
 const drafts=loadDrafts(dir)
 expect(drafts).toEqual([note,{...note,comment:'private'}])
 const out=exportNotes(dir,[drafts[0]])
 expect(readdirSync(out).sort()).toEqual(['1-1.png','1.png','feedback.md'])
 const md=readFileSync(join(out,'feedback.md'),'utf8')
 for(const value of ['Resize handle','dragging','align','8px','drag right','25','1-1.png'])expect(md).toContain(value)
 expect(md).not.toContain('private')
 expect(loadDrafts(dir)).toEqual(drafts)
 expect(()=>saveDrafts(dir,[{...note,image:'file:///private'}])).toThrow()
 expect(loadDrafts(dir)).toEqual(drafts)
 saveDrafts(dir,[])
 expect(loadDrafts(dir)).toEqual([])
})
test('clicking control padding still offers its icon and label without covered canvas targets',()=>{
 const parts=[
  {kind:'Cell',box,name:'under menu'},
  {kind:'Control',box,name:'menu item',layer:2,group:1},
  {kind:'Icon',box:{...box,width:2},name:'icon',layer:2,group:1},
  {kind:'Label',box:{...box,x:15,width:8},name:'label',layer:2,group:1},
  {kind:'Panel',box,name:'menu',layer:2}
 ]
 expect(hit(parts,30,21).map(p=>p.kind)).toEqual(['Control','Icon','Label','Panel'])
})
test('rejects unknown draft fields, malformed image data and non-positive dimensions',()=>{
 const dir=mkdtempSync(join(process.env.LL3NN_TEST_ROOT!,'boundary-'))
 for(const invalid of [{...note,path:'external'},{...note,box:{...box,width:-1}},{...note,refs:['data:image/png;base64,iVBORw0KGgo=']}]){
  expect(()=>saveDrafts(dir,[invalid])).toThrow()
 }
 expect(readdirSync(dir)).toEqual([])
})
