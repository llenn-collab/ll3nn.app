// @vitest-environment jsdom
import React from 'react'
import {render,fireEvent,cleanup} from '@testing-library/react'
import {afterEach,test,expect,vi} from 'vitest'
import {Sidebar} from '../src/ui/Sidebar'
Element.prototype.scrollIntoView=()=>{}
vi.stubGlobal('ResizeObserver',class {observe(){} disconnect(){} unobserve(){}})
afterEach(cleanup)
test('mixed recent workspaces are not grouped by kind and working/settled are exclusive',()=>{
 const noop=()=>{},onSettle=vi.fn(),workspaces=[{id:'a',name:'Alpha',kind:'Canvas' as const,createdAt:1,forkOf:null,trashedAt:null},{id:'b',name:'Beta',kind:'Universe' as const,createdAt:2,forkOf:null,trashedAt:null},{id:'c',name:'Gamma',kind:'Canvas' as const,createdAt:3,forkOf:null,trashedAt:null}]
 const r=render(<Sidebar pinned={[]} recent={['b','a','c']} projects={[{id:'p',name:'Research',createdAt:1}]} membership={{b:'p'}} settled={['c']} onSettle={onSettle} activeId="a" workspaces={workspaces} width={256} collapsed={false} folded={{Canvas:false,Universe:false}} onFold={noop} onPin={noop} onOpen={noop} onNew={noop} onSearch={noop} onSettings={noop} onResize={noop} onRename={noop} onTrash={noop} onOpenTrash={noop}/>)
 expect(r.queryByText('Universes')).toBeNull()
 expect(r.getByRole('button',{name:/Working/})).toBeTruthy()
 expect(r.getByText('Settled')).toBeTruthy()
 expect(r.getByText('Research')).toBeTruthy()
 expect(r.queryByRole('button',{name:'Canvas Gamma'})).toBeNull()
 fireEvent.click(r.getByRole('button',{name:/Settled/}))
 expect(r.getByRole('button',{name:'Canvas Gamma'})).toBeTruthy()
})
