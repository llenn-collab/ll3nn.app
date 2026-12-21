import {test,expect} from 'vitest'
import {openLibrary} from '../src/core/library'
import {textDocument} from '../src/core/types'
const g={x:0,y:0,width:200}
test('selective bundle, blocked dependency, pending-only updates and idempotent acceptance',()=>{
 const l=openLibrary(':memory:'),a=l.createWorkspace('Universe','A'),b=l.createWorkspace('Universe','B'),c=l.createWorkspace('Universe','C')
 const p=l.add(a.id,g,textDocument('one')),q=l.add(a.id,{...g,x:300},textDocument('two'))
 const link=l.connect(p.id,q.id,'relationship')
 const [pa,pb]=l.push([p.id,q.id],[b.id,c.id],{connectionIds:[link.id]})
 const [dep]=l.push([p.id],[c.id],{dependencies:{[c.id]:[pb.id]}})
 expect(l.review(dep.id).blocked).toHaveLength(1)
 l.accept(pa.id,l.review(pa.id).token)
 expect(l.readWorkspace(b.id).connections).toHaveLength(1)
 l.edit(p.id,textDocument('new'))
 const updated=l.updatePush([pa.id,pb.id]);expect(updated).toHaveLength(1);expect(updated[0].id).toBe(pb.id);expect(updated[0].version).toBe(2)
 expect(l.proposal(pa.id).version).toBe(1)
 l.accept(pb.id,l.review(pb.id).token);expect(l.review(dep.id).dependencyChanged).toBe(true)
 const r=l.review(dep.id);expect(()=>l.accept(dep.id,r.token)).toThrow()
 l.accept(dep.id,r.token,Object.fromEntries(r.changes.map(x=>[x.id,{mode:'current'}])),true)
 l.accept(pb.id,'old');expect(l.readWorkspace(c.id).connections).toHaveLength(1)
 const [remove]=l.push([],[b.id],{removeIds:[p.id]})
 l.accept(remove.id,l.review(remove.id).token);expect(l.bin(b.id)).toHaveLength(1);expect(l.readWorkspace(a.id).placements).toHaveLength(2)
 l.close()
})
test('combined wording commits atomically and returns exactly one request, break sharing preserves origin',()=>{
 const l=openLibrary(':memory:'),a=l.createWorkspace('Universe','A'),b=l.createWorkspace('Canvas','B')
 const p=l.add(a.id,g,textDocument('original')),q=l.pull(p.id,b.id,g,p.revisionId)
 l.edit(p.id,textDocument('a'));l.edit(q.id,textDocument('b'));const [pr]=l.push([p.id],[b.id]);const r=l.review(pr.id)
 expect(r.changes[0].conflict).toBe(true)
 const choices={[r.changes[0].id]:{mode:'combined' as const,content:textDocument('both')}}
 l.db.exec("CREATE TRIGGER fail_return BEFORE INSERT ON proposals BEGIN SELECT RAISE(ABORT,'injected'); END")
 expect(()=>l.accept(pr.id,r.token,choices)).toThrow('injected');expect(l.placement(q.id).content).toEqual(textDocument('b'));expect(l.proposal(pr.id).status).toBe('pending')
 l.db.exec('DROP TRIGGER fail_return')
 l.accept(pr.id,r.token,choices);l.accept(pr.id,r.token,choices)
 expect(l.listProposals(a.id,'incoming')).toHaveLength(1);expect(l.placement(p.id).content).toEqual(textDocument('a'))
 expect(l.placement(q.id).content).toEqual(textDocument('both'))
 l.breakSharing([q.id]);expect(l.placement(q.id).itemId).not.toBe(p.itemId);expect(l.placement(q.id).originId).toBe(p.id)
 l.close()
})
