// @vitest-environment jsdom
import React from 'react'
import {render,fireEvent,cleanup} from '@testing-library/react'
import {afterEach,expect,test,vi} from 'vitest'
import {Sidebar} from '../src/ui/Sidebar'
import {CommandPalette} from '../src/ui/CommandPalette'

import {ContextChip as ReferenceChip} from '../src/ui/ContextChip'

import {Settings} from '../src/ui/Settings'
import {SectionActions} from '../src/ui/SectionActions'
import {MaterialActions} from '../src/ui/MaterialActions'

import {defaultUISettings} from '../src/core/preferences'
Element.prototype.scrollIntoView=()=>{}
Element.prototype.checkVisibility=()=>true
Element.prototype.getAnimations=()=>[]
vi.stubGlobal("ResizeObserver",class {observe(){} unobserve(){} disconnect(){}})
afterEach(cleanup)
test('live sidebar uses the original T3 button and input primitives',()=>{
 const onSearch=vi.fn(),noop=()=>{}
 const {getByRole,getByLabelText}=render(<Sidebar pinned={[]} recent={[]} workspaces={[]} activeId={null} width={256} collapsed={false} folded={{Canvas:false,Universe:false}} onFold={noop} onPin={noop} onOpen={noop} onNew={noop} onSearch={onSearch} onSettings={noop} onResize={noop} onRename={noop} onTrash={noop} onOpenTrash={noop}/>)
 expect(getByRole('combobox',{name:'Search threads'}).getAttribute('data-slot')).toBe('input')
 expect(getByRole('button',{name:'New thread'}).getAttribute('data-sidebar')).toBe('menu-button')
})
test('live settings uses the original T3 switch and updates preferences',()=>{
 const onUI=vi.fn(),noop=()=>{}
 const {getByRole}=render(<Settings theme="dark" ui={defaultUISettings} onUI={onUI} onTheme={noop} onClose={noop} onSwitch={noop}/>)
 const toggle=getByRole('switch',{name:'Reduce motion'})
 expect(toggle.getAttribute('data-slot')).toBe('switch')
 fireEvent.click(toggle);expect(onUI).toHaveBeenCalledWith({reducedMotion:true})
})
test('settings navigation and theme picker use specialized upstream primitives',()=>{
 const noop=()=>{}, {getByRole}=render(<Settings theme="dark" ui={defaultUISettings} onUI={noop} onTheme={noop} onClose={noop} onSwitch={noop}/>)
 expect(getByRole('button',{name:'Appearance'}).getAttribute('data-slot')).toBe('sidebar-menu-button')
 expect(getByRole('combobox',{name:'App zoom'}).getAttribute('data-slot')).toBe('select-trigger')
 expect(getByRole('button',{name:'Use dark mode'}).getAttribute('aria-pressed')).toBe('true')
})
test('workspace reference renders the upstream ContextChip and invokes preview',()=>{
 const onPreview=vi.fn(),reference={targetId:'missing',targetKind:'Canvas' as const,fallback:'Research'}
 const {getByRole}=render(<ReferenceChip reference={reference} workspaces={[]} onPreview={onPreview}/>)
 const chip=getByRole('button',{name:'Research'});expect(chip.getAttribute('data-slot')).toBe('context-chip');expect(chip.getAttribute('data-state')).toBe('unresolved');fireEvent.click(chip);expect(onPreview).toHaveBeenCalledWith(reference)
})
test('palette renders the actual upstream command dialog and result item',async()=>{
 const action=vi.fn(),noop=()=>{}
 const {getByRole,findByText}=render(<CommandPalette items={[{id:'one',label:'Open workspace',icon:'canvas',action}]} onClose={noop}/>)
 expect(getByRole('dialog',{name:'Command palette'}).getAttribute('data-slot')).toBe('command-dialog-popup')
 expect((await findByText('Open workspace')).closest('[data-slot=command-item]')).not.toBeNull()
})
test('section editor uses source-backed dialog and retains its save operation',()=>{
 const onCommand=vi.fn(),onClose=vi.fn()
 const section={id:'s',workspaceId:'w',title:'Notes',x:0,y:0,width:260,height:160,parentId:null,color:'neutral' as const,collapsed:false,locked:false}
 const view={id:'w',kind:'Canvas' as const,name:'Example',createdAt:1,forkOf:null,placements:[],connections:[],sections:[section]}
 const r=render(<SectionActions section={section} view={view} onClose={onClose} onCommand={onCommand}/>)
 expect(r.getByRole('dialog',{name:'Section · Notes'}).getAttribute('data-slot')).toBe('dialog-popup')
 fireEvent.change(r.getByLabelText('Title'),{target:{value:'Updated'}})
 fireEvent.click(r.getByRole('button',{name:'Save section'}))
 expect(onCommand).toHaveBeenCalledWith(expect.objectContaining({type:'updateSection',id:'s',patch:expect.objectContaining({title:'Updated'})}))
 fireEvent.click(r.getByRole('button',{name:'Delete section…'}))
 expect(r.getByRole('button',{name:'Unwrap'})).toBeTruthy()
 expect(r.getByRole('button',{name:'Cancel'})).toBeTruthy()
 fireEvent.click(r.getByRole('button',{name:'Delete with contents'}))
 expect(onCommand).toHaveBeenCalledWith({type:'deleteSection',id:'s',deleteContents:true})
})
test('material actions use source-backed dialog without bypassing confirmation',()=>{
 const onCommand=vi.fn()
 const view={id:'w',kind:'Canvas' as const,name:'Example',createdAt:1,forkOf:null,placements:[],connections:[]}
 const r=render(<MaterialActions view={view} selected={[]} onClose={()=>{}} onCommand={onCommand}/>)
 expect(r.getByRole('dialog',{name:'0 selected · Actions'}).getAttribute('data-slot')).toBe('dialog-popup')
 expect(onCommand).not.toHaveBeenCalled()
})
