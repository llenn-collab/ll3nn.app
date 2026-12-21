import { expect, test } from 'vitest'
import { openLibrary } from '../src/core/library'
import { textDocument, documentText } from '../src/core/types'
test('interleaved undo stays in each workspace', () => {
  const l=openLibrary(':memory:')
  const u=l.createWorkspace('Universe','U'), c=l.createWorkspace('Canvas','C')
  const a=l.add(u.id,{x:0,y:0,width:220},textDocument('a'))
  const b=l.add(c.id,{x:0,y:0,width:220},textDocument('b'))
  l.edit(a.id,textDocument('aa')); l.edit(b.id,textDocument('bb'))
  l.undo(u.id)
  expect(documentText(l.readWorkspace(u.id).placements[0].content)).toBe('a')
  expect(documentText(l.readWorkspace(c.id).placements[0].content)).toBe('bb')
  l.redo(u.id)
  expect(documentText(l.readWorkspace(u.id).placements[0].content)).toBe('aa')
  l.close()
})

test('undo after a remote review does not rejoin ownership or erase other placements',()=>{
 const l=openLibrary(':memory:'),a=l.createWorkspace('Universe','A'),b=l.createWorkspace('Canvas','B')
 const g={x:0,y:0,width:200},p=l.add(a.id,g,textDocument('original')),q=l.pull(p.id,b.id,g,p.revisionId)
 l.edit(q.id,textDocument('local'));l.edit(p.id,textDocument('submitted'))
 const [proposal]=l.push([p.id],[b.id]);l.reject(proposal.id,l.review(proposal.id).token)
 const detached=l.placement(q.id).itemId
 l.undo(b.id);expect(l.placement(q.id).itemId).toBe(detached);expect(l.placement(q.id).content).toEqual(textDocument('original'))
 expect(l.proposal(proposal.id).status).toBe('rejected');l.close()
})
