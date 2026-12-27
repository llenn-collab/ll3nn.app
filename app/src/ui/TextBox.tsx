import {SpecialAppearance,usePlacementTypography} from './SpecialAppearance'
import type {EffectiveTypography} from '../core/typography'
import type {CellPosition} from './SimpleTableGrid'
import type {GroupControlState} from '../core/canvasControls'
import {useEditor,EditorContent,type Editor} from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import {useEffect,useRef,useState,type PointerEvent} from 'react'
import {documentText,type Document,type Placement,type Reference,type Workspace} from '../core/types'
import {WorkspaceReference} from './referenceNode'
import {MaterialView} from './MaterialView'
import {readStructured} from '../core/structured'
import {StructuredElement} from './StructuredElement'
import {Icon} from './Icon'
import {ContextMenu,ContextMenuTrigger,ContextMenuPopup,ContextMenuItem,ContextMenuSeparator,ContextMenuSub,ContextMenuSubTrigger,ContextMenuSubPopup} from './t3/ContextMenu'
import {CopyIcon,LockIcon,LockOpenIcon,Trash2Icon,SlidersHorizontalIcon} from 'lucide-react'
import {ActionDialog} from './t3/ActionDialog'
import {Button} from './t3/button'
import type {Command} from '../core/commands'
type EditorProps={typography?:EffectiveTypography;placement:Placement;workspaces:Workspace[];onEdit:(id:string,content:Document,measuredWidth?:number)=>void;onMention:(insert:(w:Workspace|null)=>void)=>void;onPreview:(r:Reference)=>void;editorRef:(e:Editor|null)=>void}
function ActiveEditor({placement:p,workspaces,onEdit,onMention,onPreview,editorRef,typography}:EditorProps){
 const latest=useRef({workspaces,onEdit,onMention,onPreview,editorRef,typography});latest.current={workspaces,onEdit,onMention,onPreview,editorRef,typography}
 const editor=useEditor({
  extensions:[StarterKit.configure({undoRedo:false,heading:false,blockquote:false,codeBlock:false,horizontalRule:false,link:{openOnClick:false}}),WorkspaceReference.configure({workspaces:()=>latest.current.workspaces,preview:r=>latest.current.onPreview(r)})],
  content:p.content,autofocus:false,
  onCreate:({editor})=>{
   let end=1
   editor.state.doc.descendants((node,pos)=>{
    if(node.isTextblock&&node.content.size)end=pos+1+node.content.size
   })
   editor.commands.focus(end,{scrollIntoView:false})
  },
  editorProps:{attributes:{class:'text-editor','aria-label':'Edit text box'},handleKeyDown:(_view,event)=>{
    if((event.metaKey||event.ctrlKey)&&!event.altKey){
     const key=event.key.toLowerCase(),mark=key==='b'?'bold':key==='i'?'italic':key==='u'?'underline':key==='e'?'code':key==='s'&&event.shiftKey?'strike':null
     if(mark){event.preventDefault();if(latest.current.typography?.allowInlineFormatting)editor?.commands.toggleMark(mark);return true}
    }
    if(event.key==='@'&&!event.metaKey&&!event.ctrlKey&&!event.altKey&&!event.isComposing){
      event.preventDefault()
      latest.current.onMention(w=>{if(!editor||editor.isDestroyed)return;editor.chain().focus().insertContent(w?{type:'workspaceReference',attrs:{targetId:w.id,targetKind:w.kind,fallback:w.name}}:'@').run()})
      return true
    }return false
  }},
  onUpdate:({editor:e})=>{
   const doc=e.getJSON() as Document,context=document.createElement('canvas').getContext('2d')
   const computed=getComputedStyle(e.view.dom);let width:number|undefined
   if(context){context.font=computed.fontStyle+' '+computed.fontWeight+' '+computed.fontSize+' '+computed.fontFamily;let max=0;for(const line of documentText(doc).split('\n'))max=Math.max(max,context.measureText(line).width);width=Math.ceil(max+36)}
   latest.current.onEdit(p.id,doc,width)
  }
 })
 useEffect(()=>{latest.current.editorRef(editor);return ()=>latest.current.editorRef(null)},[editor])
 useEffect(()=>{
  if(editor&&JSON.stringify(editor.getJSON())!==JSON.stringify(p.content))editor.commands.setContent(p.content,{emitUpdate:false})
 },[p.revisionId,editor])
 return <EditorContent editor={editor}/>
}
type Props=EditorProps & {externalLinks?:'preview'|'browser';formattingEditor?:Editor|null;hideResize?:boolean;onHover?:(id:string|null)=>void;layoutKey?:string;connectionTarget:boolean;draggableBody:boolean;active:boolean;selected:boolean;onSelect:(multi:boolean,direct:boolean)=>void;onActivate:()=>void;onDrag:(e:PointerEvent,kind:'move'|'resize'|'connect')=>void;onRefresh?:()=>void;onContext:()=>void;onContextSelect?:()=>void;onContextCommand?:(c:Command)=>void;contextIds?:string[];contextGroup?:GroupControlState;contextLocked?:boolean;contextProtected?:boolean;contextNeighbors?:{id:string;label:string;focus:()=>void}[];onArm:()=>void;containerMember?:boolean}
export function TextBox(props:Props){
 const {placement:p,active,selected,onSelect,onActivate,onDrag}=props
 const typography=usePlacementTypography(p,props.typography)
 const structured=readStructured(p.content),simple=structured?.kind==='table'&&structured.format==='simple'
 const [initialCell,setInitialCell]=useState<CellPosition>({r:0,c:0})
 const [widthDraft,setWidthDraft]=useState<string|null>(null)
 const validWidth=widthDraft!==null&&widthDraft.trim()!==''&&Number.isFinite(Number(widthDraft))&&Number(widthDraft)>=80&&Number(widthDraft)<=100000
 const article=<article onContextMenu={e=>e.stopPropagation()} onPointerEnter={()=>props.onHover?.(p.id)} onPointerLeave={()=>props.onHover?.(null)} data-box-id={p.id} data-layout-key={props.layoutKey} className={'text-box'+(props.connectionTarget?' connection-target':'')+(p.widthMode==='auto'?' auto-width':'')+(selected?' selected':'')+(active?' editing':'')+(p.locked?' locked':'')} style={{left:p.x,top:p.y,width:p.width,fontSize:p.textSize?p.textSize*(p.contentScale??1):p.contentScale&&p.contentScale!==1?p.contentScale+'em':undefined}} onPointerDown={e=>{e.stopPropagation();if(active||e.button===2)return
    const cell=(e.target as HTMLElement).closest<HTMLElement>('[data-simple-cell]')?.dataset.simpleCell
    if(simple&&cell&&!props.contextProtected&&!p.locked&&props.draggableBody&&!e.shiftKey&&!e.metaKey&&!e.ctrlKey&&e.button===0){e.preventDefault();const [r,c]=cell.split('-').map(Number);setInitialCell({r,c});onActivate();return}
    if(props.draggableBody&&!p.locked&&!e.shiftKey&&e.button===0&&!(e.target as HTMLElement).closest('a,button,input,textarea,select,[role=button]'))props.onDrag(e,'move')
    else onSelect(e.shiftKey,e.metaKey||e.ctrlKey)}} onDoubleClick={e=>{e.stopPropagation();if(!p.locked)onActivate()}} aria-label={readStructured(p.content)?.kind??'Text box'}>
  {!props.containerMember&&<button className="connect-handle" title="Connect to another element" aria-label="Connect element" onClick={e=>{if(e.detail===0)props.onArm()}} onPointerDown={e=>{e.stopPropagation();onDrag(e,'connect')}} tabIndex={selected?0:-1}><Icon name="link" size={13}/></button>}
  {p.converted&&<span className="converted-marker" title="Converted element"/>}
  {simple?<StructuredElement content={p.content} initialCell={initialCell} onEdit={active&&!p.locked&&!props.contextProtected?doc=>props.onEdit(p.id,doc):undefined}/>:active&&p.kind==='text'&&!p.locked?(structured?<SpecialAppearance placement={p} typography={typography}><StructuredElement content={p.content} onEdit={doc=>props.onEdit(p.id,doc)}/></SpecialAppearance>:<SpecialAppearance placement={p} typography={typography}><ActiveEditor {...props} typography={typography}/></SpecialAppearance>):<MaterialView typography={typography} externalLinks={props.externalLinks} placement={p} workspaces={props.workspaces} onPreview={props.onPreview} onRefresh={props.onRefresh}/>}
  {p.revisionId!==p.sharedRevisionId&&<span className="draft-indicator" title="Local draft; not sent">Draft</span>}
  {!p.locked&&!props.hideResize&&<button aria-label="Resize box" title="Resize box width" className="resize-handle" tabIndex={selected?0:-1} onPointerDown={e=>{e.stopPropagation();onDrag(e,'resize')}}/>}
 </article>
 if(!props.onContextCommand)return article
 const ids=props.contextIds??[p.id],locked=props.contextLocked??!!p.locked
 return <><ContextMenu onOpenChange={open=>{if(open)props.onContextSelect?.()}}><ContextMenuTrigger render={article}/><ContextMenuPopup aria-label="Element actions">
 {typography.allowInlineFormatting&&active&&props.formattingEditor&&<>{(['bold','italic','underline','strike'] as const).map(mark=><ContextMenuItem key={mark} onClick={()=>{const editor=props.formattingEditor;if(typography.allowInlineFormatting&&editor&&!editor.isDestroyed)editor.chain().focus().toggleMark(mark).run()}}>{mark==='strike'?'Strikethrough':mark[0].toUpperCase()+mark.slice(1)}</ContextMenuItem>)}<ContextMenuSeparator/></>}
 {ids.length===1&&p.kind==='text'&&!readStructured(p.content)&&<><ContextMenuItem disabled={props.contextProtected??locked} onClick={()=>setWidthDraft(String(p.width))}>Resize text box</ContextMenuItem><ContextMenuItem disabled={props.contextProtected??locked} onClick={()=>props.onContextCommand?.({type:'fitText',id:p.id})}>Fit to text</ContextMenuItem><ContextMenuSeparator/></>}
 <ContextMenuItem disabled={props.contextProtected??locked} onClick={()=>props.onContextCommand?.({type:'tidy',ids})}>Tidy selection</ContextMenuItem>
 <ContextMenuItem disabled={props.contextGroup?.disabled??true} onClick={()=>props.onContextCommand?.(props.contextGroup?.kind==='ungroup'?{type:'ungroup',ids}:{type:'group',ids,exact:true})}>{props.contextGroup?.label??'Group'}</ContextMenuItem>
 <ContextMenuItem onClick={()=>props.onContextCommand?.({type:'duplicateTargets',exact:true,targets:ids.map(id=>({kind:'placement',id}))})}><CopyIcon/>Duplicate</ContextMenuItem>
 <ContextMenuItem onClick={()=>props.onContextCommand?.({type:'flags',ids,patch:{locked:!locked}})}>{locked?<LockOpenIcon/>:<LockIcon/>}{locked?'Unlock':'Lock'}</ContextMenuItem>
 {!!props.contextNeighbors?.length&&<ContextMenuSub><ContextMenuSubTrigger>Connections</ContextMenuSubTrigger><ContextMenuSubPopup>{props.contextNeighbors.map(n=><ContextMenuItem key={n.id} onClick={n.focus}>{n.label}</ContextMenuItem>)}</ContextMenuSubPopup></ContextMenuSub>}
 <ContextMenuItem onClick={props.onContext}><SlidersHorizontalIcon/>Material actions…</ContextMenuItem>
 <ContextMenuSeparator/><ContextMenuItem destructive disabled={props.contextProtected??locked} onClick={()=>props.onContextCommand?.({type:'trash',ids})}><Trash2Icon/>Move to recycle bin</ContextMenuItem>
 </ContextMenuPopup></ContextMenu>
 {widthDraft!==null&&<ActionDialog label="Resize text box" title="Resize text box" closeLabel="Cancel" onClose={()=>setWidthDraft(null)}><form onSubmit={e=>{e.preventDefault();if(validWidth){props.onContextCommand?.({type:'setTextStyle',id:p.id,patch:{widthMode:'manual',width:Number(widthDraft)}});setWidthDraft(null)}}}><label>Width (world units)<input autoFocus aria-label="Width (world units)" type="number" min={80} max={100000} step="any" value={widthDraft} onChange={e=>setWidthDraft(e.target.value)}/></label><Button type="submit" disabled={!validWidth}>Apply width</Button><Button type="button" variant="outline" onClick={()=>setWidthDraft(null)}>Cancel</Button></form></ActionDialog>}
 </>
}
