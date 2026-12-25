// @vitest-environment jsdom
import React from 'react'
import {render,fireEvent,cleanup,within} from '@testing-library/react'
import {afterEach,test,expect,vi} from 'vitest'
import {SidebarThreadRow} from '../src/ui/t3/SidebarThreadRow'
import {CatalogueInspector} from '../src/ui/t3/CatalogueInspector'
import {fixtureById} from '../src/ui/t3/catalogue'
afterEach(cleanup)
vi.stubGlobal('ResizeObserver',class {observe(){} disconnect(){} unobserve(){}})
const workspace={id:'w',name:'Example',kind:'Canvas' as const,createdAt:1,forkOf:null,trashedAt:null}
test('the thread card has no visible action button and its keyboard context menu is source-ordered with inert unsupported actions',()=>{
 const onOpen=vi.fn(),onPin=vi.fn()
 const r=render(<SidebarThreadRow workspace={workspace} active={false} pinned={false} onOpen={onOpen} onRename={()=>{}} onPin={onPin} onTrash={()=>{}}/>)
 const row=r.getByRole('button',{name:'Canvas Example'})
 expect(r.queryByRole('button',{name:'Actions for Example'})).toBeNull()
 fireEvent.keyDown(row,{key:'F10',shiftKey:true})
 const menu=r.getByRole('menu')
 const entries=within(menu).getAllByRole('menuitem')
 expect(entries.map(e=>e.getAttribute('data-thread-action'))).toEqual((fixtureById('menu.buildSidebarThreadMenuItems-base')!.expected as {id:string}[]).map(e=>e.id))
 expect(within(menu).getByRole('menuitem',{name:/Mark unread/}).getAttribute('aria-disabled')).toBe('true')
 fireEvent.click(within(menu).getByRole('menuitem',{name:'Pin'}))
 expect(onPin).toHaveBeenCalledTimes(1)
 expect(onOpen).not.toHaveBeenCalled()
})
test('catalogue renders the pinned menu tree without invoking any product action',()=>{
 const r=render(<CatalogueInspector/>)
 fireEvent.change(r.getByLabelText('Search catalogue'),{target:{value:'buildSidebarThreadMenuItems-base'}})
 const specimen=r.getByLabelText('Rendered source menu specimen')
 expect(within(specimen).getByText('Mark unread')).toBeTruthy()
 expect(within(specimen).getByText('Continue on another machine…')).toBeTruthy()
 expect(within(specimen).queryByRole('button')).toBeNull()
})
test('right click preserves card selection; source state changes unpin and wake labels',()=>{
 const onOpen=vi.fn(),onPin=vi.fn(),onSnooze=vi.fn(),onSettle=vi.fn()
 const r=render(<SidebarThreadRow workspace={workspace} active={false} pinned settled snoozed onOpen={onOpen} onRename={()=>{}} onPin={onPin} onTrash={()=>{}} onSnooze={onSnooze} onSettle={onSettle}/>)
 const row=r.getByRole('button',{name:'Canvas Example'})
 fireEvent.contextMenu(row,{button:2,clientX:50,clientY:50})
 const menu=r.getByRole('menu')
 expect(within(menu).getByRole('menuitem',{name:'Unpin'})).toBeTruthy()
 expect(within(menu).getByRole('menuitem',{name:'Un-settle'})).toBeTruthy()
 fireEvent.click(within(menu).getByRole('menuitem',{name:'Wake'}))
 expect(onSnooze).toHaveBeenCalledWith(null)
 expect(onOpen).not.toHaveBeenCalled()
 expect(onPin).not.toHaveBeenCalled()
})
