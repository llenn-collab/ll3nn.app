import {test,expect,vi} from 'vitest'
import {mkdtempSync,mkdirSync,writeFileSync,symlinkSync,realpathSync,existsSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {openLibrary} from '../src/core/library'
import {LibraryManager} from '../src/core/libraryManager'
import {backup,restore} from '../src/core/backup'
import {textDocument} from '../src/core/types'

test('test mode refuses absent library, escapes, and symlinked locations before writing',()=>{
 const parent=realpathSync(mkdtempSync(join(tmpdir(),'ll3nn-guard-')))
 const root=join(parent,'root'),outside=join(parent,'outside')
 mkdirSync(root);mkdirSync(outside)
 writeFileSync(join(root,'.ll3nn-test-root'),'ll3nn-disposable-v1\n')
 symlinkSync(outside,join(root,'escape'))
 vi.stubEnv('LL3NN_TEST_ROOT',root);vi.stubEnv('LL3NN_TEST_LIBRARY','')
 try{
  expect(()=>openLibrary(join(root,'library.sqlite'))).toThrow(/test library/i)
  vi.stubEnv('LL3NN_TEST_LIBRARY',join(root,'library.sqlite'))
  expect(()=>openLibrary(join(outside,'forbidden.sqlite'))).toThrow(/test root/i)
  expect(()=>openLibrary(join(root,'escape','forbidden.sqlite'))).toThrow(/test root/i)
  expect(()=>new LibraryManager(join(outside,'profile'))).toThrow(/test root/i)
  expect(existsSync(join(outside,'forbidden.sqlite'))).toBe(false)
  expect(existsSync(join(outside,'profile'))).toBe(false)
 }finally{vi.unstubAllEnvs();rmSync(parent,{recursive:true,force:true})}
})

test('fixture backup and restore remain isolated and preserve authored records',()=>{
 const parent=realpathSync(mkdtempSync(join(tmpdir(),'ll3nn-guard-')))
 const root=join(parent,'root'),outside=join(parent,'outside')
 mkdirSync(root);mkdirSync(outside);mkdirSync(join(root,'backups'))
 writeFileSync(join(root,'.ll3nn-test-root'),'ll3nn-disposable-v1\n')
 vi.stubEnv('LL3NN_TEST_ROOT',root);vi.stubEnv('LL3NN_TEST_LIBRARY',join(root,'library.sqlite'))
 const l=openLibrary(join(root,'library.sqlite'))
 try{
  const w=l.createWorkspace('Canvas','Fixture'),p=l.add(w.id,{x:1,y:2,width:200},textDocument('before'))
  expect(()=>backup(l,outside)).toThrow(/test root/i)
  const file=backup(l,join(root,'backups'))
  expect(()=>restore(file,join(outside,'restored.sqlite'))).toThrow(/test root/i)
  expect(existsSync(join(outside,'restored.sqlite'))).toBe(false)
  l.edit(p.id,textDocument('after'))
  restore(file,join(root,'restored.sqlite'))
  const r=openLibrary(join(root,'restored.sqlite'))
  try{expect(r.placement(p.id).content).toEqual(textDocument('before'));expect(l.placement(p.id).content).toEqual(textDocument('after'))}
  finally{r.close()}
 }finally{l.close();vi.unstubAllEnvs();rmSync(parent,{recursive:true,force:true})}
})
