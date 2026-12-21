import {test,expect} from 'vitest'
import {wordDiff} from '../src/ui/WordDiff'
test('word differences reconstruct both exact strings even with whitespace and long documents',()=>{
 for(const [before,after] of [['rain on the roof','rain on a tin roof'],['a\n b','a b\n c'],['x '.repeat(900),'y '.repeat(900)]]){
  const d=wordDiff(before,after)
  expect(d.filter(p=>p.kind!=='added').map(p=>p.text).join('')).toBe(before)
  expect(d.filter(p=>p.kind!=='removed').map(p=>p.text).join('')).toBe(after)
 }
})
