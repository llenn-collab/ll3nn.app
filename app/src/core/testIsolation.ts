// The normal locator is never a fallback for a partially configured test run.
import {lstatSync,readFileSync,realpathSync} from 'node:fs'
import {isAbsolute,join,relative,resolve,sep} from 'node:path'

const marker='.ll3nn-test-root'
const markerContent='ll3nn-disposable-v1\n'
type TestContext={root:string;library:string}

function within(root:string,path:string){
 const rel=relative(root,path)
 return rel===''||(!isAbsolute(rel)&&rel!=='..'&&!rel.startsWith('..'+sep))
}
function checked(root:string,path:string){
 const target=resolve(path)
 if(!within(root,target))throw new Error('Path escapes disposable test root')
 // Reject symlinks, including a dangling final component, before any write.
 let current=root
 for(const part of relative(root,target).split(sep).filter(Boolean)){
  current=join(current,part)
  try{if(lstatSync(current).isSymbolicLink())throw new Error('Symlink in disposable test root')}
  catch(e){if((e as NodeJS.ErrnoException).code!=='ENOENT')throw e;break}
 }
 return target
}
export function testContext(env=process.env):TestContext|null{
 const root=env.LL3NN_TEST_ROOT,library=env.LL3NN_TEST_LIBRARY
 if(root===undefined&&library===undefined&&!env.VITEST)return null
 if(!library||!isAbsolute(library))throw new Error('Explicit test library path required')
 if(!root||!isAbsolute(root))throw new Error('Explicit disposable test root required')
 if(realpathSync(root)!==root||!lstatSync(root).isDirectory())throw new Error('Invalid disposable test root')
 const file=join(root,marker)
 if(!lstatSync(file).isFile()||readFileSync(file,'utf8')!==markerContent)throw new Error('Invalid disposable test root marker')
 const target=checked(root,library)
 if(target===root)throw new Error('Explicit test library file required')
 return {root,library:target}
}
export function assertTestPath(path:string){
 const context=testContext()
 if(context&&path!==':memory:')checked(context.root,path)
}
