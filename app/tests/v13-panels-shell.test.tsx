// @vitest-environment jsdom
import {seedLegacyGeometry} from './helpers/legacyGeometry'
import {test,expect,vi,afterEach} from 'vitest'
import {render,fireEvent,cleanup,waitFor} from '@testing-library/react'
import {Shell} from '../src/ui/Shell'
import {openLibrary} from '../src/core/library'
import {execute,type Command} from '../src/core/commands'
import type {ComponentProps} from 'react'
import type {Workspace} from '../src/ui/Workspace'
vi.mock('../src/ui/Workspace',()=>({Workspace:({view,renderDetails}:ComponentProps<typeof Workspace>)=><main className="canvas-viewport" tabIndex={0}>{view.name}<textarea aria-label="Editor"/>{renderDetails?.(null)}</main>}))
afterEach(()=>{cleanup();vi.unstubAllGlobals()})
function setup(){
 if(!HTMLElement.prototype.getAnimations)HTMLElement.prototype.getAnimations=()=>[]
 const l=openLibrary(':memory:'),w=l.createWorkspace('Canvas','Canvas one')
 l.createWorkspace('Universe','Universe two');l.setSetting('activeWorkspace',w.id)
 vi.stubGlobal('matchMedia',()=>({matches:false,addEventListener(){},removeEventListener(){}}))
 vi.stubGlobal('ResizeObserver',class{observe(){} disconnect(){} unobserve(){}})
 const writes=vi.fn((c:Command)=>execute(l,c))
 vi.stubGlobal('ll3nn',{execute:writes,knowledgeStatus:async()=>({}),recoveryStatus:async()=>({backupFolder:true})})
 return {l,w,writes}
}
const chord=(name:'sidebar'|'details',target:Window|HTMLElement=window,repeat=false)=>fireEvent.keyDown(target,{key:'b',metaKey:true,shiftKey:name==='details',repeat})
test('keyboard switches and pointer toggles; neither persists, requests force only a temporary sidebar',()=>{
 const {l,writes}=setup()
 try{
  let r=render(<Shell/>)
  const state=()=>r.queryByLabelText('Sidebar')?(r.queryByLabelText('Thread details')?'both':'sidebar'):r.queryByLabelText('Thread details')?'details':'neither'
  const button=(panel:'sidebar'|'details')=>r.getByRole('button',{name:panel==='sidebar'?/^(Expand|Collapse) sidebar$/:/^(Show|Hide) details$/})
  expect(state()).toBe('sidebar')
  const cases=[
   ['keyboard','sidebar','details'],['keyboard','details','sidebar'],['pointer','sidebar','neither'],
   ['keyboard','details','details'],['pointer','details','neither'],['pointer','sidebar','sidebar'],
   ['pointer','details','details'],['pointer','sidebar','sidebar'],['keyboard','details','details'],
   ['keyboard','sidebar','sidebar'],['pointer','sidebar','neither']
  ] as const
  for(const [origin,panel,next] of cases){
   const before=writes.mock.calls.filter(([c])=>c.type==='setUISettings').length
   if(origin==='keyboard')chord(panel);else fireEvent.click(button(panel),{detail:1})
   expect(state()).toBe(next)
   expect(execute(l,{type:'uiSettings'}).canvasPanel).toBe(next)
   expect(writes.mock.calls.filter(([c])=>c.type==='setUISettings')).toHaveLength(before+1)
  }
  r.unmount();r=render(<Shell/>);expect(state()).toBe('neither')
  fireEvent.click(r.getByRole('button',{name:'Requests'}));expect(state()).toBe('sidebar')
  expect((button('sidebar') as HTMLButtonElement).disabled).toBe(true);expect((button('details') as HTMLButtonElement).disabled).toBe(true)
  chord('sidebar');chord('details');expect(execute(l,{type:'uiSettings'}).canvasPanel).toBe('neither')
  fireEvent.keyDown(window,{key:'k',metaKey:true})
  fireEvent.change(r.getByPlaceholderText('Search commands and workspaces…'),{target:{value:'Toggle thread details'}})
  const paletteItem=r.getByText('Toggle thread details').closest('[role=option]')!
  expect(paletteItem.getAttribute('aria-disabled')).toBe('true')
  fireEvent.click(paletteItem,{detail:1});expect(execute(l,{type:'uiSettings'}).canvasPanel).toBe('neither')
  fireEvent.keyDown(r.getByPlaceholderText('Search commands and workspaces…'),{key:'Escape'})
  fireEvent.click(r.getByText('Return to canvas'));expect(state()).toBe('neither')
  chord('sidebar');fireEvent.click(r.getByText('Universe two'));expect(state()).toBe('sidebar')
  chord('sidebar');expect(state()).toBe('details')
  chord('details',r.getByLabelText('Editor'));expect(state()).toBe('details')
  chord('details',window,true);expect(state()).toBe('details')
  fireEvent.click(button('details'),{detail:0});expect(state()).toBe('sidebar')
 }finally{cleanup();l.close()}
})
test('palette pointer and keyboard origins use the same transitions, titlebar keyboard activation switches',()=>{
 const {l}=setup()
 try{
  const r=render(<Shell/>)
  const state=()=>execute(l,{type:'uiSettings'}).canvasPanel
  const choose=(label:string,detail:number)=>{
   fireEvent.keyDown(window,{key:'k',metaKey:true})
   fireEvent.change(r.getByPlaceholderText('Search commands and workspaces…'),{target:{value:label}})
   fireEvent.click(r.getByText(label),{detail})
  }
  choose('Collapse sidebar',1);expect(state()).toBe('neither')
  choose('Expand sidebar',0);expect(state()).toBe('sidebar')
  choose('Collapse sidebar',0);expect(state()).toBe('details')
  choose('Toggle thread details',1);expect(state()).toBe('neither')
  choose('Toggle thread details',0);expect(state()).toBe('details')
  choose('Toggle thread details',0);expect(state()).toBe('sidebar')
  fireEvent.click(r.getByRole('button',{name:'Collapse sidebar'}),{detail:0})
  expect(state()).toBe('details')
 }finally{cleanup();l.close()}
})
test('failed panel persistence retains old UI and shows the error; keyboard respects remap and unbinding',()=>{
 const {l,writes}=setup()
 try{
  const r=render(<Shell/>)
  const original=writes.getMockImplementation()!
  writes.mockImplementation((c:Command)=>{if(c.type==='setUISettings')throw new Error('Fixture write denied');return original(c)})
  chord('sidebar')
  expect(r.getByLabelText('Sidebar')).toBeTruthy()
  expect(execute(l,{type:'uiSettings'}).canvasPanel).toBe('sidebar')
  expect(r.getByRole('alert').textContent).toContain('Fixture write denied')
  writes.mockImplementation(original)
  fireEvent.click(r.getByText('Retry'))
  expect(execute(l,{type:'uiSettings'}).canvasPanel).toBe('details')
  r.unmount()
  const settings=execute(l,{type:'uiSettings'})
  execute(l,{type:'setUISettings',patch:{shortcuts:{...settings.shortcuts,sidebar:'Mod+Shift+Y',details:''}}})
  render(<Shell/>)
  chord('sidebar');chord('details')
  expect(execute(l,{type:'uiSettings'}).canvasPanel).toBe('details')
  fireEvent.keyDown(window,{key:'Y',metaKey:true,shiftKey:true})
  expect(execute(l,{type:'uiSettings'}).canvasPanel).toBe('sidebar')
 }finally{cleanup();l.close()}
})
test('keyboard and pointer activation on each titlebar control and palette row cover every state',()=>{
 const {l}=setup()
 try{
  let r=render(<Shell/>)
  const rows=[
   ['sidebar','details','details','neither','details'],
   ['details','sidebar','sidebar','sidebar','neither'],
   ['neither','sidebar','details','sidebar','details'],
  ] as const
  for(const [saved,keySidebar,keyDetails,ptrSidebar,ptrDetails] of rows){
   for(const surface of ['titlebar','palette'] as const){
    for(const [panel,detail,expected] of [
     ['sidebar',0,keySidebar],['details',0,keyDetails],
     ['sidebar',1,ptrSidebar],['details',1,ptrDetails]
    ] as const){
     r.unmount()
     execute(l,{type:'setUISettings',patch:{canvasPanel:saved}})
     r=render(<Shell/>)
     const label=panel==='sidebar'?(saved==='sidebar'?'Collapse sidebar':'Expand sidebar'):'Toggle thread details'
     if(surface==='titlebar')fireEvent.click(r.getByRole('button',{name:panel==='sidebar'?label:saved==='details'?'Hide details':'Show details'}),{detail})
     else{
      fireEvent.keyDown(window,{key:'k',metaKey:true})
      fireEvent.change(r.getByPlaceholderText('Search commands and workspaces…'),{target:{value:label}})
      fireEvent.click(r.getByText(label),{detail})
     }
     expect(execute(l,{type:'uiSettings'}).canvasPanel).toBe(expected)
     expect(!!r.queryByLabelText('Sidebar')).toBe(expected==='sidebar')
     expect(!!r.queryByLabelText('Thread details')).toBe(expected==='details')
    }
   }
  }
 }finally{cleanup();l.close()}
})

test('closing the focused pane restores trigger focus and palette Escape restores Requests focus',async()=>{
 const {l}=setup()
 try{
  const r=render(<Shell/>)
  const workspace=r.getByText('Universe two').closest('button')!
  workspace.focus()
  chord('sidebar',workspace)
  await waitFor(()=>expect(document.activeElement).toBe(r.getByRole('button',{name:'Expand sidebar'})))
  fireEvent.click(r.getByRole('button',{name:'Requests'}))
  const search=r.getByRole('searchbox',{name:'Search requests'})
  search.focus()
  fireEvent.keyDown(search,{key:'k',metaKey:true})
  const palette=r.getByPlaceholderText('Search commands and workspaces…')
  fireEvent.keyDown(palette,{key:'Escape'})
  await waitFor(()=>expect(document.activeElement).toBe(search))
  expect(execute(l,{type:'uiSettings'}).canvasPanel).toBe('details')
 }finally{cleanup();l.close()}
})
test('Fibonacci shortcut and Thread Details toggle are scoped to the current workspace',()=>{
 const {l,w}=setup()
 try{
  const r=render(<Shell/>)
  fireEvent.keyDown(window,{key:'i',metaKey:true,shiftKey:true})
  expect(execute(l,{type:'uiSettings'}).fibonacciMovementWorkspaces).toEqual({[w.id]:true})
  fireEvent.keyDown(window,{key:'i',metaKey:true,shiftKey:true,repeat:true})
  expect(execute(l,{type:'uiSettings'}).fibonacciMovementWorkspaces).toEqual({[w.id]:true})
  fireEvent.click(r.getByText('Universe two'))
  const other=l.listWorkspaces().find(x=>x.id!==w.id)!
  expect(execute(l,{type:'uiSettings'}).fibonacciMovementWorkspaces[other.id]).toBeUndefined()
  fireEvent.keyDown(window,{key:'i',metaKey:true,shiftKey:true})
  expect(execute(l,{type:'uiSettings'}).fibonacciMovementWorkspaces).toEqual({[w.id]:true,[other.id]:true})
 }finally{cleanup();l.close()}
})
