import {test,expect} from 'vitest'
import {mkdtempSync,mkdirSync,renameSync,rmSync,existsSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {LibraryManager} from '../src/core/libraryManager'
import {textDocument} from '../src/core/types'
test('unavailable backup drive preserves last success, retries, and verified move persists',()=>{
 const root=mkdtempSync(join(tmpdir(),'ll3nn-manager-')),home=join(root,'home'),folder=join(root,'backup'),away=join(root,'away'),target=join(root,'moved')
 mkdirSync(folder);mkdirSync(target)
 let m=new LibraryManager(home)
 try{
  const w=m.library.createWorkspace('Universe','Test'),p=m.library.add(w.id,{x:0,y:0,width:200},textDocument('before'))
  m.chooseBackup(folder)
  const first=m.automatic(1000);expect(first).toBeTruthy()
  renameSync(folder,away);m.library.edit(p.id,textDocument('after'))
  expect(m.automatic(86401001)).toBeNull();expect(m.status().lastBackup).toBe(first);expect(m.status().lastError).toBeTruthy()
  renameSync(away,folder);expect(m.automatic(86401002,true)).toBeTruthy();expect(m.status().lastError).toBeNull()
  const original=m.status().libraryPath;m.move(target);expect(existsSync(original)).toBe(true);m.close()
  m=new LibraryManager(home);expect(m.status().libraryPath).toBe(join(target,'ll3nn-library.sqlite'));expect(m.library.placement(p.id).content).toEqual(textDocument('after'))
 }finally{m.close();rmSync(root,{recursive:true,force:true})}
})

test('return route retains both libraries and persists previous location',()=>{
 const root=mkdtempSync(join(tmpdir(),'ll3nn-return-')),home=join(root,'home'),target=join(root,'moved');mkdirSync(target)
 const m=new LibraryManager(home)
 try{
  const w=m.library.createWorkspace('Canvas','Original'),original=m.status().libraryPath
  m.move(target);const moved=m.status().libraryPath;m.library.renameWorkspace(w.id,'Moved')
  expect(m.status().previousLibraryPath).toBe(original)
  m.returnPrevious();expect(m.library.workspace(w.id).name).toBe('Original');expect(m.status().previousLibraryPath).toBe(moved)
  m.returnPrevious();expect(m.library.workspace(w.id).name).toBe('Moved')
 }finally{m.close();rmSync(root,{recursive:true,force:true})}
})
