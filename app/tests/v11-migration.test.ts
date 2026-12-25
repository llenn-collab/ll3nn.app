import {test,expect} from 'vitest'
import Database from 'better-sqlite3'
import {readFileSync,readdirSync,mkdtempSync} from 'node:fs'
import {join} from 'node:path'
import {testContext} from '../src/core/testIsolation'
import {openLibrary} from '../src/core/library'
import {backup,restore,verifyLibrary} from '../src/core/backup'
import {textDocument} from '../src/core/types'
import {pathOf} from '../src/core/groups'

test('v7 migration preserves flat geometry, pre-upgrade snapshot and nested backup through reopen',()=>{
 const dir=mkdtempSync(join(testContext()!.root,'hierarchy-')),file=join(dir,'fixture.sqlite')
 const old=new Database(file)
 try{
  for(let n=1;n<=7;n++)old.exec(readFileSync('migrations/00'+n+'.sql','utf8'))
  old.exec("INSERT INTO workspaces(id,kind,name,createdAt) VALUES('w','Canvas','Fixture',1)")
  for(const [i,id] of ['a','b','c'].entries()){
   old.prepare('INSERT INTO items VALUES(?)').run(id)
   old.prepare('INSERT INTO revisions VALUES(?,?,?,?)').run(id,id,JSON.stringify(textDocument(id)),1)
   old.prepare("INSERT INTO placements(id,workspaceId,itemId,revisionId,sharedRevisionId,x,y,width,kind,groupId) VALUES(?,'w',?,?,?,?,-25.5,215.5,'text',?)").run(id,id,id,id,i*500.25,i<2?'flat':null)
  }
 }finally{old.close()}
 const l=openLibrary(file),dest=join(dir,'restored.sqlite')
 try{
  const previous=join(dir,readdirSync(dir).find(n=>n.includes('pre-upgrade-7-'))!)
  expect(verifyLibrary(previous).placements).toBe(3)
  expect(l.placement('b')).toMatchObject({x:500.25,y:-25.5,width:215.5,groupId:'flat',contentScale:1})
  l.group(['a','c']);l.flags(['a','b','c'],{locked:true})
  restore(backup(l,dir),dest)
 }finally{l.close()}
 const copy=openLibrary(dest)
 try{
  expect(pathOf(copy.placement('b'))[1].id).toBe('flat')
  expect(()=>copy.trash(['b'])).toThrow(/lock/i)
  expect(copy.placement('b')).toMatchObject({x:500.25,y:-25.5,width:215.5})
  copy.flags(['a','b','c'],{locked:false});copy.flags(['c'],{groupId:null})
  expect(copy.placement('a').groupId).toBe('flat')
  expect(copy.placement('b').groupId).toBe('flat')
  expect(copy.placement('c').groupId).toBeNull()
 }finally{copy.close()}
})
