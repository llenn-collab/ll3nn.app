import data from './catalogue.json'
export type SourceRange={path:string;first:number;last:number}
export type CatalogueFixture={
 id:string;family:string;mode:'prototype-only';mapping:'unassigned';trigger:string;sources:SourceRange[];
 input:unknown;expected:unknown;verification:'pinned-resolver'|'source-directed'
}
export type Catalogue={
 schemaVersion:number;revision:string;repository:string;license:{spdx:string;sha256:string;notice:string};clock:string;locale:string;
 sources:{path:string;sha256:string;lines:number}[];fixtures:CatalogueFixture[]
}
export const catalogue=data as Catalogue
export function fixtureById(id:string){return catalogue.fixtures.find(f=>f.id===id)}
export function catalogueMatches(query:string,family:string){
 const term=query.trim().toLowerCase()
 return catalogue.fixtures.filter(f=>(!family||f.family===family)&&(!term||term.split(/\s+/).every(word=>[f.id,f.trigger,JSON.stringify(f.input),JSON.stringify(f.expected),...f.sources.map(s=>s.path)].some(s=>s.toLowerCase().includes(word)))))
}
// Only metadata is compared here. Screenshots and accessibility trees remain in a disposable
// local evidence directory, never in the manifest, developer drafts or product storage.
export type CaptureConditions={
 fixtureId:string;revision:string;clock:string;locale:string;props:unknown;derivedFlags:unknown;
 permissionSet:unknown;menuBranch:string;layout:unknown;fontReady:boolean;
 contentRect:{width:number;height:number};backingScale:number;zoom:number;
 theme:'light'|'dark';panel:'sidebar'|'details'|'neither';motionTimeMs:number;
}
export type CaptureRecord={surface:'reference'|'prototype';conditions:CaptureConditions;imageSHA256:string;accessibilitySHA256:string}
const digest=/^[0-9a-f]{64}$/
function canonical(value:unknown):string{
 if(value===null||typeof value!=='object')return JSON.stringify(value)??'undefined'
 if(Array.isArray(value))return '['+value.map(canonical).join(',')+']'
 const record=value as Record<string,unknown>
 return '{'+Object.keys(record).sort().map(k=>JSON.stringify(k)+':'+canonical(record[k])).join(',')+'}'
}
export function capturePairProblems(reference:CaptureRecord,prototype:CaptureRecord):string[]{
 const problems:string[]=[]
 if(reference.surface!=='reference'||prototype.surface!=='prototype')problems.push('Expected a reference and a prototype')
 for(const record of [reference,prototype]){
  const c=record.conditions
  const label=record.surface
  if(!fixtureById(c.fixtureId))problems.push(label+': unknown fixture')
  if(c.revision!==catalogue.revision)problems.push(label+': wrong revision')
  if(!Number.isFinite(Date.parse(c.clock))||!c.locale||!('props' in c)||!('derivedFlags' in c)||!('permissionSet' in c)||!('layout' in c)||typeof c.menuBranch!=='string')problems.push(label+': missing fixed fixture context')
  if(!c.fontReady)problems.push(label+': fonts not ready')
  if(![c.contentRect?.width,c.contentRect?.height,c.backingScale,c.zoom].every(n=>Number.isFinite(n)&&n>0))problems.push(label+': invalid geometry or scale')
  if(!['dark','light'].includes(c.theme)||!['sidebar','details','neither'].includes(c.panel)||!Number.isFinite(c.motionTimeMs)||c.motionTimeMs<0)problems.push(label+': invalid presentation conditions')
  if(!digest.test(record.imageSHA256)||!digest.test(record.accessibilitySHA256))problems.push(label+': missing evidence hashes')
 }
 // Field key order is irrelevant, unlike arrays whose order is part of the specimen.
 if(canonical(reference.conditions)!==canonical(prototype.conditions))problems.push('Capture conditions differ')
 return problems
}
