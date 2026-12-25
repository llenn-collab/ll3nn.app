import {readFileSync,existsSync} from 'node:fs'
import {test,expect} from 'vitest'
const manifestURL=new URL('../src/ui/t3/catalogue.json',import.meta.url)
test('pinned catalogue is an inspectable source-backed prototype inventory',()=>{
 expect(existsSync(manifestURL)).toBe(true)
 const manifest=JSON.parse(readFileSync(manifestURL,'utf8'))
 expect(manifest.revision).toBe('5c1c0bc5c98a3e5cfb22036c931c4ca5ef316e17')
 expect(manifest.license.spdx).toBe('MIT')
 expect(manifest.sources.length).toBeGreaterThan(20)
 const paths=new Set(manifest.sources.map((source:{path:string})=>source.path))
 const ids=new Set<string>()
 for(const fixture of manifest.fixtures){
  expect(ids.has(fixture.id)).toBe(false);ids.add(fixture.id)
  expect(fixture.mode).toBe('prototype-only')
  expect(fixture.mapping).toBe('unassigned')
  expect(fixture.sources.length).toBeGreaterThan(0)
  for(const source of fixture.sources)expect(paths.has(source.path)).toBe(true)
 }
 for(const family of ['status','shelf','layout','interaction','badge','menu','snooze','motion','identity','shell'])
  expect(manifest.fixtures.some((fixture:{family:string})=>fixture.family===family)).toBe(true)
})

import {catalogue,catalogueMatches,fixtureById,capturePairProblems,type CaptureRecord} from '../src/ui/t3/catalogue'
test('source hashes, range bounds, fixture ids and resolved status branches are stable',()=>{
 for(const source of catalogue.sources){expect(source.sha256).toMatch(/^[0-9a-f]{64}$/);expect(source.lines).toBeGreaterThan(0)}
 for(const f of catalogue.fixtures)for(const r of f.sources){const s=catalogue.sources.find(s=>s.path===r.path)!;expect(r.first).toBeGreaterThanOrEqual(1);expect(r.last).toBeLessThanOrEqual(s.lines);expect(r.first).toBeLessThanOrEqual(r.last)}
 const statuses=new Set(catalogue.fixtures.filter(f=>f.family==='status').map(f=>(f.expected as {status:string}).status))
 expect(statuses).toEqual(new Set(['approval','input','action','request','connecting','reconnecting','offline','waiting','preparing','working','limited','failed','ready']))
 expect(fixtureById('status.woke-and-done')?.expected).toMatchObject({topStatus:{label:'Woke'}})
 expect(fixtureById('status.seen-failure')?.expected).toMatchObject({status:'ready'})
 expect(fixtureById('layout.token-title-wrap-hidden')?.expected).toMatchObject({valid:false})
 expect(fixtureById('shell.inset-1-0-0')?.expected).toEqual({inset:{x:16,y:19}})
 expect(catalogueMatches('threadActionMenu','menu').length).toBeGreaterThan(30)
 expect(catalogueMatches('nonexistent synthetic text','menu')).toEqual([])
})
test('paired capture validator rejects mismatched conditions and missing evidence',()=>{
 const record:CaptureRecord={surface:'reference',imageSHA256:'a'.repeat(64),accessibilitySHA256:'b'.repeat(64),conditions:{fixtureId:'status.approval',revision:catalogue.revision,clock:catalogue.clock,locale:catalogue.locale,props:{sample:true},derivedFlags:{},permissionSet:[],menuBranch:'none',layout:{},fontReady:true,contentRect:{width:1280,height:800},backingScale:2,zoom:1,theme:'dark',panel:'sidebar',motionTimeMs:0}}
 expect(capturePairProblems(record,{...record,surface:'prototype'})).toEqual([])
 expect(capturePairProblems(record,{...record,surface:'prototype',imageSHA256:'',conditions:{...record.conditions,zoom:1.25,fontReady:false}})).toEqual(['prototype: fonts not ready','prototype: missing evidence hashes','Capture conditions differ'])
})

import {mkdtempSync,writeFileSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {createHash} from 'node:crypto'
import {verifyEvidenceFiles} from '../scripts/t3-capture-verify'
test('local capture evidence verifier validates actual files and refuses path escapes',()=>{
 const dir=mkdtempSync(join(tmpdir(),'ll3nn-t3-fixture-'))
 try{
  // Synthetic PNG header sufficient for dimensions/hash check; no native screenshot claimed.
  const png=Buffer.alloc(24);Buffer.from('89504e470d0a1a0a','hex').copy(png);png.write('IHDR',12);png.writeUInt32BE(100,16);png.writeUInt32BE(80,20)
  const tree=Buffer.from('{"role":"sample"}')
  const sha=(bytes:Buffer)=>createHash('sha256').update(bytes).digest('hex')
  writeFileSync(join(dir,'sample.png'),png);writeFileSync(join(dir,'tree.json'),tree)
  const record={surface:'reference' as const,imageSHA256:sha(png),accessibilitySHA256:sha(tree),imageFile:'sample.png',accessibilityFile:'tree.json',conditions:{fixtureId:'status.approval',revision:catalogue.revision,clock:catalogue.clock,locale:catalogue.locale,props:{},derivedFlags:{},permissionSet:[],menuBranch:'none',layout:{},fontReady:true,contentRect:{width:100,height:80},backingScale:1,zoom:1,theme:'dark' as const,panel:'sidebar' as const,motionTimeMs:0}}
  expect(verifyEvidenceFiles(dir,{reference:record,prototype:{...record,surface:'prototype'}})).toEqual([])
  expect(verifyEvidenceFiles(dir,{reference:record,prototype:{...record,surface:'prototype',imageSHA256:'d'.repeat(64)}})).toContain('prototype: evidence hash mismatch')
  expect(verifyEvidenceFiles(dir,{reference:record,prototype:{...record,surface:'prototype',imageFile:'/outside.png'}})).toContain('prototype: invalid local evidence: Evidence files must be relative to the record')
 }finally{rmSync(dir,{recursive:true,force:true})}
})

test('all pinned menu nodes have a source English label including named template arguments',()=>{
 function verifyNodes(nodes:{id:string;label?:string;children?:{id:string;label?:string;children?:any[]}[]}[]){
  for(const node of nodes){expect(node.label, node.id).toEqual(expect.any(String));expect(node.label?.trim(),node.id).not.toBe('');if(node.children)verifyNodes(node.children)}
 }
 for(const f of catalogue.fixtures)if(f.family==='menu'&&f.verification==='pinned-resolver')verifyNodes(f.expected as Parameters<typeof verifyNodes>[0])
 const nodes=fixtureById('menu.buildThreadActionMenuItems-base')?.expected as {id:string;label:string}[]
 expect(nodes.find(n=>n.id==='new-thread-on-branch')?.label).toBe('New thread on sample')
})
