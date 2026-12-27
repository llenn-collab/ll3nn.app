import {readFileSync} from 'node:fs'
import {expect,it} from 'vitest'
import {migration9,migration10} from '../src/core/schema'
it('ships the exact schema 9 SQL used by runtime migration',()=>{
 expect(readFileSync('migrations/009.sql','utf8')).toBe(migration9)
})

it('ships the exact schema 10 SQL used by runtime migration',()=>{expect(readFileSync('migrations/010.sql','utf8')).toBe(migration10)})
