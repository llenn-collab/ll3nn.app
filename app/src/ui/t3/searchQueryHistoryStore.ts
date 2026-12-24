import {useState} from 'react'
// Search history is deliberately session-local, not persisted into the user's library.
export type SearchHistory={queries:string[];remember:(query:string)=>void;clear:()=>void}
export function useSearchQueryHistoryStore():SearchHistory{
 const [queries,setQueries]=useState<string[]>([])
 return {queries,remember:query=>{const q=query.trim();if(q)setQueries(old=>[q,...old.filter(v=>v!==q)].slice(0,8))},clear:()=>setQueries([])}
}
