import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, test } from 'vitest'
import { openLibrary } from '../src/core/library'
import { textDocument, documentText } from '../src/core/types'
test('durable text, stable placement and independent workspace identity', () => {
  const dir=mkdtempSync(join(tmpdir(),'ll3nn-reopen-'))
  const path=join(dir,'library.sqlite')
  try {
    let lib=openLibrary(path)
    const u=lib.createWorkspace('Universe','Psychology')
    const c=lib.createWorkspace('Canvas','Video')
    const b=lib.add(u.id,{x:-75,y:8,width:280},textDocument('Rain'))
    lib.edit(b.id,textDocument('Rain on the roof'))
    lib.arrange(b.id,{x:-480,y:250,width:340})
    const before=lib.readWorkspace(u.id)
    expect(()=>lib.arrange(b.id,{width:-1})).toThrow()
    expect(lib.readWorkspace(u.id)).toEqual(before)
    lib.close()
    lib=openLibrary(path)
    expect(lib.readWorkspace(c.id).placements).toEqual([])
    const result=lib.readWorkspace(u.id).placements[0]
    expect(result.id).toBe(b.id)
    expect(result.itemId).toBe(b.itemId)
    expect([result.x,result.y,result.width]).toEqual([-480,250,340])
    expect(documentText(result.content)).toBe('Rain on the roof')
    lib.close()
  } finally { rmSync(dir,{recursive:true,force:true}) }
})
