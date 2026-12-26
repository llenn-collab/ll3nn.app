// Repeatable source release gate; never install or access a production profile.
const {spawnSync}=require('node:child_process'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const [oldArg,t3Arg,reportArg]=process.argv.slice(2)
assert(oldArg&&t3Arg&&reportArg,'Usage: node scripts/v13-integrated-release.cjs OLD_FIXTURE_BUNDLE PINNED_T3_CHECKOUT REPORT_JSON')
assert(process.platform==='darwin'&&process.arch==='arm64','Requires macOS ARM64')
const old=fs.realpathSync(oldArg),t3=fs.realpathSync(t3Arg),report=path.resolve(reportArg),app=process.cwd()
assert(old.includes('/.worktrees/')&&old.includes('/out/')&&old.endsWith('/ll3nn v1.2.0.app'),'Use independently built v1.2 fixture only')
const bundle=path.join(app,'out','ll3nn-darwin-arm64','ll3nn v1.3.0.app')
const results=[]
const save=()=>fs.writeFileSync(report,JSON.stringify({candidate:'1.3.0',source:spawnSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).stdout.trim(),installation:'not authorized or performed',results},null,2)+'\n')
function gate(name,cmd,args){
 console.log('START '+name)
 const start=Date.now(),r=spawnSync(cmd,args,{stdio:'inherit'})
 results.push({name,passed:r.status===0,status:r.status,seconds:Math.round((Date.now()-start)/1000),error:r.error?.message});save()
 console.log((r.status===0?'PASS ':'FAIL ')+name)
 return r.status===0
}
const node=process.execPath,fixture=(name,script,...args)=>gate(name,node,['scripts/with-test-library.cjs','--',node,script,...args])
const type=gate('TypeScript','npm',['run','typecheck'])
const tests=gate('Automated tests','npm',['test'])
gate('Pinned T3 source and resolver replay',node,['scripts/t3-catalogue.cjs',t3])
gate('Phase 0 isolation and restore',node,['scripts/with-test-library.cjs','--',node,'--import','tsx','scripts/phase0-verify.ts'])
if(type&&tests&&gate('ARM64 package','npm',['run','package'])){
 gate('Strict bundle signature','/usr/bin/codesign',['--verify','--deep','--strict',bundle])
 fixture('Schema 8 to 9 and rollback','scripts/release-rollback.cjs',old,bundle)
 for(const kind of ['Canvas','Universe']){
  fixture('Movement '+kind,'scripts/v13-movement-native.cjs',bundle,kind)
  fixture('Membership '+kind,'scripts/v13-membership-native.cjs',bundle,kind)
  fixture('Contextual controls '+kind,'scripts/v13-contextual-native.cjs',bundle,kind)
 }
 for(const theme of ['dark','light'])fixture('Panels '+theme,'scripts/v13-panels-native.cjs',bundle,theme)
 fixture('Interactive developer catalogue','scripts/t3-catalogue-native.cjs',bundle)
 fixture('Matched native header matrix','scripts/v13-native-header.cjs',bundle)
}
console.log('RELEASE_GATE '+JSON.stringify(results));if(results.length!==17||results.some(r=>!r.passed))process.exitCode=1
