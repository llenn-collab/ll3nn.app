// @vitest-environment jsdom
import React from 'react'
import {render,fireEvent,cleanup} from '@testing-library/react'
import {afterEach,expect,test,vi} from 'vitest'
import {Sidebar} from '../src/ui/Sidebar'
import {DetailsPanel} from '../src/ui/DetailsPanel'
import {Workspace} from '../src/ui/Workspace'
import {defaultUISettings} from '../src/core/preferences'
Element.prototype.getAnimations=()=>[]
Element.prototype.scrollIntoView=()=>{}
vi.stubGlobal('ResizeObserver',class {observe(){} unobserve(){} disconnect(){}})
afterEach(cleanup)
const noop=()=>{}
const w={id:'a',name:'Example',kind:'Canvas' as const,createdAt:1,forkOf:null}
test('sidebar shows T3 thread search, new thread and icon-only settings and removes collapsed rail',()=>{
 const onNew=vi.fn(), props={pinned:[],recent:[],workspaces:[w],activeId:'a',width:280,collapsed:false,folded:{Canvas:false,Universe:false},onFold:noop,onPin:noop,onOpen:noop,onNew,onSearch:noop,onSettings:noop,onResize:noop,onRename:noop,onTrash:noop,onOpenTrash:noop}
 const r=render(<Sidebar {...props}/>)
 expect(r.getByLabelText('Search threads')).toBeTruthy()
 fireEvent.click(r.getByRole('button',{name:'New thread'}));expect(onNew).toHaveBeenCalledOnce()
 expect(r.getByRole('button',{name:'Settings'}).textContent).toBe('')
 r.rerender(<Sidebar {...props} collapsed/>)
 expect(r.queryByLabelText('Search threads')).toBeNull()
})
test('details uses floating Thread Details card without a legacy portal mount',()=>{
 const r=render(<DetailsPanel view={{...w,placements:[],connections:[]}} selected={[]} width={280} onResize={noop} onClose={noop} onCommand={noop} onActions={noop} onRecovery={noop} onSection={noop} onFocus={noop} onReviews={noop}/>)
 expect(r.container.querySelector('[data-thread-details-card]')).not.toBeNull()
 expect(r.queryByRole('region',{name:'Workspace'})).toBeNull()
 expect(r.queryByRole('heading')).toBeNull()
 expect(r.queryByText('Thread details')).toBeNull()
 expect(r.container.querySelector('[data-canvas-controls-mount]')).toBeNull()
})

test('closed details leaves no duplicate floating canvas toolbar',()=>{
 const view={...w,placements:[],connections:[]}
 const r=render(<Workspace editTarget={null} onDiscard={noop} ui={defaultUISettings} view={view} workspaces={[w]} camera={{x:0,y:0,scale:1}} onCamera={noop} onAdd={()=>undefined} onEdit={noop} onTransform={noop} onSection={noop} onSectionActions={noop} onConnect={noop} onPreview={noop} onMention={noop} onSelect={noop} selected={[]} onPull={noop} onPush={noop} onActions={noop} onCapture={noop} onDropMaterial={noop} onRefresh={noop}/>)
 expect(r.queryByRole('button',{name:'Fit canvas'})).toBeNull()
 expect(r.queryByRole('button',{name:'Zoom in'})).toBeNull()
})
test('sidebar does not display inactive T3-only controls',()=>{
 const r=render(<Sidebar pinned={[]} recent={[]} workspaces={[w]} activeId="a" width={280} collapsed={false} folded={{Canvas:false,Universe:false}} onFold={noop} onPin={noop} onOpen={noop} onNew={noop} onSearch={noop} onSettings={noop} onResize={noop} onRename={noop} onTrash={noop} onOpenTrash={noop}/>)
 expect(r.queryByRole('button',{name:'Usage'})).toBeNull()
 expect(r.queryByRole('button',{name:/Settled/})).toBeNull()
})
test('the sole canvas tool set follows the details panel and keyboard zoom remains available when closed',()=>{
 const onCamera=vi.fn(),view={...w,placements:[],connections:[]}
 const props={editTarget:null,onDiscard:noop,ui:defaultUISettings,view,workspaces:[w],camera:{x:0,y:0,scale:1},onCamera,onAdd:()=>undefined,onEdit:noop,onTransform:noop,onSection:noop,onSectionActions:noop,onConnect:noop,onPreview:noop,onMention:noop,onSelect:noop,selected:[],onPull:noop,onPush:noop,onActions:noop,onCapture:noop,onDropMaterial:noop,onRefresh:noop}
 const renderDetails=(tools:React.ReactNode)=><DetailsPanel view={view} tools={tools} selected={[]} width={280} onResize={noop} onClose={noop} onCommand={noop} onActions={noop} onRecovery={noop} onSection={noop} onFocus={noop} onReviews={noop}/>
 const r=render(<Workspace {...props} renderDetails={renderDetails}/>)
 expect(r.getAllByRole('button',{name:'Fit canvas'})).toHaveLength(1)
 expect(r.queryByRole('button',{name:'Zoom out'})).toBeNull()
 expect([...r.container.querySelectorAll('[data-slot=thread-details-control]')].map(el=>el.textContent?.trim())).toEqual(['Fibonacci movement · Off','Fit canvas','Add','Group','Section','Ownership','Branch','Push','Lock','Delete'])
 fireEvent.keyDown(r.getByLabelText('Infinite canvas'),{key:'+'})
 expect(onCamera.mock.lastCall?.[0].scale).toBeCloseTo(1.2)
 r.rerender(<Workspace {...props}/>)
 expect(r.queryByRole('group',{name:'Canvas tools'})).toBeNull()
 fireEvent.keyDown(r.getByLabelText('Infinite canvas'),{key:'-'})
 expect(onCamera.mock.lastCall?.[0].scale).toBeCloseTo(1/1.2)
})
test('pinned workspaces occur once and search history only records completed searches',()=>{
 const onOpen=vi.fn(),other={...w,id:'b',name:'Research',kind:'Universe' as const}
 const r=render(<Sidebar pinned={['a']} recent={[]} workspaces={[w,other]} activeId="a" width={280} collapsed={false} folded={{Canvas:false,Universe:false}} onFold={noop} onPin={noop} onOpen={onOpen} onNew={noop} onSearch={noop} onSettings={noop} onResize={noop} onRename={noop} onTrash={noop} onOpenTrash={noop}/>)
 expect(r.getAllByRole('button',{name:'Canvas Example'})).toHaveLength(1)
 const field=r.getByLabelText('Search threads')
 fireEvent.change(field,{target:{value:'Res'}})
 expect(r.getByRole('option',{name:'Universe Research'})).toBeTruthy()
 expect(r.queryByRole('button',{name:'Recent searches'})).toBeNull()
 fireEvent.keyDown(field,{key:'Enter'})
 expect(onOpen).toHaveBeenCalledWith('b')
 expect(r.getByRole('button',{name:'Recent searches'})).toBeTruthy()
})

import {textDocument,type Placement} from '../src/core/types'
test('group selection, member scope, resize handle and wrapping require an explicit selection',()=>{
 const onCamera=vi.fn(),onSelect=vi.fn(),onSection=vi.fn()
 const placements:Placement[]=['first','second'].map((id,i)=>({id,workspaceId:w.id,itemId:id,revisionId:id,sharedRevisionId:id,originId:null,originWorkspaceId:null,kind:'text',x:i*300,y:30,width:200,locked:false,converted:false,deleted:false,groupId:'group',content:textDocument(id),url:null,mediaHash:null,crop:null}))
 const view={...w,placements,connections:[]}
 const props={editTarget:null,onDiscard:noop,ui:defaultUISettings,view,workspaces:[w],camera:{x:0,y:0,scale:1},onCamera,onAdd:()=>undefined,onEdit:noop,onTransform:noop,onSection:noop,onSectionActions:noop,onConnect:noop,onPreview:noop,onMention:noop,onSelect:noop,selected:[],onPull:noop,onPush:noop,onActions:noop,onCapture:noop,onDropMaterial:noop,onRefresh:noop}
 function Canvas(){
  const [selected,setSelected]=React.useState<string[]>([])
  return <Workspace {...props} selected={selected} onSelect={ids=>{setSelected(ids);onSelect(ids)}} onSection={onSection} renderDetails={tools=>tools}/>
 }
 const r=render(<Canvas/>)
 const wrap=r.getByTitle('Create section') as HTMLButtonElement
 expect(wrap.disabled).toBe(true)
 const first=r.container.querySelector('[data-box-id="first"]')!
 first.setPointerCapture=vi.fn()
 fireEvent.pointerDown(first,{button:0,pointerId:1,clientX:0,clientY:0})
 fireEvent.pointerUp(first,{button:0,pointerId:1,clientX:0,clientY:0})
 expect(onSelect).toHaveBeenLastCalledWith(['first','second'])
 expect(wrap.disabled).toBe(false)
 expect(r.getByRole('button',{name:'Resize group'})).toBeTruthy()
 fireEvent.doubleClick(first)
 expect(onSelect).toHaveBeenLastCalledWith(['first'])
 fireEvent.keyDown(first,{key:'Escape'})
 expect(onSelect).toHaveBeenLastCalledWith(['first','second'])
 fireEvent.pointerDown(first,{button:0,metaKey:true,pointerId:2})
 expect(onSelect).toHaveBeenLastCalledWith(['first'])
})
