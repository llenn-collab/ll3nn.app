// @vitest-environment jsdom
import {test,expect,vi,afterEach} from 'vitest'
import {render,fireEvent,cleanup,within,waitFor} from '@testing-library/react'
import {Shell} from '../src/ui/Shell'
import {MaterialView} from '../src/ui/MaterialView'
import {openLibrary} from '../src/core/library'
import {execute,type Command} from '../src/core/commands'
import {normalizeGeneral} from '../src/core/generalPreferences'
import type {ComponentProps} from 'react'
import type {Workspace} from '../src/ui/Workspace'
import type {Placement} from '../src/core/types'
vi.mock('../src/ui/Workspace',()=>({Workspace:({view,camera,onCapture,renderDetails}:ComponentProps<typeof Workspace>)=><main className="canvas-viewport" data-testid="canvas" data-workspace={view.id} data-camera={JSON.stringify(camera)}>{renderDetails?.(null)}<button onClick={()=>onCapture({x:50,y:60,width:260},'link')}>Explicit capture</button></main>}))
afterEach(()=>{cleanup();vi.unstubAllGlobals()})
function setup(){
 Element.prototype.scrollIntoView=()=>{};Element.prototype.getAnimations=()=>[];Element.prototype.checkVisibility=()=>true
 vi.stubGlobal('matchMedia',()=>({matches:false,addEventListener(){},removeEventListener(){}}))
 vi.stubGlobal('ResizeObserver',class{observe(){} unobserve(){} disconnect(){}})
 const l=openLibrary(':memory:'),a=l.createWorkspace('Canvas','A'),b=l.createWorkspace('Universe','B')
 const nav=execute(l,{type:'createProject',name:'Project'}),project=nav.projects[0].id
 execute(l,{type:'moveWorkspaceProject',id:b.id,projectId:project})
 l.setSetting('activeWorkspace',a.id)
 execute(l,{type:'setCamera',id:b.id,camera:{x:170,y:230,scale:1.5},session:execute(l,{type:'librarySession'})})
 const writes=vi.fn((c:Command)=>execute(l,c)),previewMedia=vi.fn(async()=>null),openExternal=vi.fn(async()=>{})
 vi.stubGlobal('ll3nn',{execute:writes,knowledgeStatus:async()=>({}),recoveryStatus:async()=>({backupFolder:true}),previewMedia,openExternal})
 return {l,a,b,project,writes,previewMedia,openExternal}
}
test('General controls persist startup, kind, project and capture defaults used by existing routes',async()=>{
 const {l,a,b,project}=setup()
 try{
  let r=render(<Shell/>)
  const choose=async(label:string,option:string)=>{
   fireEvent.click(r.getByRole('combobox',{name:label}))
   const target=await within(r.getAllByRole('listbox').at(-1)!).findByRole('option',{name:option})
   fireEvent.pointerDown(target,{pointerType:'mouse',button:0});fireEvent.pointerUp(target,{pointerType:'mouse',button:0});fireEvent.click(target,{detail:1})
   await waitFor(()=>expect(r.getByRole('combobox',{name:label}).getAttribute('aria-expanded')).toBe('false'))
  }
  fireEvent.click(r.getByRole('button',{name:'Settings'}))
  fireEvent.click(r.getByRole('button',{name:'General'}))
  expect(r.queryByText('Local library')).toBeNull()
  await choose('Open on startup','Specific workspace')
  await choose('Startup workspace','B')
  await choose('New workspace type','Universe')
  await choose('New workspace project','Project')
  await choose('Capture destination','A')
  fireEvent.change(r.getByRole('textbox',{name:'New workspace name'}),{target:{value:'Default note'}})
  fireEvent.click(r.getByRole('switch',{name:'Restore canvas camera'}))
  await choose('Panel on startup','Thread details')
  expect(execute(l,{type:'uiSettings'}).general).toMatchObject({startup:'workspace',startupWorkspaceId:b.id,defaultKind:'Universe',defaultProjectId:project,captureWorkspaceId:a.id,defaultName:'Default note',restoreCamera:false,startupPanel:'details'})
  r.unmount();r=render(<Shell/>)
  expect(r.getByTestId('canvas').dataset.workspace).toBe(b.id)
  expect(r.getByTestId('canvas').dataset.camera).toBe(JSON.stringify({x:0,y:0,scale:1}))
  expect(execute(l,{type:'cameraState'})[b.id]).toEqual({x:170,y:230,scale:1.5})
  expect(execute(l,{type:'getPreferences'}).activeWorkspace).toBe(b.id)
  expect(execute(l,{type:'uiSettings'}).canvasPanel).toBe('details')
  fireEvent.keyDown(window,{key:'k',metaKey:true})
  fireEvent.change(r.getByPlaceholderText('Search commands and workspaces…'),{target:{value:'Capture image or link'}})
  fireEvent.click(r.getByText('Capture image or link'))
  let dialog=within(r.getByRole('dialog',{name:'Capture material'}))
  expect((dialog.getByLabelText('Capture destination') as HTMLSelectElement).value).toBe(a.id)
  fireEvent.change(dialog.getByLabelText('Capture destination'),{target:{value:b.id}})
  fireEvent.change(dialog.getByLabelText('Web address'),{target:{value:'https://example.com/'}})
  fireEvent.click(dialog.getByRole('button',{name:'Add reference'}))
  expect(execute(l,{type:'read',id:b.id}).placements[0].url).toBe('https://example.com/')
  fireEvent.click(r.getByRole('button',{name:'Explicit capture'}))
  dialog=within(r.getByRole('dialog',{name:'Capture material'}))
  expect((dialog.getByLabelText('Capture destination') as HTMLSelectElement).value).toBe(b.id)
  fireEvent.click(dialog.getByRole('button',{name:'Close capture'}))
  fireEvent.keyDown(window,{key:'k',metaKey:true})
  fireEvent.change(r.getByPlaceholderText('Search commands and workspaces…'),{target:{value:'New workspace'}})
  fireEvent.click(r.getByText('New workspace'))
  dialog=within(r.getByRole('dialog',{name:'New workspace'}))
  expect(dialog.getByRole('button',{name:'Universe'}).className).toBe('active')
  expect((dialog.getByLabelText('Project') as HTMLSelectElement).value).toBe(project)
  expect((dialog.getByLabelText('Name') as HTMLInputElement).value).toBe('Default note')
  fireEvent.click(dialog.getByRole('button',{name:'Canvas'}))
  fireEvent.change(dialog.getByLabelText('Project'),{target:{value:''}})
  fireEvent.click(dialog.getByRole('button',{name:'Create'}))
  const created=execute(l,{type:'list'}).find(w=>w.name==='Default note')!
  expect(created.kind).toBe('Canvas')
  expect(execute(l,{type:'navigation'}).membership[created.id]).toBeUndefined()
 }finally{cleanup();l.close()}
})
test('external link preference reuses supported previews and never externalizes workspace references',async()=>{
 const {l,b,previewMedia,openExternal}=setup(),onPreview=vi.fn()
 try{
  const image={kind:'image',url:'https://example.com/image.png',id:'image',mediaHash:null} as Placement
  const r=render(<MaterialView placement={image} workspaces={[]} onPreview={onPreview} externalLinks="preview"/>)
  fireEvent.click(r.getByText(image.url!))
  await waitFor(()=>expect(previewMedia).toHaveBeenCalledWith(image.url,false,true))
  expect(openExternal).not.toHaveBeenCalled()
  fireEvent.click(r.getByText('Open in browser'));expect(openExternal).toHaveBeenCalledWith(image.url)
  r.rerender(<MaterialView placement={image} workspaces={[]} onPreview={onPreview} externalLinks="browser"/>)
  fireEvent.click(r.getByText(image.url!));expect(openExternal).toHaveBeenCalledTimes(2)
  const reference={targetId:b.id,targetKind:b.kind,fallback:b.name}
  r.rerender(<MaterialView placement={{kind:'text',content:{type:'doc',content:[{type:'paragraph',content:[{type:'workspaceReference',attrs:reference}]}]}} as unknown as Placement} workspaces={[b]} onPreview={onPreview} externalLinks="browser"/>)
  fireEvent.click(r.getByRole('button',{name:'B'}));expect(onPreview).toHaveBeenCalledWith(reference);expect(openExternal).toHaveBeenCalledTimes(2)
 }finally{cleanup();l.close()}
})
