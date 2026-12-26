// @vitest-environment jsdom
import React from 'react'
import {render,fireEvent,cleanup} from '@testing-library/react'
import {afterEach,expect,test,vi} from 'vitest'
import {ConnectionMergeDialog} from '../src/ui/ConnectionLifecycleDialog'
import {connectionFingerprint} from '../src/core/connectionGraph'
import type {Connection,WorkspaceView} from '../src/core/types'
Element.prototype.getAnimations=()=>[]
Element.prototype.scrollIntoView=()=>{}
vi.stubGlobal('ResizeObserver',class {observe(){} unobserve(){} disconnect(){}})
afterEach(cleanup)
test('review dialog submits only explicitly chosen fields and the exact original fingerprints',()=>{
 const a:Connection={id:'a',workspaceId:'w',fromId:'one',toId:'three',explanation:'First',originId:null,label:'Original'}
 const b:Connection={...a,id:'b',fromId:'two',explanation:'Second',label:'Other'}
 const view:WorkspaceView={id:'w',name:'Fixture',kind:'Canvas',createdAt:1,forkOf:null,placements:[],connections:[a,b]}
 const onConfirm=vi.fn(),onClose=vi.fn(),r=render(<ConnectionMergeDialog view={view} conflicts={[[a,b]]} onConfirm={onConfirm} onClose={onClose}/>)
 const confirm=r.getByRole('button',{name:'Confirm and archive alternatives'}) as HTMLButtonElement
 expect(confirm.disabled).toBe(true)
 fireEvent.click(r.getAllByRole('radio')[1])
 fireEvent.change(r.getByLabelText('Explanation for connection set 1'),{target:{value:'a'}})
 fireEvent.change(r.getByLabelText('Label for connection set 1'),{target:{value:'a'}})
 fireEvent.change(r.getByLabelText('Label for connection set 1'),{target:{value:''}})
 fireEvent.click(confirm)
 expect(onConfirm).toHaveBeenCalledWith([{survivorId:'b',sources:{explanation:'a'},expected:{a:connectionFingerprint(a),b:connectionFingerprint(b)}}])
})
