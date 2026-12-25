// @vitest-environment jsdom
import {render,fireEvent,cleanup} from '@testing-library/react'
import {afterEach,expect,test} from 'vitest'
import {CatalogueInspector} from '../src/ui/t3/CatalogueInspector'
afterEach(cleanup)
test('developer catalogue is inspectable and inert without native window IPC',()=>{
 const r=render(<CatalogueInspector/>)
 fireEvent.change(r.getByLabelText('Fixture family'),{target:{value:'menu'}})
 fireEvent.change(r.getByLabelText('Search catalogue'),{target:{value:'buildSidebarThreadMenuItems-base'}})
 expect(r.getByRole('status').textContent).toBe('1 fixtures')
 fireEvent.click(r.getByText('Expected result or capture instruction'))
 expect(r.getByText(/"id": "pin"/)).toBeTruthy()
 // The displayed prototype labels are text, never a live action/component.
 expect(r.queryByRole('button',{name:'Pin'})).toBeNull()
 expect(r.queryByRole('link')).toBeNull()
 fireEvent.change(r.getByLabelText('Search catalogue'),{target:{value:'not-a-specimen'}})
 expect(r.getByRole('status').textContent).toBe('0 fixtures')
})
