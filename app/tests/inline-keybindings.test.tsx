// @vitest-environment jsdom
import React from 'react'
import {render,fireEvent,cleanup} from '@testing-library/react'
import {afterEach,test,expect,vi} from 'vitest'
import {ShortcutSettings} from '../src/ui/ShortcutSettings'
import {defaultShortcuts} from '../src/core/shortcuts'
Element.prototype.scrollIntoView=()=>{}
vi.stubGlobal('ResizeObserver',class {observe(){} disconnect(){} unobserve(){}})
afterEach(cleanup)
test('keybinding capture and save stays in the row rather than a modal',()=>{
 const onChange=vi.fn(),r=render(<ShortcutSettings shortcuts={{...defaultShortcuts}} onChange={onChange}/>)
 fireEvent.click(r.getByRole('button',{name:'Edit Duplicate selected shortcut'}))
 const capture=r.getByLabelText('Keybinding for Duplicate selected')
 expect(capture.getAttribute('placeholder')).toBe('Press shortcut')
 expect(r.queryByRole('dialog')).toBeNull()
 fireEvent.keyDown(capture,{key:'d',metaKey:true,shiftKey:true})
 expect(onChange).not.toHaveBeenCalled()
 fireEvent.click(r.getByRole('button',{name:'Save'}))
 expect(onChange.mock.calls[0][0].duplicate).toBe('Mod+Shift+D')
})
