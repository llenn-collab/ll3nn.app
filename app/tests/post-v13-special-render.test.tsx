// @vitest-environment jsdom
import {test,expect,vi,afterEach} from 'vitest'
import {render,fireEvent,cleanup,within,waitFor} from '@testing-library/react'
import {openLibrary} from '../src/core/library'
import {textDocument,documentText,type Document} from '../src/core/types'
import {defaultUISettings} from '../src/core/preferences'
import {initialStructured} from '../src/core/structured'
import {MaterialView} from '../src/ui/MaterialView'
import {Workspace} from '../src/ui/Workspace'
import {TextBox} from '../src/ui/TextBox'
import {resolveTypography} from '../src/core/typography'
Element.prototype.getAnimations=()=>[]
Element.prototype.scrollIntoView=()=>{}
Element.prototype.checkVisibility=()=>true
vi.stubGlobal('ResizeObserver',class{observe(){} unobserve(){} disconnect(){}})
afterEach(()=>{cleanup();vi.restoreAllMocks()})
test('special marker is rendered outside document text and inherited sizing preserves legacy marks',()=>{
 const l=openLibrary(':memory:')
 try{
 const w=l.createWorkspace('Canvas','Roles'),doc:Document={type:'doc',content:[{type:'paragraph',content:[{type:'text',text:'Quoted words',marks:[{type:'bold'}]}]}]},p=l.add(w.id,{x:0,y:0,width:200},doc)
 const [q]=l.setTextRole([p.id],{role:'quotation'})
 const profile=resolveTypography(defaultUISettings,null,w.id)
 const r=render(<MaterialView placement={q} workspaces={[w]} onPreview={()=>{}} typography={profile}/>)
 expect(r.container.querySelector('[data-role-marker]')?.getAttribute('aria-hidden')).toBe('true')
 expect(r.container.querySelector('[data-role-marker]')?.textContent).toBe('')
 expect(r.container.querySelector('[data-text-role=quotation]')?.textContent).toBe('Quoted words')
 expect(r.container.querySelector('strong')?.textContent).toBe('Quoted words')
 expect(documentText(l.placement(p.id).content)).toBe('Quoted words')
 }finally{l.close()}
})
test('selected prose offers role dropdown, Special gear and guarded conversion; mixed ineligible selection does not',async()=>{
 const l=openLibrary(':memory:'),w=l.createWorkspace('Canvas','Roles'),p=l.add(w.id,{x:0,y:0,width:300},{type:'doc',content:[{type:'paragraph',content:[{type:'text',text:'Words',marks:[{type:'bold'}]}]}]}),table=l.add(w.id,{x:400,y:0,width:300},initialStructured('table'))
 try{
 const noop=()=>{},onSection=vi.fn(),props={editTarget:null,onDiscard:noop,ui:defaultUISettings,workspaces:[w],camera:{x:0,y:0,scale:1},onCamera:noop,onAdd:()=>undefined,onEdit:noop,onTransform:noop,onSection,onSectionActions:noop,onConnect:noop,onPreview:noop,onMention:noop,onSelect:noop,onPull:noop,onPush:noop,onActions:noop,onCapture:noop,onDropMaterial:noop,onRefresh:noop,renderDetails:(tools:React.ReactNode)=>tools}
 const r=render(<Workspace {...props} selected={[p.id]} view={l.readWorkspace(w.id)}/>)
 fireEvent.click(r.getByRole('button',{name:'Text role'}))
 fireEvent.click(r.getByRole('menuitem',{name:'Heading'}))
 expect(onSection).toHaveBeenCalledWith({type:'setTextRole',ids:[p.id],assignment:{role:'heading'}})
 const [q]=l.setTextRole([p.id],{role:'quotation'})
 r.rerender(<Workspace {...props} selected={[q.id]} view={l.readWorkspace(w.id)}/>)
 expect(r.getByRole('button',{name:'Special settings'})).toBeTruthy()
 fireEvent.click(r.getByRole('button',{name:'Special settings'}))
 expect(within(r.getByRole('dialog',{name:'Special settings'})).getByRole('button',{name:'Code'})).toBeTruthy()
 const confirm=vi.spyOn(window,'confirm').mockReturnValue(false);onSection.mockClear()
 fireEvent.click(within(r.getByRole('dialog',{name:'Special settings'})).getByRole('button',{name:'Code'}))
 expect(confirm).toHaveBeenCalledOnce();expect(onSection).not.toHaveBeenCalled()
 confirm.mockReturnValue(true);fireEvent.click(within(r.getByRole('dialog',{name:'Special settings'})).getByRole('button',{name:'Code'}))
 expect(onSection).toHaveBeenCalledWith({type:'setTextRole',ids:[p.id],assignment:{role:'code'}})
 r.rerender(<Workspace {...props} selected={[table.id]} view={l.readWorkspace(w.id)}/>)
 expect(r.queryByRole('button',{name:'Text role'})).toBeNull()
 r.rerender(<Workspace {...props} selected={[p.id,table.id]} view={l.readWorkspace(w.id)}/>)
 expect(r.queryByRole('button',{name:'Text role'})).toBeNull()
 }finally{l.close()}
})
test('default blocks manual bold shortcut; enabled profile allows it without deleting existing marks',async()=>{
 const l=openLibrary(':memory:')
 try{
 const w=l.createWorkspace('Canvas','Roles'),p=l.add(w.id,{x:0,y:0,width:300},textDocument('Words'))
 const noop=()=>{},onEdit=vi.fn(),editorRef=vi.fn()
 const props={placement:p,workspaces:[w],onEdit,onMention:noop,onPreview:noop,editorRef,connectionTarget:false,draggableBody:true,active:true,selected:true,onSelect:noop,onActivate:noop,onDrag:noop,onContext:noop,onArm:noop,onContextCommand:noop}
 const profile=resolveTypography(defaultUISettings,null,w.id)
 const r=render(<TextBox {...props} typography={profile}/>)
 await waitFor(()=>expect(editorRef.mock.calls.some(([e])=>e)).toBe(true))
 const editor=editorRef.mock.calls.filter(([e])=>e).at(-1)![0]
 editor.commands.setTextSelection({from:1,to:6})
 fireEvent.keyDown(r.getByLabelText('Edit text box'),{key:'b',metaKey:true})
 expect(editor.isActive('bold')).toBe(false)
 r.rerender(<TextBox {...props} typography={profile} formattingEditor={editor}/>)
 fireEvent.contextMenu(r.getByLabelText('Text box'))
 expect(r.queryByRole('menuitem',{name:'Bold'})).toBeNull()
 fireEvent.keyDown(r.getByRole('menu',{name:'Element actions'}),{key:'Escape'})
 r.rerender(<TextBox {...props} typography={{...profile,allowInlineFormatting:true}} formattingEditor={editor}/>)
 fireEvent.contextMenu(r.getByLabelText('Text box'))
 expect(r.getByRole('menuitem',{name:'Bold'})).toBeTruthy()
 fireEvent.keyDown(r.getByRole('menu',{name:'Element actions'}),{key:'Escape'})
 fireEvent.keyDown(r.getByLabelText('Edit text box'),{key:'b',metaKey:true})
 expect(editor.isActive('bold')).toBe(true)
 r.rerender(<TextBox {...props} typography={profile}/>)
 expect(editor.isActive('bold')).toBe(true)
 }finally{cleanup();l.close()}
})
