// @vitest-environment jsdom
import React from 'react'
import {render,fireEvent,cleanup} from '@testing-library/react'
import {afterEach,expect,test,vi} from 'vitest'
import {Sidebar} from '../src/ui/Sidebar'
import {DetailsPanel} from '../src/ui/DetailsPanel'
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
test('details uses floating Thread Details card and original sections, with canvas controls mount',()=>{
 const r=render(<DetailsPanel view={{...w,placements:[],connections:[]}} selected={[]} width={280} onResize={noop} onClose={noop} onCommand={noop} onActions={noop} onRecovery={noop} onSection={noop} onFocus={noop} onReviews={noop}/>)
 expect(r.container.querySelector('[data-thread-details-card]')).not.toBeNull()
 expect(r.getByRole('region',{name:'Workspace'})).toBeTruthy()
 expect(r.container.querySelector('[data-canvas-controls-mount]')).not.toBeNull()
})
