import {useEffect,useMemo,useRef,useState} from 'react'
import {Icon} from './Icon'
import type {Workspace} from '../core/types'
export type PaletteItem={id:string;label:string;detail?:string;category?:string;workspaceIds?:string[];icon:string;action:()=>void}
export function CommandPalette({items,onClose,placeholder='Search commands and workspaces…',searchItems,workspaces}:{items:PaletteItem[];onClose:()=>void;placeholder?:string;searchItems?:(q:string)=>PaletteItem[];workspaces?:Workspace[]}){
 const [query,setQuery]=useState(''),[index,setIndex]=useState(0),[page,setPage]=useState(0),[category,setCategory]=useState('All'),[workspace,setWorkspace]=useState('')
 const input=useRef<HTMLInputElement>(null),list=useRef<HTMLDivElement>(null)
 useEffect(()=>{input.current?.focus()},[])
 const material=useMemo(()=>query.trim()&&searchItems?searchItems(query):[],[query])
 const all=[...items.filter(item=>query.toLowerCase().trim().split(/\s+/).every(term=>(item.label+' '+(item.detail??'')).toLowerCase().includes(term))),...material]
 const matches=all.filter(item=>(category==='All'||(item.category??'Commands')===category)&&(!workspace||item.workspaceIds?.includes(workspace))),pageCount=Math.max(1,Math.ceil(matches.length/40)),safePage=Math.min(page,pageCount-1),filtered=matches.slice(safePage*40,safePage*40+40)
 const highlight=(label:string)=>{const q=query.trim(),i=q?label.toLowerCase().indexOf(q.toLowerCase()):-1;return i<0?label:<>{label.slice(0,i)}<mark>{label.slice(i,i+q.length)}</mark>{label.slice(i+q.length)}</>}
 const current=Math.min(index,Math.max(0,filtered.length-1))
 useEffect(()=>{list.current?.querySelector('[data-current=true]')?.scrollIntoView({block:'nearest'})},[current])
 return <div className="overlay palette-overlay" onMouseDown={e=>{if(e.target===e.currentTarget)onClose()}}>
  <section role="dialog" aria-modal="true" aria-label="Command palette" className="command-palette" onKeyDown={e=>{
   if(e.key==='ArrowDown'){e.preventDefault();setIndex(Math.min(current+1,filtered.length-1))}
   else if(e.key==='ArrowUp'){e.preventDefault();setIndex(Math.max(0,current-1))}
   else if(e.key==='Enter'&&filtered[current]){e.preventDefault();filtered[current].action()}
  }}>
   <div className="palette-input"><Icon name="search"/><input ref={input} value={query} onChange={e=>{setQuery(e.target.value);setIndex(0);setPage(0)}} placeholder={placeholder} aria-label={placeholder}/><kbd>esc</kbd></div>
   {searchItems&&<div className="palette-filters"><select aria-label="Result category" value={category} onChange={e=>{setCategory(e.target.value);setPage(0);setIndex(0)}}>{['All','Commands','Workspaces','Shared material','Drafts'].map(x=><option key={x}>{x}</option>)}</select>{workspaces&&<select aria-label="Filter workspace" value={workspace} onChange={e=>{setWorkspace(e.target.value);setPage(0);setIndex(0)}}><option value="">All workspaces</option>{workspaces.map(w=><option value={w.id} key={w.id}>{w.name}</option>)}</select>}<small>{matches.length} results</small></div>}
   <div className="palette-results" ref={list}>{!filtered.length?<p className="no-results">No results</p>:filtered.map((item,i)=><button key={item.id} data-current={i===current} onMouseEnter={()=>setIndex(i)} onClick={item.action}><Icon name={item.icon}/><span>{highlight(item.label)}</span>{item.detail&&<small>{item.detail}</small>}</button>)}</div>
   {pageCount>1&&<div className="palette-paging"><button disabled={safePage===0} onClick={()=>{setPage(safePage-1);setIndex(0)}}>Previous</button><small>{safePage+1} / {pageCount}</small><button disabled={safePage+1===pageCount} onClick={()=>{setPage(safePage+1);setIndex(0)}}>Next</button></div>}
   <footer><span><kbd>↑</kbd> <kbd>↓</kbd> Navigate</span><span><kbd>↵</kbd> Select</span><span><kbd>esc</kbd> Close</span></footer>
  </section>
 </div>
}
