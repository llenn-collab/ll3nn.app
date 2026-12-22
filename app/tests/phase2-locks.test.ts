import {test,expect} from 'vitest'
import {openLibrary} from '../src/core/library'
import {textDocument} from '../src/core/types'
const g={x:0,y:0,width:200}
test.each(['Canvas','Universe'] as const)('%s locks block direct and mixed operations atomically, permit links and explicit unlock',kind=>{
 const l=openLibrary(':memory:')
 try{
  const w=l.createWorkspace(kind,'Locked items'),a=l.add(w.id,g,textDocument('a')),b=l.add(w.id,{...g,x:350},textDocument('b'))
  l.flags([a.id],{locked:true})
  const before=l.readWorkspace(w.id)
  for(const mutate of [
   ()=>l.edit(a.id,textDocument('changed')),
   ()=>l.arrange(a.id,{width:230}),
   ()=>l.flags([a.id],{converted:true}),
   ()=>l.group([a.id,b.id]),
   ()=>l.tidy([a.id,b.id]),
   ()=>l.trash([a.id,b.id]),
   ()=>l.breakSharing([a.id,b.id]),
   ()=>l.trashWorkspace(w.id,l.workspaceTrashImpact(w.id).token)
  ]){expect(mutate).toThrow(/lock/i);expect(l.readWorkspace(w.id)).toEqual(before)}
  const edge=l.connect(a.id,b.id)
  l.editConnection(edge.id,'permitted');l.removeConnection(edge.id)
  expect(l.placement(a.id)).toEqual(before.placements[0])
  l.flags([a.id],{locked:false});l.edit(a.id,textDocument('unlocked'))
  expect(l.placement(a.id).content).toEqual(textDocument('unlocked'))
 }finally{l.close()}
})
test('locked review target blocks application without changing proposal, content or unrelated destinations',()=>{
 const l=openLibrary(':memory:')
 try{
  const a=l.createWorkspace('Universe','A'),b=l.createWorkspace('Canvas','B')
  const p=l.add(a.id,g,textDocument('original')),q=l.pull(p.id,b.id,g,p.revisionId)
  l.edit(p.id,textDocument('new'));const [request]=l.push([p.id],[b.id])
  l.flags([q.id],{locked:true})
  const before=l.readWorkspace(b.id),review=l.review(request.id)
  expect(()=>l.accept(request.id,review.token)).toThrow(/lock/i)
  expect(l.readWorkspace(b.id)).toEqual(before);expect(l.proposal(request.id).status).toBe('pending')
  l.flags([q.id],{locked:false});l.accept(request.id,l.review(request.id).token)
  expect(l.placement(q.id).content).toEqual(textDocument('new'))
 }finally{l.close()}
})
test('group membership does not allow indirectly moving locked members during tidy or regroup',()=>{
 const l=openLibrary(':memory:')
 try{
  const w=l.createWorkspace('Canvas','G'),a=l.add(w.id,g),b=l.add(w.id,{...g,x:300}),c=l.add(w.id,{...g,x:600})
  l.group([a.id,b.id]);l.flags([b.id],{locked:true})
  const before=l.readWorkspace(w.id)
  expect(()=>l.tidy([a.id,c.id])).toThrow(/lock/i)
  expect(()=>l.group([a.id,c.id])).toThrow(/lock/i)
  expect(l.readWorkspace(w.id)).toEqual(before)
 }finally{l.close()}
})
