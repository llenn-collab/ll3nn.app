// Exercise bundle replacement and rollback using copies in an isolated fixture.
// Never swap or launch the installed application or its data.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {execFileSync}=require('node:child_process')
const root=fs.realpathSync(process.env.LL3NN_TEST_ROOT||'.')
assert.equal(fs.readFileSync(path.join(root,'.ll3nn-test-root'),'utf8'),'ll3nn-disposable-v1\n')
assert.equal(path.resolve(process.env.LL3NN_TEST_LIBRARY||'.'),path.join(root,'library.sqlite'))
const [oldBundle,newBundle]=process.argv.slice(2).map(p=>path.resolve(p))
const active=path.join(root,'active.app'),previous=path.join(root,'previous.app'),stage=path.join(root,'staged.app')
const verify=p=>execFileSync('/usr/bin/codesign',['--verify','--deep','--strict',p],{stdio:'pipe'})
const version=p=>execFileSync('/usr/libexec/PlistBuddy',['-c','Print :CFBundleShortVersionString',path.join(p,'Contents/Info.plist')],{encoding:'utf8'}).trim()
execFileSync('/usr/bin/ditto',[oldBundle,active])
execFileSync('/usr/bin/ditto',[newBundle,stage])
verify(active);verify(stage);const oldVersion=version(oldBundle),newVersion=version(newBundle);assert.notEqual(oldVersion,newVersion);assert.equal(version(active),oldVersion);assert.equal(version(stage),newVersion)
const Database=require('better-sqlite3')
const oldData=path.join(root,'schema3.sqlite'),db=new Database(oldData)
for(const n of ['001','002','003'])db.exec(fs.readFileSync('migrations/'+n+'.sql','utf8'))
db.prepare('INSERT INTO workspaces(id,kind,name,createdAt) VALUES(?,?,?,?)').run('rollback','Canvas','Rollback fixture',1)
db.close()
const hash=p=>require('node:crypto').createHash('sha256').update(fs.readFileSync(p)).digest('hex')
const originalHash=hash(oldData)
fs.copyFileSync(oldData,process.env.LL3NN_TEST_LIBRARY)
const replace=()=>{fs.renameSync(active,previous);fs.renameSync(stage,active)}
const rollback=()=>{fs.renameSync(active,stage);fs.renameSync(previous,active);verify(active);assert.equal(version(active),oldVersion)}
replace()
try{
 // Inject a failure after replacement, before marking it accepted.
 throw new Error('injected replacement failure')
}catch(e){assert.equal(e.message,'injected replacement failure');rollback()}
replace();verify(active);assert.equal(version(active),newVersion)
const env={...process.env,ELECTRON_RUN_AS_NODE:'1'}
const exe=path.join(active,'Contents/MacOS/ll3nn'),cli=path.join(active,'Contents/Resources/app.asar/contracts/bin/cli.cjs')
const result=JSON.parse(execFileSync(exe,[cli,process.env.LL3NN_TEST_LIBRARY,'list'],{env,encoding:'utf8'}))
assert.equal(result[0].name,'Rollback fixture')
const migrated=new Database(process.env.LL3NN_TEST_LIBRARY)
assert.equal(migrated.pragma('user_version',{simple:true}),8);assert.equal(migrated.pragma('integrity_check',{simple:true}),'ok');migrated.close()
rollback()
assert.equal(hash(oldData),originalHash)
const restored=new Database(oldData,{readonly:true});assert.equal(restored.pragma('user_version',{simple:true}),3);assert.equal(restored.prepare('SELECT name FROM workspaces').get().name,'Rollback fixture');restored.close()
console.log(JSON.stringify({replacement:'passed',injectedFailureRollback:'passed',migration:'passed',rollbackVersion:version(active),separateSchema3Unchanged:true,root}))
