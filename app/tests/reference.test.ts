import { expect, test } from 'vitest'
import { openLibrary } from '../src/core/library'
import { textDocument, resolveReferences } from '../src/core/types'
test('workspace references resolve renames and retain missing labels without placement', () => {
  const l=openLibrary(':memory:')
  const u=l.createWorkspace('Universe','U'), c=l.createWorkspace('Canvas','C')
  const d=textDocument('')
  d.content=[{type:'paragraph',content:[{type:'workspaceReference',attrs:{targetId:c.id,targetKind:'Canvas',fallback:'C'}}]}]
  const b=l.add(u.id,{x:0,y:0,width:220},d)
  l.renameWorkspace(c.id,'New name')
  const refs=resolveReferences(l.readWorkspace(u.id).placements[0].content,l.listWorkspaces())
  expect(refs[0].label).toBe('New name')
  expect(resolveReferences(d,[])[0]).toMatchObject({label:'C',missing:true})
  expect(l.readWorkspace(c.id).placements).toEqual([])
  expect(l.readWorkspace(u.id).placements[0].id).toBe(b.id)
  l.close()
})
