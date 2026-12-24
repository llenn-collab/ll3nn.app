// @vitest-environment jsdom
import React from 'react'
import {render,fireEvent,cleanup} from '@testing-library/react'
import {afterEach,expect,test,vi} from 'vitest'
import {Sidebar} from '../src/ui/Sidebar'
import {CommandPalette} from '../src/ui/CommandPalette'

import {ContextChip as ReferenceChip} from '../src/ui/ContextChip'

import {Settings} from '../src/ui/Settings'
import {defaultUISettings} from '../src/core/preferences'
Element.prototype.scrollIntoView=()=>{}
Element.prototype.checkVisibility=()=>true
Element.prototype.getAnimations=()=>[]
vi.stubGlobal("ResizeObserver",class {observe(){} unobserve(){} disconnect(){}})
afterEach(cleanup)
test('live sidebar uses the original T3 button and input primitives',()=>{
 const onSearch=vi.fn(),noop=()=>{}
 const {getByRole,getByLabelText}=render(<Sidebar pinned={[]} recent={[]} workspaces={[]} activeId={null} width={256} collapsed={false} folded={{Canvas:false,Universe:false}} onFold={noop} onPin={noop} onOpen={noop} onNew={noop} onSearch={onSearch} onSettings={noop} onResize={noop} onRename={noop} onTrash={noop} onOpenTrash={noop}/>)
 const search=getByRole('button',{name:'Search (⌘K)'})
 expect(search.getAttribute('data-slot')).toBe('button')
 fireEvent.click(search);expect(onSearch).toHaveBeenCalledOnce()
 expect(getByLabelText('Filter workspaces').getAttribute('data-slot')).toBe('input')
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
 expect(getByRole('combobox',{name:'Theme'}).getAttribute('data-slot')).toBe('select-trigger')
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
