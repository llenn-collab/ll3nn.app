// @vitest-environment jsdom
import {useState} from 'react'
import {test,expect,vi,afterEach} from 'vitest'
import {render,cleanup,fireEvent,screen,waitFor} from '@testing-library/react'
import {StructuredElement} from '../src/ui/StructuredElement'
import {initialStructured,readStructured,structuredDocument,type Table} from '../src/core/structured'
const seed={...(readStructured(initialStructured('table',[2,3])) as Table),rows:[['old','middle',''],['last','','']]}
function Fixture({editable=true,outerKey=()=>{}}:{editable?:boolean;outerKey?:()=>void}){
 const [doc,setDoc]=useState(structuredDocument(seed))
 return <div onKeyDown={outerKey}><StructuredElement content={doc} onEdit={editable?setDoc:undefined}/><output data-testid="model">{JSON.stringify((readStructured(doc) as Table).rows)}</output></div>
}
const cell=(r:number,c:number)=>screen.getByLabelText('Row '+r+' column '+c) as HTMLTextAreaElement
const model=()=>JSON.parse(screen.getByTestId('model').textContent!)
afterEach(()=>{cleanup();vi.restoreAllMocks()})
test('simple table contains only cells; selection, typing, caret and escape are distinct',()=>{
 const outerKey=vi.fn(),r=render(<Fixture outerKey={outerKey}/>)
 expect(r.container.querySelectorAll('tbody td')).toHaveLength(6)
 expect(r.container.querySelectorAll('thead,th,.structured-toolbar,.line-handle')).toHaveLength(0)
 expect(screen.queryByRole('button')).toBeNull()
 fireEvent.click(cell(1,1))
 expect(cell(1,1).closest('td')?.dataset.selected).toBe('true')
 fireEvent.keyDown(cell(1,1),{key:'ArrowRight'})
 expect(document.activeElement).toBe(cell(1,2))
 fireEvent.keyDown(cell(1,2),{key:'x'})
 expect(model()[0]).toEqual(['old','x',''])
 expect(cell(1,2).dataset.editing).toBe('true')
 expect(fireEvent.keyDown(cell(1,2),{key:'ArrowLeft'})).toBe(true)
 expect(document.activeElement).toBe(cell(1,2))
 expect(outerKey).not.toHaveBeenCalled()
 fireEvent.keyDown(cell(1,2),{key:'Escape'})
 expect(cell(1,2).dataset.editing).toBeUndefined()
 fireEvent.keyDown(cell(1,2),{key:'ArrowLeft'})
 expect(document.activeElement).toBe(cell(1,1))
 fireEvent.doubleClick(cell(1,1))
 expect(cell(1,1).value).toBe('old')
 expect(cell(1,1).dataset.editing).toBe('true')
 fireEvent.change(cell(1,1),{target:{value:'old+'}})
 expect(model()[0][0]).toBe('old+')
})
test('Enter inserts below and retains column; Shift+Enter inserts newline; composition not intercepted',async()=>{
 const outerKey=vi.fn()
 render(<Fixture outerKey={outerKey}/>)
 fireEvent.click(cell(1,2))
 fireEvent.keyDown(cell(1,2),{key:'Enter'})
 await waitFor(()=>expect(document.activeElement).toBe(cell(2,2)))
 expect(model()).toEqual([['old','middle',''],['','',''],['last','','']])
 fireEvent.keyDown(cell(2,2),{key:'Enter',shiftKey:true})
 expect(model()[1][1]).toBe('\n')
 expect(cell(2,2).dataset.editing).toBe('true')
 fireEvent.compositionStart(cell(2,2))
 expect(fireEvent.keyDown(cell(2,2),{key:'Enter',isComposing:true})).toBe(true)
 fireEvent.change(cell(2,2),{target:{value:'\n文'}})
 fireEvent.compositionEnd(cell(2,2))
 expect(model()[1][1]).toBe('\n文')
 expect(model()).toHaveLength(3)
 expect(outerKey).not.toHaveBeenCalled()
})
test('rectangular paste grows the table and refuses overwrite or invalid bounds without partial write',()=>{
 render(<Fixture/>)
 const confirm=vi.spyOn(window,'confirm').mockReturnValue(false)
 const paste=(text:string)=>fireEvent.paste(cell(2,3),{clipboardData:{types:['text/plain'],getData:()=>text}})
 fireEvent.click(cell(2,3));paste('a\tb\r\nc\td')
 expect(model()).toEqual([['old','middle','',''],['last','','a','b'],['','','c','d']])
 paste('X\tY\nZ\tW')
 expect(confirm).toHaveBeenCalledTimes(1)
 expect(model()[1][2]).toBe('a')
 confirm.mockReturnValue(true);paste('X\tY\nZ\tW')
 expect(model()[2][3]).toBe('W')
 const before=model();paste(Array(101).fill('x').join('\t'))
 expect(model()).toEqual(before);expect(screen.getByRole('alert')).toBeTruthy()
})
test('readonly simple table has cells but no editor or mutation surface',()=>{
 const r=render(<Fixture editable={false}/>)
 expect(r.container.querySelectorAll('tbody td')).toHaveLength(6)
 expect(r.container.querySelectorAll('textarea,input,button')).toHaveLength(0)
 expect(screen.getByText('old')).toBeTruthy()
})
