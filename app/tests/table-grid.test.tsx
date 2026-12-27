// @vitest-environment jsdom
import React,{useState} from 'react'
import {render,fireEvent,cleanup,screen,waitFor} from '@testing-library/react'
import {afterEach,test,expect,vi} from 'vitest'
import {StructuredElement} from '../src/ui/StructuredElement'
import {structuredDocument} from '../src/core/structured'

function Editor(){
 const [content,setContent]=useState(structuredDocument({kind:'table',header:false,rows:[['',''],['','']],widths:[128,128],auto:[true,true]}))
 return <StructuredElement content={content} onEdit={setContent}/>
}
afterEach(()=>{cleanup();vi.restoreAllMocks()})
const field=(r:number,c:number)=>screen.getByLabelText('Row '+r+' column '+c) as HTMLTextAreaElement
test('focus, independent headers, rectangle and split',()=>{
 render(<Editor/>)
 expect(document.activeElement).toBe(field(1,1))
 expect(document.querySelectorAll('tbody th')).toHaveLength(0)
 for(const name of ['Header column','Header row'])fireEvent.click(screen.getByText(name))
 expect(document.querySelectorAll('tbody th')).toHaveLength(3)
 fireEvent.change(field(2,2),{target:{value:'last'}})
 fireEvent.pointerDown(field(2,2),{shiftKey:true})
 fireEvent.click(screen.getByText('Merge cells'))
 expect(field(1,1).value).toBe('last')
 expect(field(1,1).closest('th')?.rowSpan).toBe(2)
 fireEvent.click(screen.getByText('Split cell'))
 expect(field(2,2).value).toBe('last')
})
test('paste cancels populated overwrite and extends empty range',()=>{
 render(<Editor/>)
 const confirm=vi.spyOn(window,'confirm').mockReturnValue(false)
 const paste=()=>fireEvent.paste(field(2,2),{clipboardData:{getData:()=> 'one\ttwo\r\nthree\tfour'}})
 paste()
 expect(confirm).not.toHaveBeenCalled()
 expect(field(3,3).value).toBe('four')
 fireEvent.change(field(3,3),{target:{value:'keep'}})
 paste()
 expect(confirm).toHaveBeenCalledOnce()
 expect(field(3,3).value).toBe('keep')
})
test('last Tab appends, reverse Tab returns, Escape and arrows navigate',async()=>{
 render(<Editor/>)
 fireEvent.keyDown(field(2,2),{key:'Tab'})
 await waitFor(()=>expect(document.activeElement).toBe(field(3,1)))
 fireEvent.keyDown(field(3,1),{key:'Tab',shiftKey:true})
 await waitFor(()=>expect(document.activeElement).toBe(field(2,2)))
 fireEvent.keyDown(field(2,2),{key:'Escape'})
 fireEvent.keyDown(field(2,2),{key:'ArrowUp'})
 expect(document.activeElement).toBe(field(1,2))
 expect(field(1,2).readOnly).toBe(true)
 fireEvent.keyDown(field(1,2),{key:'ArrowLeft'})
 expect(document.activeElement).toBe(field(1,1))
})
test('keyboard range selection merges vertically and Return skips covered rows',async()=>{
 render(<Editor/>)
 fireEvent.keyDown(field(1,1),{key:'Escape'})
 fireEvent.keyDown(field(1,1),{key:'ArrowDown',shiftKey:true})
 fireEvent.click(screen.getByText('Merge cells'))
 fireEvent.click(screen.getByText('Add row'))
 fireEvent.keyDown(field(1,1),{key:'Enter'})
 await waitFor(()=>expect(document.activeElement).toBe(field(3,1)))
})
test('column handle previews a swap and carries content',()=>{
 render(<Editor/>)
 fireEvent.change(field(1,1),{target:{value:'A'}})
 const first=screen.getByLabelText('Move column 1'),second=screen.getByLabelText('Move column 2')
 const dataTransfer={setData:vi.fn()}
 fireEvent.dragStart(first,{dataTransfer})
 fireEvent.dragOver(second,{dataTransfer})
 expect(second.dataset.preview).toBe('swap')
 expect(field(1,1).value).toBe('A')
 fireEvent.drop(second,{dataTransfer})
 expect(field(1,2).value).toBe('A')
})
test('CSV clipboard data respects quoting and active origin',()=>{
 render(<Editor/>)
 fireEvent.paste(field(2,1),{clipboardData:{types:['text/csv'],getData:(type:string)=>type==='text/csv'?'"a,b",c':''}})
 expect(field(2,1).value).toBe('a,b')
 expect(field(2,2).value).toBe('c')
})
