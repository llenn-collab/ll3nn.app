import {useState} from 'react'
import {catalogue,catalogueMatches} from './catalogue'
import {sourceMenu,SourceMenuSpecimen} from './ThreadActionMenu'
import {CatalogueSpecimen} from './CatalogueSpecimen'
// Metadata only, no commands, links, callbacks, product data or upstream runtime.
export function CatalogueInspector(){
 const [family,setFamily]=useState(''),[query,setQuery]=useState(''),[selected,setSelected]=useState('')
 const results=catalogueMatches(query,family),fixture=results.find(f=>f.id===selected)??results[0]
 return <section aria-label="Pinned T3 catalogue">
  <h3>Source catalogue · prototype only</h3>
  <p>Revision {catalogue.revision}. Source semantics are unassigned to ll3nn; specimens do not perform actions. Source-directed recipes use synthetic adapters; matched native parity is tracked separately.</p>
  <label>Search catalogue<input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Status, menu, source path…"/></label>
  <label>Fixture family<select value={family} onChange={e=>setFamily(e.target.value)}><option value="">All families</option>{[...new Set(catalogue.fixtures.map(f=>f.family))].map(f=><option key={f}>{f}</option>)}</select></label>
  <p role="status">{results.length} fixtures</p>
  {fixture&&<>
   <label>Specimen<select value={fixture.id} onChange={e=>setSelected(e.target.value)}>{results.map(f=><option value={f.id} key={f.id}>{f.id}</option>)}</select></label>
   <h4>{fixture.trigger}</h4><CatalogueSpecimen key={fixture.id} fixture={fixture}/><p>{fixture.verification==='pinned-resolver'?'Executed upstream pure resolver':'Source-directed visual/interaction recipe'} · {fixture.mode} · mapping: {fixture.mapping}</p>
   <details><summary>Source and hashes</summary>{fixture.sources.map(s=><p key={s.path+':'+s.first+':'+s.last}>{s.path}:{s.first}–{s.last}<br/>{catalogue.sources.find(file=>file.path===s.path)?.sha256}</p>)}</details>
   <details open><summary>Synthetic input</summary><pre style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere',userSelect:'text'}}>{JSON.stringify(fixture.input,null,2)}</pre></details>
   {fixture.family==='menu'&&sourceMenu(fixture).length>0&&<details><summary>Resolved menu tree</summary><SourceMenuSpecimen items={sourceMenu(fixture)}/></details>}
   <details><summary>Expected result or capture instruction</summary><pre style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere',userSelect:'text'}}>{JSON.stringify(fixture.expected,null,2)}</pre></details>
  </>}
 </section>
}
