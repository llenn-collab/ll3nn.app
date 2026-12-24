import {useState} from 'react'
export function useSearchQueryHistoryStore(){const [queries,setQueries]=useState<string[]>([]);return {queries,clear:()=>setQueries([])}}
