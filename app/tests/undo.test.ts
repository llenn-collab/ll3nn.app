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
