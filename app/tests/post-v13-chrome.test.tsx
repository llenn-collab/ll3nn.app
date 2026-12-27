// @vitest-environment jsdom
import React from 'react'
import {render,fireEvent,cleanup} from '@testing-library/react'
import {afterEach,expect,test,vi} from 'vitest'
import {SectionActions} from '../src/ui/SectionActions'
import {nativeTitlebarTrafficLights} from '../src/core/titlebarGeometry'
import {readFileSync} from 'node:fs'
import type {Section,WorkspaceView} from '../src/core/types'
Element.prototype.getAnimations=()=>[]
Element.prototype.scrollIntoView=()=>{}
vi.stubGlobal('ResizeObserver',class {observe(){} unobserve(){} disconnect(){}})
afterEach(cleanup)
const section:Section={id:'s',workspaceId:'w',title:'Research',x:10,y:20,width:260,height:160,parentId:null,color:'blue',collapsed:false,locked:false}
const child={...section,id:'child',parentId:'s',title:'Nested'}
const other={...section,id:'other',title:'Other'}
const view:WorkspaceView={id:'w',kind:'Canvas',name:'Example',createdAt:1,forkOf:null,placements:[],connections:[],sections:[section,child,other]}
test('section settings expose only title, swatched color, parent, Save and destructive Delete',()=>{
 const onCommand=vi.fn(),r=render(<SectionActions section={section} view={view} onClose={()=>{}} onCommand={onCommand}/>)
 expect(r.getByLabelText('Title')).toBeTruthy()
 expect(r.getByRole('combobox',{name:'Color'}).querySelector('[data-section-color="blue"]')).toBeTruthy()
 expect(r.getByRole('combobox',{name:'Parent section'})).toBeTruthy()
 for(const label of ['x','y','width','height'])expect(r.queryByLabelText(label,{exact:true})).toBeNull()
 expect(r.queryByRole('button',{name:/^(Un)?Lock section$/i})).toBeNull()
 fireEvent.change(r.getByLabelText('Title'),{target:{value:'Changed'}})
 fireEvent.click(r.getByRole('button',{name:'Save'}))
 expect(onCommand).toHaveBeenCalledWith({type:'updateSection',id:'s',patch:{title:'Changed',color:'blue',parentId:null}})
 const del=r.getByRole('button',{name:'Delete'})
 expect(del.className).toMatch(/destructive/)
 fireEvent.click(del)
 expect(r.getByRole('button',{name:'Unwrap'})).toBeTruthy()
 fireEvent.click(r.getByRole('button',{name:'Delete with contents'}))
 expect(onCommand).toHaveBeenLastCalledWith({type:'deleteSection',id:'s',deleteContents:true})
})
test('parent selector excludes the section and its descendants',()=>{
 const r=render(<SectionActions section={section} view={view} onClose={()=>{}} onCommand={()=>{}}/>)
 fireEvent.keyDown(r.getByRole('combobox',{name:'Parent section'}),{key:'ArrowDown'})
 expect(r.getByRole('option',{name:'Other'})).toBeTruthy()
 expect(r.queryByRole('option',{name:'Research'})).toBeNull()
 expect(r.queryByRole('option',{name:'Nested'})).toBeNull()
})
test('locked section actions do not permit Save or Delete, including direct deletion intent',()=>{
 const onCommand=vi.fn(),locked={...section,locked:true},v={...view,sections:[locked,child,other]}
 const r=render(<SectionActions section={locked} view={v} onClose={()=>{}} onCommand={onCommand}/>)
 expect((r.getByRole('button',{name:'Save'}) as HTMLButtonElement).disabled).toBe(true)
 expect((r.getByRole('button',{name:'Delete'}) as HTMLButtonElement).disabled).toBe(true)
 r.rerender(<SectionActions key="delete" section={locked} view={v} deleteIntent onClose={()=>{}} onCommand={onCommand}/>)
 expect((r.getByRole('button',{name:'Delete with contents'}) as HTMLButtonElement).disabled).toBe(true)
 expect((r.getByRole('button',{name:'Unwrap'}) as HTMLButtonElement).disabled).toBe(true)
 expect(onCommand).not.toHaveBeenCalled()
})
test('compact chrome uses the 40px header and does not override project monogram color',()=>{
 expect(nativeTitlebarTrafficLights(100)).toEqual({x:16,y:13})
 expect(nativeTitlebarTrafficLights(125)).toEqual({x:16,y:18})
 const css=readFileSync('src/ui/theme.css','utf8'),upstream=readFileSync('src/ui/t3/upstream.css','utf8')
 expect(upstream).toMatch(/--workspace-topbar-height:\s*40px/)
 expect(css).not.toMatch(/\.breadcrumb svg\s*\{[^}]*color:/)
 expect(css).toMatch(/\.breadcrumb svg:not\(\[data-slot=project-monogram\] svg\)/)
})
