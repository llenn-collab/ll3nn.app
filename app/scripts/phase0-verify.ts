// Fixture-only round trip. Never infer a library path from the normal locator.
import assert from 'node:assert/strict'
import {join} from 'node:path'
import {spawnSync} from 'node:child_process'
import {testContext} from '../src/core/testIsolation'
import {openLibrary} from '../src/core/library'
import {backup,restore,verifyLibrary} from '../src/core/backup'
const fixture=testContext()
if(!fixture)throw new Error('Run using scripts/with-test-library.cjs')
const {root,library}=fixture
const child=spawnSync(process.execPath,['--import','tsx','scripts/upgrade-fixture.ts',library],{stdio:'inherit'})
assert.equal(child.status,0,'Fixture subprocess failed')
const cli=spawnSync(process.execPath,['--import','tsx','src/cli.ts',library,'list'],{encoding:'utf8'})
assert.equal(cli.status,0,cli.stderr);assert(JSON.parse(cli.stdout).length>=17)
const denied=spawnSync(process.execPath,['--import','tsx','src/cli.ts',join(root,'..','forbidden.sqlite'),'list'],{encoding:'utf8'})
assert.equal(denied.status,1);assert.match(denied.stderr,/test root/i)
const l=openLibrary(library)
try{
 const version=l.db.pragma('user_version',{simple:true})
 const tables=l.db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name").all() as {name:string}[]
 const rows=(db:typeof l.db)=>tables.map(({name})=>[name,db.prepare('SELECT * FROM "'+name.replaceAll('"','""')+'" ORDER BY rowid').all()])
 const original=rows(l.db),summary=verifyLibrary(library)
 const path=backup(l,join(root,'backups')),target=join(root,'restored.sqlite')
 assert.deepEqual(restore(path,target),summary)
 const restored=openLibrary(target)
 try{assert.deepEqual(rows(restored.db),original);assert.equal(restored.db.pragma('user_version',{simple:true}),version)}finally{restored.close()}
 console.log(JSON.stringify({schema:version,tables:tables.length,summary,fixture:root,subprocessIsolation:'passed',restoreExactRows:'passed'},null,2))
}finally{l.close()}
