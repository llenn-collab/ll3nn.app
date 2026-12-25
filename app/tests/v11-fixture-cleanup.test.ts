import {test,expect} from 'vitest'
import {execFileSync,spawnSync} from 'node:child_process'
import {existsSync} from 'node:fs'
const launcher='scripts/with-test-library.cjs'
test('fixture launcher deletes its own synthetic library even on test failure',()=>{
 for(const status of [0,3]){
  const result=spawnSync(process.execPath,[launcher,'--',process.execPath,'-e','console.log(process.env.LL3NN_TEST_ROOT);require("node:fs").writeFileSync(process.env.LL3NN_TEST_LIBRARY,"synthetic");process.exit('+status+')'],{encoding:'utf8'})
  expect(result.status).toBe(status)
  const root=result.stdout.match(/Disposable fixture: (.+)/)?.[1]?.trim()
  expect(root).toBeTruthy()
  expect(existsSync(root!)).toBe(false)
 }
})
