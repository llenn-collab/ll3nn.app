// @vitest-environment jsdom
import React from 'react'
import {render,fireEvent,cleanup} from '@testing-library/react'
import {afterEach,expect,test,vi} from 'vitest'
import {Settings} from '../src/ui/Settings'
import {defaultUISettings} from '../src/core/preferences'
Element.prototype.scrollIntoView=()=>{}
Element.prototype.checkVisibility=()=>true
Element.prototype.getAnimations=()=>[]
vi.stubGlobal('ResizeObserver',class {observe(){} unobserve(){} disconnect(){}})
afterEach(cleanup)
test('appearance uses T3 color scheme tiles and no reference-only settings',()=>{
 const onTheme=vi.fn(),noop=()=>{}
 const r=render(<Settings theme="dark" ui={defaultUISettings} onUI={noop} onTheme={onTheme} onClose={noop} onSwitch={noop}/>)
 expect(r.getByRole('dialog',{name:'Settings'}).getAttribute('data-app-modal')).not.toBeNull()
 expect(r.queryByRole('button',{name:'Design system'})).toBeNull()
 expect(r.getByRole('button',{name:'Use dark mode'}).getAttribute('aria-pressed')).toBe('true')
 fireEvent.click(r.getByRole('button',{name:'Use light mode'}))
 expect(onTheme).toHaveBeenCalledWith('light')
})
test('settings search finds functional keyboard bindings',()=>{
 const noop=()=>{},r=render(<Settings theme="dark" ui={defaultUISettings} onUI={noop} onTheme={noop} onClose={noop} onSwitch={noop}/>)
 fireEvent.change(r.getByLabelText('Search settings'),{target:{value:'duplicate selected'}})
 expect(r.getByRole('button',{name:'Edit Duplicate selected shortcut'})).toBeTruthy()
})
