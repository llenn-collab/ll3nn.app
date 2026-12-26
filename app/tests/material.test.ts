import {seedLegacyGeometry} from './helpers/legacyGeometry'
import {test,expect} from 'vitest'
import {openLibrary} from '../src/core/library'
import {textDocument} from '../src/core/types'
const g={x:0,y:0,width:200}
test('group moves, lock, tidy, convert, connect, bin, history and fork',()=>{
 const l=openLibrary(':memory:'),a=l.createWorkspace('Universe','A'),b=l.createWorkspace('Canvas','B')
 const [p,q,r]=seedLegacyGeometry(l,()=>[l.add(a.id,g,textDocument('one')),l.add(a.id,{...g,x:300},textDocument('two')),l.add(a.id,{...g,x:800},textDocument('other'))])
 l.group([p.id,q.id]);l.arrange(p.id,{x:50,y:20});expect(l.placement(q.id).x).toBe(350);expect(l.placement(q.id).x-l.placement(p.id).x).toBe(300);l.arrange(p.id,{width:400});expect(l.placement(q.id).width).toBe(400);expect(l.placement(q.id).x-l.placement(p.id).x).toBe(600);expect(l.placement(q.id).content).toEqual(textDocument('two'))
 l.flags([p.id],{locked:true});expect(()=>l.arrange(p.id,{x:0})).toThrow()
 l.flags([p.id],{locked:false,converted:true});expect(l.placement(p.id).converted).toBe(true)
 l.tidy([p.id,q.id]);expect(l.placement(r.id).x).toBe(800)
 const c=l.connect(p.id,q.id,'because');expect(l.readWorkspace(a.id).connections[0].explanation).toBe('because')
 const commit=l.commitWorkspace(a.id,'Before deletion');l.trash([p.id]);expect(l.bin(a.id).map(x=>x.id)).toEqual([p.id])
 expect(l.readWorkspace(a.id).connections).toHaveLength(0);l.restoreBin([p.id]);expect(l.readWorkspace(a.id).connections[0].id).toBe(c.id)
 l.trash([p.id]);l.clearBin(a.id);expect(l.bin(a.id)).toHaveLength(0);expect(l.readCommit(commit.id).placements).toHaveLength(3)
 const pulled=l.pullFromCommit(commit.id,p.id,b.id,g);expect(pulled.content).toEqual(textDocument('one'))
 const fork=l.forkWorkspace(a.id,'Alternative',commit.id);const fv=l.readWorkspace(fork.id)
 expect(fv.placements).toHaveLength(3);expect(fv.connections).toHaveLength(1)
 l.edit(fv.placements[0].id,textDocument('changed'));expect(l.readCommit(commit.id).placements[0].content).toEqual(textDocument('one'))
 l.close()
})
test('search groups same shared revision, distinguishes independent text and local drafts',()=>{
 const l=openLibrary(':memory:'),a=l.createWorkspace('Universe','A'),b=l.createWorkspace('Canvas','B')
 const p=l.add(a.id,g,textDocument('rain')),q=l.pull(p.id,b.id,g,p.revisionId)
 l.add(a.id,g,textDocument('rain'));expect(l.search('rain')).toHaveLength(2)
 expect(l.search('rain').map(x=>x.locations.length).sort()).toEqual([1,2])
 l.edit(q.id,textDocument('rain draft'));const result=l.search('rain')
 expect(result).toHaveLength(3);expect(result.filter(x=>x.kind==='draft')).toHaveLength(1)
 expect(l.search('draft')[0].locations[0].id).toBe(q.id);l.close()
})
