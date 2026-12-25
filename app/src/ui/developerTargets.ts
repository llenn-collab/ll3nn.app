import {crop,type Box,type Part} from '../developer'

const selectors=[
 ['.drag-handle','Move handle'],['.connect-handle','Connection handle'],['.resize-handle','Resize handle'],
 ['.section-resize','Section resize'],['.section-title-handle','Section title'],
 ['.sidebar-resizer,.details-resizer,[role=separator],hr','Divider'],
 ['td,th,[role=cell]','Cell'],['.snap-guide','Snapping guide'],
 ['.edge-label','Connection label'],['[data-measurement]','Measurement'],
 ['button,input,textarea,select,a,[role=button],[role^=menuitem],[role=option],[role=tab],[role=combobox],[contenteditable=true]','Control'],
 ['[data-box-id],.canvas-section,header,footer,nav,section,form,li,tr,[role=group],.structured-toolbar,.format-toolbar','Container'],
 ['aside,main,dialog,[role=dialog],[role=menu],[role=listbox],.canvas-viewport,.ll3nn-t3-sidebar,.titlebar,.popover','Panel']
]
const interactive=selectors.find(([,kind])=>kind==='Control')![0]
export function snapshot(){
 const parts:Part[]=[]
 let source:string|undefined,layer=0,group:number|undefined
 const add=(kind:string,name:string,b:Box)=>{
  const box=crop(b,innerWidth,innerHeight)
  if(box.width>0&&box.height>0)parts.push({kind,name,box,source,layer,group})
 }
 const nodes=document.querySelectorAll(selectors.map(([s])=>s).join(',')+',.connections path:not(defs path)')
 for(const el of Array.from(nodes).reverse()){
  group=undefined
  layer=el.closest('[role=menu],[role=listbox]')?2:el.closest('[role=dialog],dialog')?1:0
  source=el.matches('.drag-handle,.connect-handle,.resize-handle,[data-box-id]')?'app/src/ui/TextBox.tsx':
   el.matches('.canvas-section,.section-resize,.section-title-handle,.snap-guide,.connections path,.edge-label,.canvas-viewport')?'app/src/ui/Workspace.tsx':
   el.matches('.sidebar-resizer')?'app/src/ui/Sidebar.tsx':el.matches('.details-resizer')?'app/src/ui/DetailsPanel.tsx':undefined
  const b=el.getBoundingClientRect()
  if(!el.checkVisibility({visibilityProperty:true,opacityProperty:true})||b.right<0||b.bottom<0||b.x>innerWidth||b.y>innerHeight)continue
  if(el.localName==="path"&&el instanceof SVGPathElement){
   const matrix=el.getScreenCTM()
   if(matrix)for(const length of [0,el.getTotalLength()]){
    const p=el.getPointAtLength(length).matrixTransform(matrix)
    add('Endpoint',length?'Connection end':'Connection start',{x:p.x-7,y:p.y-7,width:14,height:14})
   }
   continue
  }
  const kind=selectors.find(([s])=>el.matches(s))![1]
  const identity=el.getAttribute('data-slot')||el.getAttribute('role')||Array.from(el.classList).find(c=>/^(canvas-|ll3nn-|section-|sidebar-|details-|snap-|resize-|drag-|connect-)/.test(c))||el.localName
  const label=kind==='Control'&&(el.getAttribute('aria-label')||el.getAttribute('title')||el.querySelector('svg')?.getAttribute('data-icon'))
  const name=label?identity+' · '+label.slice(0,80):identity
  if(el.matches(interactive)){
   group=parts.length+1
   add(kind,name,b)
   const icon=el.querySelector('svg,img')
   if(icon)add('Icon',name+' icon',icon.getBoundingClientRect())
   const walker=document.createTreeWalker(el,NodeFilter.SHOW_TEXT)
   for(let text=walker.nextNode();text;text=walker.nextNode()){
    if(!text.textContent?.trim()||text.parentElement?.closest('svg'))continue
    const range=document.createRange()
    range.selectNodeContents(text)
    add('Label',name+' label',range.getBoundingClientRect())
   }
   group=undefined
   source=undefined
   const parent=el.parentElement
   if(parent&&!parent.matches('body,#root,.app-shell')&&parent.children.length>1&&!parent.matches(interactive)){
    const r=parent.getBoundingClientRect()
    if(r.width>b.width||r.height>b.height)add('Container',parent.getAttribute('data-slot')||parent.localName,r)
   }
   continue
  }
  if(el.matches('.canvas-section')){
   for(const [side,x,y,width,height] of [
    ['top',b.x,b.y,b.width,3],['bottom',b.x,b.bottom-3,b.width,3],
    ['left',b.x,b.y,3,b.height],['right',b.right-3,b.y,3,b.height]
   ] as const)add('Section border',side,{x,y,width,height})
  }
  add(kind,name,b)
 }
 return parts
}
