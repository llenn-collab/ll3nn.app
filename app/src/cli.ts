import {readFileSync} from 'node:fs'
import { openLibrary } from './core/library'
import { execute, type Command } from './core/commands'
import { textDocument } from './core/types'
const [path,action,arg]=process.argv.slice(2)
if(path==='--help'){console.log('Owner CLI (app closed): LIBRARY.sqlite list | read ID | execute JSON or execute - (JSON stdin) | sample')}
else if(!path||!action){console.error('Usage: npm run cli -- LIBRARY.sqlite list | read ID | execute JSON | sample');process.exitCode=2}
else{
  try{
    const l=openLibrary(path)
    try{
      if(action==='sample'){
        const u=l.createWorkspace('Universe','Psychology'),c=l.createWorkspace('Canvas','Video')
        const b=l.add(u.id,{x:120,y:140,width:280},textDocument('Rain on the roof'))
        console.log(JSON.stringify({universe:u,canvas:c,box:b},null,2))
      }else{
        const command:Command=action==='list'?{type:'list'}:action==='read'?{type:'read',id:arg}:action==='execute'?JSON.parse(arg==='-'?readFileSync(0,'utf8'):arg):(()=>{throw new Error('Unknown action')})()
        console.log(JSON.stringify(execute(l,command),null,2))
      }
    }finally{l.close()}
  }catch(e){console.error(e instanceof Error?e.message:String(e));process.exitCode=1}
}
