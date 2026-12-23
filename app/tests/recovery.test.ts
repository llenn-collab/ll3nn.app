import {test,expect} from 'vitest'
import {mkdtempSync,rmSync,writeFileSync,existsSync,readdirSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {openLibrary} from '../src/core/library'
import {backup,restore,verifyLibrary} from '../src/core/backup'
import {textDocument} from '../src/core/types'
test('consistent snapshot, independent restore, rotation and failed-copy safety',()=>{
 const root=mkdtempSync(join(tmpdir(),'ll3nn-recovery-'))
 try{
 const l=openLibrary(join(root,'live.sqlite')),u=l.createWorkspace('Universe','U'),p=l.add(u.id,{x:0,y:0,width:200},textDocument('before'))
 l.commitWorkspace(u.id,'Save');l.trash([p.id])
 const manual=backup(l,root,false)
 l.restoreBin([p.id]);l.edit(p.id,textDocument('after'))
 for(let i=0;i<7;i++)backup(l,root,true)
 expect(readdirSync(root).filter(s=>s.startsWith('auto-'))).toHaveLength(5);expect(existsSync(manual)).toBe(true)
 const dest=join(root,'restored.sqlite');restore(manual,dest);const r=openLibrary(dest)
 expect(r.bin(u.id)[0].content).toEqual(textDocument('before'));expect(r.listCommits(u.id)).toHaveLength(1)
 r.close();expect(l.placement(p.id).content).toEqual(textDocument('after'))
 const bad=join(root,'bad.sqlite');writeFileSync(bad,'not sqlite');expect(()=>restore(bad,join(root,'failed.sqlite'))).toThrow();expect(existsSync(join(root,'failed.sqlite'))).toBe(false)
 expect(()=>restore(manual,dest)).toThrow();expect(verifyLibrary(dest).workspaces).toBe(1)
 l.close()
 }finally{rmSync(root,{recursive:true,force:true})}
})
test('disk-full retry preserves the last automatic snapshot',()=>{
 const root=mkdtempSync(join(tmpdir(),'ll3nn-recovery-full-'))
 try{
  const l=openLibrary(join(root,'live.sqlite'))
  try{
   l.createWorkspace('Universe','Keep')
   const last=backup(l,root,true)
   const prepare=l.db.prepare.bind(l.db)
   l.db.prepare=((sql:string)=>{if(sql==='VACUUM INTO ?')throw Object.assign(new Error('database or disk is full'),{code:'SQLITE_FULL'});return prepare(sql)}) as typeof l.db.prepare
   expect(()=>backup(l,root,true)).toThrow(/full/)
   expect(existsSync(last)).toBe(true)
   expect(verifyLibrary(last).workspaces).toBe(1)
  }finally{l.close()}
 }finally{rmSync(root,{recursive:true,force:true})}
})
