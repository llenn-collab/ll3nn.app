import {test,expect} from 'vitest'
import {readFileSync,mkdirSync} from 'node:fs'
import {join} from 'node:path'
import {recordDiagnostic} from '../src/core/diagnostics'
test('diagnostics allow only fixed event types and exclude arbitrary content',()=>{
 const dir=join(process.env.LL3NN_TEST_ROOT!,'diagnostic-test')
 mkdirSync(dir)
 expect(recordDiagnostic(dir,'renderer-error')).toBe(true)
 expect(recordDiagnostic(dir,'private note text')).toBe(false)
 const rows=readFileSync(join(dir,'diagnostics.jsonl'),'utf8').trim().split('\n').map(v=>JSON.parse(v))
 expect(rows).toHaveLength(1)
 expect(rows[0]).toEqual({event:'renderer-error',time:expect.any(String)})
})
