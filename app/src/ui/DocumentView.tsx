import {Fragment,type ReactNode} from 'react'
import type {Document,JsonNode,Reference,Workspace} from '../core/types'
import {readStructured} from '../core/structured'
import {StructuredElement} from './StructuredElement'
import {ContextChip} from './ContextChip'
export function DocumentView({content,workspaces,onPreview}:{content:Document;workspaces:Workspace[];onPreview:(r:Reference)=>void}){
 if(readStructured(content))return <StructuredElement content={content}/>
 const render=(n:JsonNode,i:number):ReactNode=>{
   if(n.type==='workspaceReference')return <ContextChip key={i} reference={n.attrs as Reference} workspaces={workspaces} onPreview={onPreview}/>
   if(n.type==='hardBreak')return <br key={i}/>
   if(n.type==='text'){
     let value:ReactNode=n.text
     for(const m of n.marks??[]){
       if(m.type==='bold')value=<strong>{value}</strong>
       else if(m.type==='italic')value=<em>{value}</em>
       else if(m.type==='underline')value=<u>{value}</u>
       else if(m.type==='strike')value=<s>{value}</s>
       else if(m.type==='code')value=<code>{value}</code>
       else if(m.type==='link')value=<span className="text-link" title={String(m.attrs?.href??'')}>{value}</span>
     }
     return <Fragment key={i}>{value}</Fragment>
   }
   const children=n.content?.map(render)
   if(n.type==='paragraph')return <p key={i}>{children?.length?children:<br/>}</p>
   if(n.type==='bulletList')return <ul key={i}>{children}</ul>
   if(n.type==='orderedList')return <ol key={i}>{children}</ol>
   if(n.type==='listItem')return <li key={i}>{children}</li>
   return <Fragment key={i}>{children}</Fragment>
 }
 return <div className="document-view">{render(content,0)}</div>
}
