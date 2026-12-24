import {spawn,execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import {testContext,assertTestPath} from './testIsolation'
const exec=promisify(execFile)
const service=(remote:string)=>'ll3nn.knowledge.'+createHash('sha256').update(remote).digest('hex')
const valid=(key:string)=>typeof key==='string'&&/^[a-f0-9]{64}$/.test(key)
function fixtureFile(remote:string){const context=testContext();if(!context)return null;const dir=process.env.LL3NN_TEST_KEY_STORE;if(!dir)throw new Error('Disposable key store required');const path=join(dir,service(remote));assertTestPath(path);return path}
export async function loadRecoveryKey(remote:string):Promise<string>{
 const f=fixtureFile(remote)
 if(f){if(!existsSync(f))throw new Error('Recovery key unavailable');const key=readFileSync(f,'utf8');if(!valid(key))throw new Error('Invalid stored recovery key');return key}
 if(process.platform!=='darwin')throw new Error('macOS Keychain required')
 try{const {stdout}=await exec('/usr/bin/security',['find-generic-password','-s',service(remote),'-a','ll3nn','-w'],{timeout:15000});const key=stdout.trim();if(!valid(key))throw new Error();return key}catch{throw new Error('Recovery key unavailable in macOS Keychain')}
}
export async function saveRecoveryKey(remote:string,key:string){
 if(!valid(key))throw new Error('Invalid recovery key')
 const f=fixtureFile(remote)
 if(f){writeFileSync(f,key,{mode:0o600});return}
 if(process.platform!=='darwin')throw new Error('macOS Keychain required')
 // The secret travels through stdin, not process arguments or environment. Never log command output.
 await new Promise<void>((resolve,reject)=>{
  const child=spawn('/usr/bin/security',['-i'],{stdio:['pipe','ignore','ignore']})
  const timer=setTimeout(()=>{child.kill();reject(new Error('Keychain operation timed out'))},15000)
  child.once('error',()=>{clearTimeout(timer);reject(new Error('Keychain unavailable'))});child.once('close',code=>{clearTimeout(timer);if(code===0)resolve();else reject(new Error('Keychain operation failed'))})
  child.stdin.on('error',()=>{});child.stdin.end('add-generic-password -U -a ll3nn -s '+service(remote)+' -w '+key+'\nquit\n')
 })
 if(await loadRecoveryKey(remote)!==key)throw new Error('Keychain verification failed')
}
