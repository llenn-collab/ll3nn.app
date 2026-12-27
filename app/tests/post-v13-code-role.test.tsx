// @vitest-environment jsdom
import {test,expect,vi,afterEach} from 'vitest'
import {render,fireEvent,cleanup,within} from '@testing-library/react'
import {useState} from 'react'
import {StructuredElement} from '../src/ui/StructuredElement'
import {structuredDocument,readStructured,type Code} from '../src/core/structured'
import {CodeEditor} from '../src/ui/CodeEditor'
Element.prototype.getAnimations=()=>[]
Element.prototype.scrollIntoView=()=>{}
Element.prototype.checkVisibility=()=>true
vi.stubGlobal('ResizeObserver',class{observe(){} unobserve(){} disconnect(){}})
afterEach(cleanup)
const initial:Code={kind:'code',source:'{"name": "value", "count": 2}',language:'json',wrap:true,numbers:false,collapsed:false}
test('search language, preserve source, edit multiline, and display one canonical source',()=>{
 const change=vi.fn()
 function Harness(){const [v,set]=useState(initial);return <StructuredElement content={structuredDocument(v)} onEdit={doc=>{const next=readStructured(doc) as Code;change(next);set(next)}}/>}
 const r=render(<Harness/>)
 const input=r.getByLabelText('Code source') as HTMLTextAreaElement
 expect(input.value).toBe(initial.source)
 fireEvent.click(r.getByRole('button',{name:'Code language'}))
 fireEvent.change(r.getByLabelText('Search languages'),{target:{value:'bash'}})
 fireEvent.click(r.getByRole('button',{name:'Bash'}))
 expect(change).toHaveBeenLastCalledWith({...initial,language:'bash'})
 fireEvent.change(input,{target:{value:'echo hello\n# comment\n'}})
 expect(change.mock.calls.at(-1)?.[0].source).toBe('echo hello\n# comment\n')
 expect(r.container.querySelector('.syntax-comment')?.textContent).toBe('# comment')
 fireEvent.click(r.getByRole('button',{name:'Code language'}))
 fireEvent.change(r.getByLabelText('Search languages'),{target:{value:'plain'}})
 fireEvent.click(r.getByRole('button',{name:'Plain text'}))
 expect(r.container.querySelector('.syntax-comment')).toBeNull()
 fireEvent.click(r.getByRole('button',{name:'Code language'}))
 fireEvent.change(r.getByLabelText('Search languages'),{target:{value:'json'}})
 fireEvent.click(r.getByRole('button',{name:'JSON'}))
 expect(input.value).toBe('echo hello\n# comment\n')
})
test('readonly and editable code share local lexical renderer; theme changes do not modify source',()=>{
 const change=vi.fn(),r=render(<CodeEditor value={initial} onChange={change} readOnly theme="light"/>)
 expect(r.container.querySelector('.syntax-string')).toBeTruthy()
 expect(r.queryByLabelText('Code source')).toBeNull()
 r.rerender(<CodeEditor value={initial} onChange={change} readOnly={false} theme="dark"/>)
 expect(r.container.querySelector('[data-code-theme=dark]')).toBeTruthy()
 expect(r.container.querySelector('.syntax-number')?.textContent).toBe('2')
 expect(r.getByLabelText('Code source')).toHaveProperty('value',initial.source)
 expect(change).not.toHaveBeenCalled()
})
