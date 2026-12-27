// @vitest-environment jsdom
import {test,expect,vi,afterEach} from 'vitest'
import {render,fireEvent,cleanup,within} from '@testing-library/react'
import {Shell} from '../src/ui/Shell'
import {openLibrary} from '../src/core/library'
import {execute,type Command} from '../src/core/commands'
import {textDocument} from '../src/core/types'
Element.prototype.getAnimations=()=>[]
Element.prototype.scrollIntoView=()=>{}
Element.prototype.checkVisibility=()=>true
vi.stubGlobal('matchMedia',()=>({matches:false,addEventListener(){},removeEventListener(){}}))
vi.stubGlobal('ResizeObserver',class{observe(){} unobserve(){} disconnect(){}})
afterEach(()=>{cleanup();vi.restoreAllMocks()})
test('section details and shortcut duplicate the selected structure and select the new root',()=>{
 const l=openLibrary(':memory:'),w=l.createWorkspace('Canvas','Duplicate controls')
 try{
  const a=l.add(w.id,{x:100,y:100,width:120},textDocument('a')),s=l.createSection(w.id,'Research',{x:30,y:30,width:250,height:250},[a.id])
  l.updateSection(s.id,{locked:true});l.setSetting('activeWorkspace',w.id);l.setSetting('uiSettings',{canvasPanel:'details'})
  const writes=vi.fn((c:Command)=>execute(l,c))
  vi.stubGlobal('ll3nn',{execute:writes,knowledgeStatus:async()=>({}),recoveryStatus:async()=>({backupFolder:true})})
  const r=render(<Shell/>)
  fireEvent.keyDown(r.getByRole('button',{name:'Research section'}),{key:'Enter'})
  const duplicate=r.getByRole('button',{name:'Duplicate'}),del=r.getByRole('button',{name:'Delete'})
  expect((duplicate as HTMLButtonElement).disabled).toBe(false)
  expect(duplicate.compareDocumentPosition(del)&Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  fireEvent.click(duplicate)
  expect(writes.mock.calls.map(([c])=>c).filter(c=>c.type==='duplicateTargets').at(-1)).toMatchObject({targets:[{kind:'section',id:s.id}]})
  const copy=l.readWorkspace(w.id).sections!.find(q=>q.id!==s.id)!
  expect(copy.locked).toBe(false)
  expect(r.getAllByRole('button',{name:'Research section'}).filter(e=>e.getAttribute('aria-pressed')==='true')).toHaveLength(1)
  fireEvent.keyDown(window,{key:'d',metaKey:true})
  expect(writes.mock.calls.map(([c])=>c).filter(c=>c.type==='duplicateTargets').at(-1)).toMatchObject({targets:[{kind:'section',id:copy.id}]})
  expect(l.readWorkspace(w.id).sections).toHaveLength(3)
  fireEvent.keyDown(window,{key:'z',metaKey:true});expect(l.readWorkspace(w.id).sections).toHaveLength(2)
  expect(l.getSetting('activeWorkspace',null)).toBe(w.id)
 }finally{cleanup();l.close()}
})
test('context group, multi-selection palette and exact single keyboard action use typed duplicates',()=>{
 const l=openLibrary(':memory:'),w=l.createWorkspace('Canvas','Elements')
 try{
  const a=l.add(w.id,{x:30,y:80,width:120},textDocument('Alpha')),b=l.add(w.id,{x:200,y:80,width:120},textDocument('Beta')),z=l.add(w.id,{x:400,y:80,width:120},textDocument('Zulu'))
  l.group([a.id,b.id]);l.setSetting('activeWorkspace',w.id);l.setSetting('uiSettings',{canvasPanel:'details'})
  const writes=vi.fn((c:Command)=>execute(l,c)),last=()=>writes.mock.calls.map(([c])=>c).filter(c=>c.type==='duplicateTargets').at(-1)
  vi.stubGlobal('ll3nn',{execute:writes,knowledgeStatus:async()=>({}),recoveryStatus:async()=>({backupFolder:true})})
  const r=render(<Shell/>),box=(id:string)=>r.container.querySelector('[data-box-id="'+id+'"]')!
  fireEvent.contextMenu(box(a.id))
  fireEvent.click(within(r.getByRole('menu',{name:'Element actions'})).getByText('Duplicate'))
  expect(last()).toMatchObject({exact:true,targets:expect.arrayContaining([{kind:'placement',id:a.id},{kind:'placement',id:b.id}])})
  const copies=l.readWorkspace(w.id).placements.filter(p=>![a.id,b.id,z.id].includes(p.id))
  expect(copies).toHaveLength(2);expect(copies[0].groupId).toBe(copies[1].groupId)
  fireEvent.keyDown(r.getByLabelText('Infinite canvas'),{key:'Escape'})
  fireEvent.pointerDown(box(z.id),{button:0,shiftKey:true})
  fireEvent.pointerDown(box(a.id),{button:0,shiftKey:true})
  fireEvent.keyDown(window,{key:'k',metaKey:true})
  fireEvent.change(r.getByPlaceholderText('Search commands and workspaces…'),{target:{value:'Duplicate selected elements'}})
  fireEvent.click(r.getByText('Duplicate selected elements').closest('[role=option]')!,{detail:1})
  expect(last()).toMatchObject({targets:expect.arrayContaining([{kind:'placement',id:a.id},{kind:'placement',id:b.id},{kind:'placement',id:z.id}])})
  fireEvent.keyDown(r.getByLabelText('Infinite canvas'),{key:'Escape'})
  fireEvent.pointerDown(box(z.id),{button:0,shiftKey:true})
  fireEvent.keyDown(window,{key:'d',metaKey:true})
  expect(last()).toMatchObject({targets:[{kind:'placement',id:z.id}]})
  expect(l.getSetting('activeWorkspace',null)).toBe(w.id)
 }finally{cleanup();l.close()}
})
