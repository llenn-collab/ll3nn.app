import {documentText,resolveReferences,type Document,type Placement,type Workspace} from './types'
export type SearchResult={id:string;kind:'shared'|'draft';content:Document;locations:Placement[]}
export function searchMaterial(query:string,workspaces:Workspace[],placements:Placement[],revision:(id:string)=>Document):SearchResult[]{
 const term=query.trim().toLocaleLowerCase();if(!term)return []
 const groups=new Map<string,SearchResult>()
 for(const p of placements){
  const add=(kind:SearchResult['kind'],id:string,content:Document)=>{
   const text=[documentText(content),...resolveReferences(content,workspaces).map(r=>r.label),p.url??''].join(' ').toLocaleLowerCase()
   if(!text.includes(term))return
   const key=kind==='draft'?'draft:'+p.id:'shared:'+p.itemId+':'+id
   const group=groups.get(key)
   if(group)group.locations.push(p);else groups.set(key,{id:key,kind,content,locations:[p]})
  }
  add('shared',p.sharedRevisionId,p.sharedRevisionId===p.revisionId?p.content:revision(p.sharedRevisionId))
  if(p.revisionId!==p.sharedRevisionId)add('draft',p.revisionId,p.content)
 }
 return [...groups.values()]
}
