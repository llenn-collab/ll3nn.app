import {useMemo} from 'react'
export type DiffPart={kind:'same'|'removed'|'added';text:string}
export function wordDiff(before:string,after:string):DiffPart[]{
 const a=before.match(/\s+|[^\s]+/g)??[],b=after.match(/\s+|[^\s]+/g)??[]
 // Bound quadratic work for very large documents. Long inputs use a common prefix/suffix.
 if(a.length*b.length>500000){
  let start=0,end=0;while(start<a.length&&start<b.length&&a[start]===b[start])start++
  while(end<a.length-start&&end<b.length-start&&a[a.length-1-end]===b[b.length-1-end])end++
  return [{kind:'same',text:a.slice(0,start).join('')},{kind:'removed',text:a.slice(start,a.length-end).join('')},{kind:'added',text:b.slice(start,b.length-end).join('')},{kind:'same',text:a.slice(a.length-end).join('')}].filter(p=>p.text) as DiffPart[]
 }
 const table=Array.from({length:a.length+1},()=>new Uint32Array(b.length+1))
 for(let i=a.length-1;i>=0;i--)for(let j=b.length-1;j>=0;j--)table[i][j]=a[i]===b[j]?1+table[i+1][j+1]:Math.max(table[i+1][j],table[i][j+1])
 const out:DiffPart[]=[];let i=0,j=0
 const add=(kind:DiffPart['kind'],text:string)=>{const last=out.at(-1);if(last?.kind===kind)last.text+=text;else out.push({kind,text})}
 while(i<a.length||j<b.length){
  if(i<a.length&&j<b.length&&a[i]===b[j]){add('same',a[i]);i++;j++}
  else if(j>=b.length||i<a.length&&table[i+1][j]>=table[i][j+1])add('removed',a[i++])
  else add('added',b[j++])
 }
 return out
}
export function WordDiff({before,after}:{before:string;after:string}){
 const parts=useMemo(()=>wordDiff(before,after),[before,after])
 return <div className="word-diff" aria-label="Wording changes"><small>Wording difference · <span className="diff-removed">Removed</span> <span className="diff-added">Added</span></small><div>{parts.map((p,i)=>p.kind==='removed'?<del key={i} className="diff-removed">{p.text}</del>:p.kind==='added'?<ins key={i} className="diff-added">{p.text}</ins>:<span key={i}>{p.text}</span>)}</div></div>
}
