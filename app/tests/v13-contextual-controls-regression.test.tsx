// @vitest-environment jsdom
import React from 'react'
import {render,fireEvent,cleanup,within,act} from '@testing-library/react'
import {afterEach,expect,test,vi} from 'vitest'
import {Workspace} from '../src/ui/Workspace'
import {defaultUISettings} from '../src/core/preferences'
import {textDocument,type Placement,type Section} from '../src/core/types'
import {groupControl} from '../src/core/canvasControls'
Element.prototype.getAnimations=()=>[]
Element.prototype.scrollIntoView=()=>{}
vi.stubGlobal('ResizeObserver',class {observe(){} unobserve(){} disconnect(){}})
afterEach(()=>{cleanup();vi.useRealTimers()})
const noop=()=>{}
const w={id:'w',name:'Example',kind:'Canvas' as const,createdAt:1,forkOf:null}
const section:Section={id:'s',workspaceId:w.id,parentId:null,title:'Research',x:0,y:0,width:300,height:200,color:'neutral',collapsed:false,locked:false}
const placement=(id:string,groupId:string|null,x:number):Placement=>({id,workspaceId:w.id,itemId:id,revisionId:id,sharedRevisionId:id,originId:null,originWorkspaceId:null,kind:'text',x,y:30,width:100,locked:false,converted:false,deleted:false,groupId,content:textDocument(id),url:null,mediaHash:null,crop:null})
const props={editTarget:null,onDiscard:noop,ui:defaultUISettings,workspaces:[w],camera:{x:0,y:0,scale:1},onCamera:noop,onAdd:()=>undefined,onEdit:noop,onTransform:noop,onSection:noop,onSectionActions:noop,onConnect:noop,onPreview:noop,onMention:noop,onSelect:noop,onPull:noop,onPush:noop,onActions:noop,onCapture:noop,onDropMaterial:noop,onRefresh:noop,renderDetails:(tools:React.ReactNode)=>tools}
test('section settings only appear in the selected Details row; right-click remains available',()=>{
 const onSectionActions=vi.fn(),view={...w,sections:[section],placements:[],connections:[]}
 const r=render(<Workspace {...props} selected={[]} view={view} onSectionActions={onSectionActions}/>)
 const canvas=r.getByLabelText('Infinite canvas'),details=r.getByRole('group',{name:'Canvas tools'})
 expect(within(canvas).queryByRole('button',{name:/Section settings/})).toBeNull()
 expect(within(details).queryByRole('button',{name:/Section settings/})).toBeNull()
 ;(canvas as HTMLElement).setPointerCapture=vi.fn()
 fireEvent.pointerDown(r.getByLabelText('Research top boundary'),{button:0,pointerId:1,clientX:0,clientY:0})
 fireEvent.pointerUp(canvas,{button:0,pointerId:1,clientX:0,clientY:0})
 const gear=within(details).getByRole('button',{name:'Section settings for Research'})
 fireEvent.click(gear)
 expect(onSectionActions).not.toHaveBeenCalled()
 expect(r.getByRole('dialog',{name:'Section settings'})).toBeTruthy()
 fireEvent.keyDown(canvas,{key:'Escape'})
 expect(within(details).getByRole('button',{name:/Section settings/})).toBeTruthy()
 fireEvent.keyDown(canvas,{key:'Escape'})
 expect(within(details).queryByRole('button',{name:/Section settings/})).toBeNull()
 fireEvent.contextMenu(r.getByLabelText('Research top boundary'))
 expect(onSectionActions).toHaveBeenLastCalledWith('s')
 expect(within(details).getByRole('button',{name:'Section settings for Research'})).toBeTruthy()
})
test('a fully selected group plus another independent unit must offer Group',()=>{
 expect(groupControl({selectedUnits:2,selectedGroups:['g'],fullySelectedGroups:['g']})).toMatchObject({kind:'group',disabled:false})
 const view={...w,placements:[placement('a','g',0),placement('b','g',113),placement('c',null,500)],connections:[]}
 const r=render(<Workspace {...props} selected={['a','c']} view={view}/>)
 expect(r.getByRole('button',{name:'Group'})).toBeTruthy()
 expect(r.queryByRole('button',{name:'Ungroup'})).toBeNull()
 r.rerender(<Workspace {...props} selected={['a','b']} view={view}/>)
 expect(r.getByRole('button',{name:'Ungroup'})).toBeTruthy()
 r.rerender(<Workspace {...props} selected={['a','b','c']} view={view}/>)
 expect(r.getByRole('button',{name:'Group'})).toBeTruthy()
 const locked={...view,placements:view.placements.map(p=>p.id==='b'?{...p,locked:true}:p)}
 r.rerender(<Workspace {...props} selected={['a','b']} view={locked}/>)
 expect((r.getByRole('button',{name:'Ungroup'}) as HTMLButtonElement).disabled).toBe(true)
})
test('Fit restarts after deselection and reselecting the same element',()=>{
 const onCamera=vi.fn(),view={...w,placements:[placement('a',null,0)],connections:[]}
 const r=render(<Workspace {...props} view={view} selected={['a']} onCamera={onCamera}/>)
 fireEvent.click(r.getByRole('button',{name:'Fit selection'}))
 expect(r.getByRole('button',{name:'Fit canvas'})).toBeTruthy()
 r.rerender(<Workspace {...props} view={view} selected={[]} onCamera={onCamera}/>)
 r.rerender(<Workspace {...props} view={view} selected={['a']} onCamera={onCamera}/>)
 expect(r.getByRole('button',{name:'Fit selection'})).toBeTruthy()
})


test('empty canvas Fit is disabled and keyboard Fit cannot move the camera',()=>{
 const onCamera=vi.fn(),view={...w,placements:[],connections:[]}
 const r=render(<Workspace {...props} selected={[]} view={view} onCamera={onCamera}/>)
 expect((r.getByRole('button',{name:'Fit canvas'}) as HTMLButtonElement).disabled).toBe(true)
 fireEvent.keyDown(r.getByLabelText('Infinite canvas'),{key:'f'})
 expect(onCamera).not.toHaveBeenCalled()
})
test('selection change cancels deferred Fit even when the camera and view remain unchanged',()=>{
 const onCamera=vi.fn(),view={...w,placements:[placement('a',null,0),placement('b',null,400)],connections:[]}
 const r=render(<Workspace {...props} selected={['a']} view={view} onCamera={onCamera}/>)
 vi.useFakeTimers()
 fireEvent.click(r.getByRole('button',{name:'Fit selection'}))
 expect(onCamera).toHaveBeenCalledTimes(1)
 const camera=onCamera.mock.calls[0][0]
 r.rerender(<Workspace {...props} selected={['b']} view={view} camera={camera} onCamera={onCamera}/>)
 act(()=>vi.advanceTimersByTime(150))
 expect(onCamera).toHaveBeenCalledTimes(1)
 expect(r.getByRole('button',{name:'Fit selection'})).toBeTruthy()
})
test('locked section selection never dispatches a geometry mutation',()=>{
 const onSection=vi.fn(),view={...w,sections:[{...section,locked:true}],placements:[],connections:[]}
 const r=render(<Workspace {...props} selected={[]} view={view} onSection={onSection}/>)
 fireEvent.pointerDown(r.getByLabelText('Research top boundary'),{button:0,pointerId:1})
 expect(r.getByRole('button',{name:'Section settings for Research'})).toBeTruthy()
 expect(onSection).not.toHaveBeenCalled()
})
test('manual zoom cancels a pending Fit measurement correction',()=>{
 const onCamera=vi.fn(),view={...w,placements:[placement('a',null,0)],connections:[]}
 const r=render(<Workspace {...props} selected={['a']} view={view} onCamera={onCamera}/>)
 vi.useFakeTimers()
 fireEvent.click(r.getByRole('button',{name:'Fit selection'}))
 const camera=onCamera.mock.calls[0][0]
 r.rerender(<Workspace {...props} selected={['a']} view={view} camera={camera} onCamera={onCamera}/>)
 fireEvent.keyDown(r.getByLabelText('Infinite canvas'),{key:'+'})
 expect(onCamera).toHaveBeenCalledTimes(2)
 act(()=>vi.advanceTimersByTime(150))
 expect(onCamera).toHaveBeenCalledTimes(2)
 expect(r.getByRole('button',{name:'Fit canvas'})).toBeTruthy()
})

test('Escape cancels an armed section drag and releases capture before pointer-up',()=>{
 const onSection=vi.fn(),view={...w,sections:[section],placements:[],connections:[]}
 const r=render(<Workspace {...props} selected={[]} view={view} onSection={onSection}/>)
 const canvas=r.getByLabelText('Infinite canvas')
 canvas.setPointerCapture=vi.fn();canvas.hasPointerCapture=vi.fn(()=>true);canvas.releasePointerCapture=vi.fn()
 fireEvent.pointerDown(r.getByLabelText('Research top boundary'),{button:0,pointerId:1,clientX:0,clientY:0})
 expect(canvas.setPointerCapture).toHaveBeenCalled()
 fireEvent.keyDown(canvas,{key:'Escape'})
 expect(canvas.releasePointerCapture).toHaveBeenCalled()
 fireEvent.pointerUp(canvas,{button:0,pointerId:1,clientX:100,clientY:100})
 expect(onSection).not.toHaveBeenCalled()
})
