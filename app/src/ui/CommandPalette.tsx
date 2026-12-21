import {useEffect,useRef,useState} from 'react'
import {Icon} from './Icon'
export type PaletteItem={id:string;label:string;detail?:string;icon:string;action:()=>void}
export function CommandPalette({items,onClose,placeholder='Search commands and workspaces…',searchItems}:{items:PaletteItem[];onClose:()=>void;placeholder?:string;searchItems?:(q:string)=>PaletteItem[]}){
 const [query,setQuery]=useState(''),[index,setIndex]=useState(0)
 const input=useRef<HTMLInputElement>(null),list=useRef<HTMLDivElement>(null)
 useEffect(()=>{input.current?.focus()},[])
 const filtered=[...items.filter(item=>query.toLowerCase().trim().split(/\s+/).every(term=>(item.label+' '+(item.detail??'')).toLowerCase().includes(term))),...(query.trim()&&searchItems?searchItems(query):[])]
 const current=Math.min(index,Math.max(0,filtered.length-1))
 useEffect(()=>{list.current?.querySelector('[data-current=true]')?.scrollIntoView({block:'nearest'})},[current])
 return <div className="overlay palette-overlay" onMouseDown={e=>{if(e.target===e.currentTarget)onClose()}}>
  <section role="dialog" aria-modal="true" aria-label="Command palette" className="command-palette" onKeyDown={e=>{
   if(e.key==='ArrowDown'){e.preventDefault();setIndex(Math.min(current+1,filtered.length-1))}
   else if(e.key==='ArrowUp'){e.preventDefault();setIndex(Math.max(0,current-1))}
   else if(e.key==='Enter'&&filtered[current]){e.preventDefault();filtered[current].action()}
  }}>
   <div className="palette-input"><Icon name="search"/><input ref={input} value={query} onChange={e=>{setQuery(e.target.value);setIndex(0)}} placeholder={placeholder} aria-label={placeholder}/><kbd>esc</kbd></div>
   <div className="palette-results" ref={list}>{!filtered.length?<p className="no-results">No results</p>:filtered.map((item,i)=><button key={item.id} data-current={i===current} onMouseEnter={()=>setIndex(i)} onClick={item.action}><Icon name={item.icon}/><span>{item.label}</span>{item.detail&&<small>{item.detail}</small>}</button>)}</div>
   <footer><span><kbd>↑</kbd> <kbd>↓</kbd> Navigate</span><span><kbd>↵</kbd> Select</span><span><kbd>esc</kbd> Close</span></footer>
  </section>
 </div>
}
