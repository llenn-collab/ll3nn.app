import {test,expect} from 'vitest'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {openLibrary} from '../src/core/library'
import {textDocument} from '../src/core/types'
import {validateRendererCommand} from '../src/core/commandBoundary'
function fixture(path=':memory:'){
 const l=openLibrary(path),w=l.createWorkspace('Canvas','Rhythm')
 const h=l.add(w.id,{x:0,y:0,width:200},textDocument('Heading')),b=l.add(w.id,{x:0,y:53,width:200},textDocument('Body')),n=l.add(w.id,{x:0,y:128,width:200},textDocument('Next')),far=l.add(w.id,{x:0,y:900,width:200},textDocument('Far'))
 l.setTextRole([h.id,n.id],{role:'heading'})
 const before={[h.id]:40,[b.id]:20,[n.id]:40,[far.id]:40}
 return {l,w,h,b,n,far,before}
}
test('edit reflows established neighbors, undo and redo restore the full transaction',()=>{
 const {l,w,b,n,far,before}=fixture()
 try{
  const original=l.readWorkspace(w.id)
  l.edit(b.id,textDocument('Expanded'),true,b.revisionId,undefined,{before,after:30})
  expect(l.placement(n.id).y).toBe(138);expect(l.placement(far.id).y).toBe(900)
  const changed=l.readWorkspace(w.id);l.undo(w.id);expect(l.readWorkspace(w.id)).toEqual(original)
  l.redo(w.id);expect(l.readWorkspace(w.id)).toEqual(changed)
  expect(()=>l.edit(b.id,textDocument('Stale'),true,b.revisionId,undefined,{before,after:30})).toThrow(/revision/i)
  expect(l.readWorkspace(w.id)).toEqual(changed)
 }finally{l.close()}
})
test('role change recalculates both incident gaps and undo restores all geometry',()=>{
 const {l,w,b,n,before}=fixture()
 try{
  const original=l.readWorkspace(w.id)
  l.setTextRole([b.id],{role:'subheading'},{before,after:{...before,[b.id]:25}})
  expect(l.placement(b.id).y).toBe(61);expect(l.placement(n.id).y).toBe(141)
  l.undo(w.id);expect(l.readWorkspace(w.id)).toEqual(original)
 }finally{l.close()}
})
test('locked downstream is unchanged and warning is returned; invalid measurements fail closed',()=>{
 const {l,w,b,n,before}=fixture()
 try{
  l.flags([n.id],{locked:true})
  const result=l.edit(b.id,textDocument('Expanded'),true,b.revisionId,undefined,{before,after:30})
  expect(result.layoutWarning).toMatch(/spacing/i);expect(l.placement(n.id).y).toBe(128)
  const snapshot=l.readWorkspace(w.id)
  expect(()=>l.edit(b.id,textDocument('Invalid'),false,undefined,undefined,{before,after:NaN})).toThrow()
  expect(()=>validateRendererCommand({type:'edit',id:b.id,content:textDocument('Invalid'),measurement:{before,after:-1}})).toThrow()
  expect(l.readWorkspace(w.id)).toEqual(snapshot)
 }finally{l.close()}
})
test('different immediate group contexts do not reflow across membership',()=>{
 const {l,w,b,n,before}=fixture()
 try{
  l.group([n.id,l.add(w.id,{x:300,y:400,width:200},textDocument('Group member')).id])
  l.edit(b.id,textDocument('Expanded'),false,b.revisionId,undefined,{before,after:30})
  expect(l.placement(n.id).y).toBe(128)
 }finally{l.close()}
})
test('tidy uses role gap for a same-context horizontal row',()=>{
 const l=openLibrary(':memory:')
 try{
  const w=l.createWorkspace('Canvas','Tidy'),a=l.add(w.id,{x:0,y:0,width:100}),b=l.add(w.id,{x:300,y:0,width:100})
  l.tidy([a.id,b.id],{[a.id]:48,[b.id]:48})
  expect(l.placement(b.id).x).toBe(121)
 }finally{l.close()}
})
test('nested sections reconcile frames with measured reflow and undo restores frames',()=>{
 const {l,w,h,b,n,far,before}=fixture()
 try{
  const parent=l.createSection(w.id,'Parent',{x:-40,y:-70,width:300,height:250},[h.id,b.id,n.id])
  const child=l.createSection(w.id,'Child',{x:-24,y:-44,width:248,height:236},[h.id,b.id,n.id],parent.id)
  const original=l.readWorkspace(w.id)
  l.edit(b.id,textDocument('Expanded'),false,b.revisionId,undefined,{before,after:80})
  expect(l.placement(n.id).y).toBe(188);expect(l.placement(far.id).y).toBe(900)
  const updated=l.readWorkspace(w.id),c=updated.sections!.find(s=>s.id===child.id)!,p=updated.sections!.find(s=>s.id===parent.id)!
  expect(c.y+c.height).toBeGreaterThanOrEqual(188+40);expect(p.y+p.height).toBeGreaterThanOrEqual(c.y+c.height)
  l.undo(w.id);expect(l.readWorkspace(w.id)).toEqual(original)
 }finally{l.close()}
})

test('geometry-derived runs survive a close and reopen without persisted ownership',()=>{
 const dir=mkdtempSync(join(tmpdir(),'ll3nn-rhythm-reopen-')),path=join(dir,'library.sqlite')
 let l:ReturnType<typeof openLibrary>|undefined
 try{
  const f=fixture(path);l=f.l;l.close();l=undefined
  l=openLibrary(path)
  expect(l.placement(f.n.id).y).toBe(128)
  l.edit(f.b.id,textDocument('Expanded after reopen'),false,f.b.revisionId,undefined,{before:f.before,after:30})
  expect(l.placement(f.n.id).y).toBe(138)
 }finally{l?.close();rmSync(dir,{recursive:true,force:true})}
})
