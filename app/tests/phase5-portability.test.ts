import {test,expect} from 'vitest'
import {openLibrary} from '../src/core/library'
import {textDocument} from '../src/core/types'
import {structuredDocument,readStructured} from '../src/core/structured'
import {interpretPaste,validatePortable,layoutPositions} from '../src/core/portable'
const g={x:100,y:100,width:240}
test('native portable copy remaps all graph identities, retains offline assets, drafts, sections and internal edges',()=>{
 const l=openLibrary(':memory:')
 try{
  const a=l.createWorkspace('Canvas','A'),b=l.createWorkspace('Universe','B'),p=l.add(a.id,g,textDocument('original')),q=l.pull(p.id,b.id,g,p.revisionId)
  l.edit(p.id,textDocument('local draft'))
  const table=l.add(a.id,{...g,x:500},structuredDocument({kind:'table',rows:[['one','two']],header:true,widths:[128,128]}))
  const image=l.importImage(a.id,{...g,y:500},Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLbtAAAAABJRU5ErkJggg==','base64'),'image/png')
  const section=l.createSection(a.id,'Section',{x:50,y:50,width:800,height:800},[p.id,table.id,image.id])
  l.connect(p.id,table.id,'explicit')
  const pkg=l.exportPortable({workspaceIds:[a.id],outside:'preserve'})
  expect(validatePortable(JSON.parse(JSON.stringify(pkg)))).toEqual(pkg)
  const dest=l.createWorkspace('Canvas','Imported'),r=l.importPortable(dest.id,pkg,{x:0,y:0},'freeform')
  expect(r.placementIds).toHaveLength(3)
  const v=l.readWorkspace(dest.id),copy=v.placements.find(p=>p.content.content?.[0].content?.[0].text==='local draft')!
  expect(copy.id).not.toBe(p.id);expect(copy.itemId).not.toBe(p.itemId);expect(copy.revisionId).not.toBe(copy.sharedRevisionId)
  expect(l.revisionContent(copy.sharedRevisionId)).toEqual(textDocument('original'))
  expect(v.sections![0].id).not.toBe(section.id);expect(copy.sectionId).toBe(v.sections![0].id)
  expect(v.connections[0].fromId).toBe(copy.id);expect(v.connections[0].explanation).toBe('explicit')
  expect(v.placements.find(p=>p.kind==='image')?.mediaHash).toBe(image.mediaHash)
  expect(l.placement(q.id).content).toEqual(textDocument('original'))
  l.undo(dest.id);expect(l.readWorkspace(dest.id).placements).toEqual([])
 }finally{l.close()}
})
test('portable import fails closed on incompatible version, duplicate IDs, unsafe asset and cyclic sections',()=>{
 const l=openLibrary(':memory:')
 try{
  const w=l.createWorkspace('Canvas','A'),p=l.add(w.id,g),s=l.createSection(w.id,'Box',{...g,height:300},[p.id]),dest=l.createWorkspace('Canvas','B')
  const valid=l.exportPortable({workspaceIds:[w.id],outside:'preserve'})
  const mutate=(f:(v:any)=>void)=>{const bad=JSON.parse(JSON.stringify(valid));f(bad);expect(()=>l.importPortable(dest.id,bad,{x:0,y:0},'freeform')).toThrow();expect(l.readWorkspace(dest.id).placements).toEqual([])}
  mutate(v=>v.version=999)
  mutate(v=>v.workspaces[0].placements.push(v.workspaces[0].placements[0]))
  mutate(v=>v.assets.push({hash:'../escape',mime:'image/png',bytes:'aGVsbG8='}))
  mutate(v=>v.workspaces[0].sections[0].parentId=s.id)
 }finally{l.close()}
})
test('smart paste recognises explicit structures, leaves ambiguous graph text intact, avoids existing boxes',()=>{
 const md=interpretPaste('# Study\n\n## Topic\n\nSome prose.\n\n- [ ] Task\n- [x] Done\n\n```js\n  const x=1;\n```\n\n| A | B |\n|---|---|\n| x | y |')
 expect(md.document.workspaces[0].name).toBe('Study')
 expect(md.document.workspaces[0].sections!.length).toBe(1)
 expect(md.document.workspaces[0].placements.map(p=>readStructured(p.content)?.kind??'text')).toEqual(['text','checklist','code','table'])
 const graph=interpretPaste('graph TD\n A[Alpha] --> B[Beta]')
 expect(graph.document.workspaces[0].connections.length).toBe(1)
 const ambiguous=interpretPaste('graph TD\n A --> B --> C')
 expect(ambiguous.warnings.length).toBeGreaterThan(0);expect(ambiguous.document.workspaces[0].connections).toEqual([])
 const positions=layoutPositions([{id:'a',width:240,height:100},{id:'b',width:240,height:100}],[],[{x:0,y:0,width:300,height:300}],{x:0,y:0},'grid')
 expect(positions.a.x>=300||positions.a.y>=300).toBe(true);expect(positions.a).not.toEqual(positions.b)
})
test('graph JSON retains explicit anchors, fills missing positions, and blocks overlap before writes',()=>{
 const l=openLibrary(':memory:');try{
  const w=l.createWorkspace('Canvas','Destination'),existing=l.add(w.id,{x:0,y:0,width:300},textDocument('existing'))
  const p=interpretPaste(JSON.stringify({title:'Graph',nodes:[{id:'one',text:'A',x:0,y:0},{id:'two',text:'B'}],edges:[{from:'one',to:'two'}]}))
  expect(p.document.workspaces[0].connections).toHaveLength(1)
  expect(()=>l.importPortable(w.id,p.document,{x:0,y:0},'freeform')).toThrow(/overlap/i)
  expect(l.readWorkspace(w.id).placements).toEqual([existing])
  const result=l.importPortable(w.id,p.document,{x:600,y:600},'freeform')
  expect(l.placement(result.placementIds[0]).x).toBe(600)
  const anchor=l.placement(result.placementIds[0]),next=l.placement(result.placementIds[1]);expect(next.x>=anchor.x+anchor.width+13||next.y>=anchor.y+100+13).toBe(true)
 }finally{l.close()}
})
