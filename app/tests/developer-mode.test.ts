// @vitest-environment jsdom
import {fireEvent,screen,waitFor} from '@testing-library/react'
import {expect,test,vi} from 'vitest'
import '../src/ui/Developer'

test('freeze consumes normal input until explicit exit and exports the reviewed selection',async()=>{
 const rect=new DOMRect(0,0,80,32)
 Element.prototype.checkVisibility=()=>true
 Element.prototype.getBoundingClientRect=()=>rect
 Range.prototype.getBoundingClientRect=()=>rect
 HTMLDialogElement.prototype.showModal=function(){this.open=true}
 HTMLDialogElement.prototype.close=function(){this.open=false}
 HTMLImageElement.prototype.decode=async()=>{}
 Object.defineProperty(HTMLCanvasElement.prototype,'getContext',{value:()=>({drawImage(){},strokeRect(){}})})
 HTMLCanvasElement.prototype.toDataURL=function(){return 'crop-'+this.width}
 const freeze=vi.fn(async()=>'data:image/png;base64,AAAA'),saveDrafts=vi.fn(async()=>{}),exportNotes=vi.fn(async()=>null)
 vi.stubGlobal('ll3nn',{freeze,saveDrafts,drafts:async()=>[],exportNotes})
 document.body.innerHTML='<aside><button><svg></svg>Write</button><div class="snap-guide"></div></aside>'
 const original=screen.getByText('Write'),normal=vi.fn()
 original.onclick=normal
 window.addEventListener('keydown',normal,true)
 document.documentElement.dataset.developerEnabled='true'
 const chord={code:'KeyD',metaKey:true,shiftKey:true}
 fireEvent.keyDown(original,chord)
 fireEvent.keyDown(original,{...chord,repeat:true})
 fireEvent.click(original)
 const frozen=await screen.findByAltText('Frozen interface')
 fireEvent.keyDown(original,{key:'Escape'})
 fireEvent.click(original)
 expect(normal).not.toHaveBeenCalled()
 expect(freeze).toHaveBeenCalledTimes(1)
 fireEvent.click(frozen,{clientX:1,clientY:1})
 const refine=screen.getByLabelText(/Refine target/) as HTMLSelectElement
 expect(refine.textContent).toMatch(/Snapping guide/)
 expect(refine.textContent).toMatch(/Control.*Icon.*Label/)
 fireEvent.click(screen.getByText('Add local draft'))
 await waitFor(()=>expect(saveDrafts).toHaveBeenCalledWith([expect.objectContaining({image:'crop-80',state:expect.stringContaining('Snapping')})]))
 fireEvent.change(screen.getByLabelText('Comment'),{target:{value:'secret'}})
 fireEvent.click(screen.getByText('Preview export…'))
 expect(exportNotes).not.toHaveBeenCalled()
 fireEvent.click(screen.getByText('Exclude comment'))
 fireEvent.click(screen.getByText('Exclude screenshot'))
 fireEvent.click(screen.getByText('Export Markdown + assets…'))
 await waitFor(()=>expect(exportNotes).toHaveBeenCalledWith([expect.objectContaining({image:'',comment:''})]))
 await screen.findByText('Export cancelled')
 fireEvent.click(screen.getByText('Exit'))
 await waitFor(()=>expect(document.querySelector('dialog')).toBeNull())
 fireEvent.click(original)
 expect(normal).toHaveBeenCalledTimes(1)
})

test('canvas snapshot exposes transient and structural parts with verified source mappings',async()=>{
 const {snapshot}=await import('../src/ui/developerTargets')
 const rect=new DOMRect(10,20,100,60)
 Element.prototype.checkVisibility=()=>true
 Element.prototype.getBoundingClientRect=()=>rect
 document.body.innerHTML=`<div class="canvas-viewport">
  <button class="drag-handle"></button><button class="resize-handle"></button>
  <button class="connect-handle"></button><div class="canvas-section"><span class="section-title-handle"></span></div>
  <table><tbody><tr><td></td></tr></tbody></table><div class="details-resizer"></div>
  <div class="snap-guide"></div><div data-measurement></div>
  <svg class="connections"><path/></svg>
 </div>`
 const path=document.querySelector('path')!
 vi.stubGlobal('SVGPathElement',path.constructor)
 Object.assign(path,{getScreenCTM:()=>({}),getTotalLength:()=>80,getPointAtLength:(x:number)=>({matrixTransform:()=>({x:x+10,y:50})})})
 const parts=snapshot()
 for(const kind of ['Move handle','Resize handle','Connection handle','Section title','Cell','Divider','Snapping guide','Measurement']){
  expect(parts.some(p=>p.kind===kind)).toBe(true)
 }
 expect(parts.filter(p=>p.kind==='Section border')).toHaveLength(4)
 expect(parts.filter(p=>p.kind==='Endpoint').map(p=>p.box.x)).toEqual([3,83])
 expect(parts.find(p=>p.kind==='Resize handle')?.source).toBe('app/src/ui/TextBox.tsx')
 expect(parts.find(p=>p.kind==='Measurement')?.source).toBeUndefined()
})
