import {test,expect} from 'vitest'
import {openLibrary} from '../src/core/library'
import {execute} from '../src/core/commands'
import {textDocument,documentText,type Document} from '../src/core/types'
import {readStructured,initialStructured} from '../src/core/structured'
import {effectiveRole} from '../src/core/typography'
import {validateRendererCommand} from '../src/core/commandBoundary'

test('batch roles preserve content and identity and undo together',()=>{
 const l=openLibrary(':memory:')
 try{
 const w=l.createWorkspace('Canvas','Roles'),a=l.add(w.id,{x:0,y:0,width:280},textDocument('Alpha')),b=l.add(w.id,{x:350,y:0,width:280},textDocument('Beta'))
 l.setTextStyle(a.id,{textSize:18});l.db.prepare('UPDATE placements SET contentScale=1.5 WHERE id=?').run(a.id)
 const before=[l.placement(a.id),l.placement(b.id)]
 const result=execute(l,{type:'setTextRole',ids:[a.id,b.id],assignment:{role:'heading'}})
 expect(result.map(p=>p.textRole)).toEqual(['heading','heading'])
 for(const [i,p] of result.entries())expect(p).toMatchObject({id:before[i].id,itemId:before[i].itemId,revisionId:before[i].revisionId,content:before[i].content,textSize:null,contentScale:before[i].contentScale})
 l.undo(w.id);expect([l.placement(a.id),l.placement(b.id)]).toEqual(before)
 l.redo(w.id);expect(l.placement(a.id).textRole).toBe('heading')
 }finally{l.close()}
})
test('role commands reject locked, mixed, cross-workspace and invalid assignments atomically',()=>{
 const l=openLibrary(':memory:')
 try{
 const w=l.createWorkspace('Canvas','Roles'),other=l.createWorkspace('Canvas','Other'),a=l.add(w.id,{x:0,y:0,width:250},textDocument('Alpha')),b=l.add(w.id,{x:400,y:0,width:250},initialStructured('table')),c=l.add(w.id,{x:800,y:0,width:250},textDocument('Protected')),d=l.add(other.id,{x:0,y:0,width:250},textDocument('Other'))
 l.flags([c.id],{locked:true})
 const before=l.placement(a.id)
 for(const ids of [[a.id,b.id],[a.id,c.id],[a.id,d.id],[]])expect(()=>l.setTextRole(ids,{role:'heading'})).toThrow()
 expect(()=>l.setTextRole([a.id],{role:'bogus'} as never)).toThrow()
 expect(()=>l.setTextRole([a.id],{role:'body',language:'json'})).toThrow()
 expect(()=>l.setTextRole([a.id],{role:'heading'},{before:{[a.id]:NaN},after:{}})).toThrow()
 expect(l.placement(a.id)).toEqual(before)
 }finally{l.close()}
})
test('code conversion uses existing structured revision, preserves source and identity, and is undoable',()=>{
 const l=openLibrary(':memory:')
 try{
 const w=l.createWorkspace('Canvas','Roles'),doc:Document={type:'doc',content:[{type:'paragraph',content:[{type:'text',text:'const n = 1',marks:[{type:'bold'}]},{type:'hardBreak'},{type:'text',text:'return n'}]}]},p=l.add(w.id,{x:0,y:0,width:250},doc)
 const [code]=l.setTextRole([p.id],{role:'code',language:'javascript'})
 expect(code.id).toBe(p.id);expect(code.itemId).toBe(p.itemId);expect(effectiveRole(code)).toBe('code');expect(code.textRole).toBeNull()
 expect(readStructured(code.content)).toMatchObject({kind:'code',source:documentText(doc),language:'javascript'})
 const [body]=l.setTextRole([p.id],{role:'body'})
 expect(body.content).toEqual(textDocument(documentText(doc)))
 l.undo(w.id);expect(l.placement(p.id).content).toEqual(code.content)
 l.undo(w.id);expect(l.placement(p.id).content).toEqual(doc);expect(l.placement(p.id).revisionId).toBe(p.revisionId)
 }finally{l.close()}
})
test('renderer boundary accepts only exact validated role assignments and height records',()=>{
 expect(validateRendererCommand({type:'setTextRole',ids:['a'],assignment:{role:'quotation'}})).toMatchObject({type:'setTextRole'})
 for(const assignment of [{role:'unknown'},{role:'body',language:'json'},{role:'code',language:'bad language'},{role:'body',extra:true}])expect(()=>validateRendererCommand({type:'setTextRole',ids:['a'],assignment})).toThrow()
 expect(()=>validateRendererCommand({type:'setTextRole',ids:['a'],assignment:{role:'body'},measurement:{before:{a:-1},after:{}}})).toThrow()
})
