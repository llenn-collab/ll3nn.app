// Run any test command in a new private fixture, never the ordinary profile.
const fs=require('node:fs')
const path=require('node:path')
const os=require('node:os')
const {spawnSync}=require('node:child_process')
const args=process.argv.slice(2)
if(args[0]==='--')args.shift()
if(!args.length){console.error('Usage: node scripts/with-test-library.cjs -- COMMAND [ARGS]');process.exit(2)}
const root=fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(),'ll3nn-disposable-')))
fs.chmodSync(root,0o700)
fs.writeFileSync(path.join(root,'.ll3nn-test-root'),'ll3nn-disposable-v1\n',{mode:0o600})
for(const folder of ['home','tmp','backups','test-profile','keys','remotes'])fs.mkdirSync(path.join(root,folder),{mode:0o700})
const env={...process.env,HOME:path.join(root,'home'),TMPDIR:path.join(root,'tmp')+path.sep,
 LL3NN_TEST_ROOT:root,LL3NN_TEST_LIBRARY:path.join(root,'library.sqlite'),
 LL3NN_TEST_KEY_STORE:path.join(root,'keys'),LL3NN_TEST_GIT_REMOTES:path.join(root,'remotes'),
 GIT_CONFIG_GLOBAL:'/dev/null',GIT_CONFIG_SYSTEM:'/dev/null',GIT_TERMINAL_PROMPT:'0'}
for(const name of ['GH_TOKEN','GITHUB_TOKEN','GITHUB_PAT','SSH_AUTH_SOCK','GIT_ASKPASS','SSH_ASKPASS'])delete env[name]
console.log('Disposable fixture: '+root)
try {
 const result=spawnSync(args[0],args.slice(1),{env,stdio:'inherit'})
 if(result.error){console.error(result.error.message);process.exitCode=1}
 else process.exitCode=result.status??1
} finally {
 // This exact root was allocated by this invocation; never delete caller paths.
 if(fs.realpathSync(root)===root && fs.readFileSync(path.join(root,'.ll3nn-test-root'),'utf8').trim()==='ll3nn-disposable-v1'){
  fs.rmSync(root,{recursive:true,force:true})
 }else{console.error('Fixture cleanup refused: invalid marker');process.exitCode=1}
}
