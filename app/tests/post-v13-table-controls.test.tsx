// @vitest-environment jsdom
import {test,expect,vi,afterEach} from 'vitest'
import {render,fireEvent,cleanup,within,waitFor} from '@testing-library/react'
import {Shell} from '../src/ui/Shell'
import {Workspace} from '../src/ui/Workspace'
import {openLibrary} from '../src/core/library'
import {execute,type Command} from '../src/core/commands'
import {defaultUISettings} from '../src/core/preferences'
import {initialStructured,readStructured,structuredDocument,type Table} from '../src/core/structured'
import {textDocument} from '../src/core/types'
Element.prototype.getAnimations=()=>[]
Element.prototype.scrollIntoView=()=>{}
Element.prototype.checkVisibility=()=>true
vi.stubGlobal('matchMedia',()=>({matches:false,addEventListener(){},removeEventListener(){}}))
vi.stubGlobal('ResizeObserver',class{observe(){} unobserve(){} disconnect(){}})
afterEach(()=>{cleanup();vi.restoreAllMocks()})
test('centered picker, dimension save, cancelled shrink, delete and undo use the same revision history',async()=>{
 const l=openLibrary(':memory:'),w=l.createWorkspace('Canvas','Table fixture')
 try{
  l.setSetting('activeWorkspace',w.id);l.setSetting('uiSettings',{canvasPanel:'details'})
  const writes=vi.fn((c:Command)=>execute(l,c))
  vi.stubGlobal('ll3nn',{execute:writes,knowledgeStatus:async()=>({}),recoveryStatus:async()=>({backupFolder:true})})
  const r=render(<Shell/>)
  fireEvent.click(r.getByRole('button',{name:'Table'}))
  const picker=r.getByRole('dialog',{name:'Add table'})
  expect(within(picker).getAllByRole('button',{name:/rows by/})).toHaveLength(64)
  fireEvent.click(within(picker).getByRole('button',{name:'2 rows by 3 columns'}))
  const get=()=>execute(l,{type:'read',id:w.id}).placements[0]
  const id=get().id,table=()=>readStructured(get().content) as Table
  expect(table().rows).toEqual([['','',''],['','','']])
  expect(r.getByRole('button',{name:'Table settings'})).toBeTruthy()
  await waitFor(()=>expect(r.getAllByRole('textbox',{name:/Row .* column/})).toHaveLength(6))
  const settings=()=>{fireEvent.click(r.getByRole('button',{name:'Table settings'}));return within(r.getByRole('dialog',{name:'Table settings'}))}
  let s=settings()
  expect(s.getAllByRole('button').map(b=>b.textContent)).toEqual(['Save','Delete'])
  fireEvent.change(s.getByLabelText('Rows'),{target:{value:'3'}})
  fireEvent.click(s.getByRole('button',{name:'Save'}))
  expect(table().rows).toHaveLength(3)
  expect(writes.mock.calls.map(([c])=>c).reverse().find(c=>c.type==='edit')).toMatchObject({id,expectedRevisionId:expect.any(String)})
  fireEvent.keyDown(window,{key:'z',metaKey:true});expect(table().rows).toHaveLength(2)
  fireEvent.click(r.getByRole('button',{name:'Table · 2 × 3'}))
  fireEvent.change(r.getByRole('textbox',{name:'Row 2 column 3'}),{target:{value:'keep'}})
  expect(table().rows[1][2]).toBe('keep')
  const confirm=vi.spyOn(window,'confirm').mockReturnValue(false)
  s=settings();fireEvent.change(s.getByLabelText('Columns'),{target:{value:'2'}})
  fireEvent.click(s.getByRole('button',{name:'Save'}));expect(table().rows[1][2]).toBe('keep');expect(confirm).toHaveBeenCalledOnce()
  confirm.mockReturnValue(true);fireEvent.click(s.getByRole('button',{name:'Save'}));expect(table().rows[0]).toHaveLength(2)
  fireEvent.keyDown(window,{key:'z',metaKey:true});expect(table().rows[1][2]).toBe('keep')
  s=settings();fireEvent.click(s.getByRole('button',{name:'Delete'}))
  expect(execute(l,{type:'read',id:w.id}).placements).toHaveLength(0)
  fireEvent.keyDown(window,{key:'z',metaKey:true});expect(get().id).toBe(id);expect(table().rows[1][2]).toBe('keep')
 }finally{cleanup();l.close()}
})
test('only a single selected simple table exposes the gear, and protection disables editing',()=>{
 const l=openLibrary(':memory:'),w=l.createWorkspace('Canvas','Fixture'),p=l.add(w.id,{x:0,y:0,width:400},initialStructured('table',[2,3])),q=l.add(w.id,{x:500,y:0,width:200},textDocument('Other'))
 try{
  const noop=()=>{},props={editTarget:null,onDiscard:noop,ui:defaultUISettings,workspaces:[w],camera:{x:0,y:0,scale:1},onCamera:noop,onAdd:()=>undefined,onEdit:noop,onTransform:noop,onSection:vi.fn(),onSectionActions:noop,onConnect:noop,onPreview:noop,onMention:noop,onSelect:noop,onPull:noop,onPush:noop,onActions:noop,onCapture:noop,onDropMaterial:noop,onRefresh:noop,renderDetails:(tools:React.ReactNode)=>tools}
  const view=execute(l,{type:'read',id:w.id})
  const r=render(<Workspace {...props} selected={[p.id]} view={view}/>)
  expect(r.getByRole('button',{name:'Table settings'})).toBeTruthy()
  r.rerender(<Workspace {...props} selected={[p.id,q.id]} view={view}/>);expect(r.queryByRole('button',{name:'Table settings'})).toBeNull()
  const legacy={...p,content:structuredDocument({...(readStructured(p.content) as Table),format:undefined})}
  r.rerender(<Workspace {...props} selected={[p.id]} view={{...view,placements:[legacy,q]}}/>);expect(r.queryByRole('button',{name:'Table settings'})).toBeNull()
  r.rerender(<Workspace {...props} selected={[p.id]} view={{...view,placements:[{...p,locked:true},q]}}/>)
  expect((r.getByRole('button',{name:'Table settings'}) as HTMLButtonElement).disabled).toBe(true)
  fireEvent.click(r.getByRole('button',{name:'Table settings'}));expect(props.onSection).not.toHaveBeenCalled()
 }finally{cleanup();l.close()}
})
