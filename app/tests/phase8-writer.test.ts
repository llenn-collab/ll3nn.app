import {test,expect} from 'vitest'
import {join} from 'node:path'
import {randomUUID} from 'node:crypto'
import {openLibrary} from '../src/core/library'
import {testContext} from '../src/core/testIsolation'
test('exclusive writer releases lock on close, rejects a concurrent owner or headless host',()=>{
 const p=join(testContext()!.root,randomUUID()+'.sqlite'),a=openLibrary(p)
 try{a.createWorkspace('Canvas','first');expect(()=>openLibrary(p)).toThrow(/another writer/)}finally{a.close()}
 const b=openLibrary(p);try{expect(b.listWorkspaces()[0].name).toBe('first')}finally{b.close()}
})
