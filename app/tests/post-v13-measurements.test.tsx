// @vitest-environment jsdom
import React from 'react'
import {render,fireEvent,cleanup,within,act} from '@testing-library/react'
import {afterEach,expect,test,vi} from 'vitest'
import {Workspace} from '../src/ui/Workspace'
import {defaultUISettings} from '../src/core/preferences'
import {textDocument,type Placement,type Section} from '../src/core/types'
import {readUISettings} from '../src/core/preferences'
import {defaultShortcuts} from '../src/core/shortcuts'
import {snapMovement} from '../src/ui/spatial'
Element.prototype.getAnimations=()=>[]
Element.prototype.scrollIntoView=()=>{}
vi.stubGlobal('ResizeObserver',class {observe(){} unobserve(){} disconnect(){}})
afterEach(()=>{cleanup();vi.useRealTimers()})
const noop=()=>{}
const w={id:'w',name:'Example',kind:'Canvas' as const,createdAt:1,forkOf:null}
const section:Section={id:'s',workspaceId:w.id,parentId:null,title:'Research',x:0,y:0,width:300,height:200,color:'neutral',collapsed:false,locked:false}
const placement=(id:string,groupId:string|null,x:number):Placement=>({id,workspaceId:w.id,itemId:id,revisionId:id,sharedRevisionId:id,originId:null,originWorkspaceId:null,kind:'text',x,y:30,width:100,locked:false,converted:false,deleted:false,groupId,content:textDocument(id),url:null,mediaHash:null,crop:null})
const props={editTarget:null,onDiscard:noop,ui:defaultUISettings,workspaces:[w],camera:{x:0,y:0,scale:1},onCamera:noop,onAdd:()=>undefined,onEdit:noop,onTransform:noop,onSection:noop,onSectionActions:noop,onConnect:noop,onPreview:noop,onMention:noop,onSelect:noop,onPull:noop,onPush:noop,onActions:noop,onCapture:noop,onDropMaterial:noop,onRefresh:noop,renderDetails:(tools:React.ReactNode)=>tools}

test('retired settings and shortcut are ignored without resetting unrelated custom settings',()=>{
 const ui=readUISettings({fibonacciMovementWorkspaces:{w:true},showMeasurements:true,canvasFontSize:18,shortcuts:{...defaultShortcuts,search:'Mod+Shift+Y',fibonacciMovement:'Mod+Shift+I'}} as never)
 expect(ui).not.toHaveProperty('fibonacciMovementWorkspaces')
 expect(ui).not.toHaveProperty('showMeasurements')
 expect(ui.shortcuts).not.toHaveProperty('fibonacciMovement')
 expect(ui.shortcuts.search).toBe('Mod+Shift+Y')
 expect(ui.canvasFontSize).toBe(18)
 expect(defaultShortcuts).not.toHaveProperty('fibonacciMovement')
})
test('ordinary movement is exact without snapping',()=>{
 expect(snapMovement({x:0,y:0,width:100,height:80},[],{x:17,y:-30},1,'off',0)).toEqual({delta:{x:17,y:-30},guides:[]})
})
test('distance overlay is Option-only, rounds labels, and clears on release or blur without mutation',()=>{
 const onTransform=vi.fn(),a=placement('a',null,0),b=placement('b',null,112.6)
 const view={...w,placements:[a,b],connections:[]}
 const r=render(<Workspace {...props} selected={[]} view={view} onTransform={onTransform}/>)
 const box=r.container.querySelector('[data-box-id="a"]')!
 const overlay=()=>r.queryByLabelText('World-unit distance measurements')
 fireEvent.pointerEnter(box)
 expect(overlay()).toBeNull()
 fireEvent.keyDown(window,{key:'Alt',altKey:true})
 expect(overlay()?.querySelector('text')?.textContent).toBe('13')
 fireEvent.keyUp(window,{key:'Alt'})
 expect(overlay()).toBeNull()
 fireEvent.keyDown(window,{key:'Alt',altKey:true})
 expect(overlay()).not.toBeNull()
 fireEvent.blur(window)
 expect(overlay()).toBeNull()
 expect(onTransform).not.toHaveBeenCalled()
 expect(b.x-a.x-a.width).toBeCloseTo(12.6)
 expect(r.queryByRole('button',{name:'Fibonacci movement'})).toBeNull()
})
