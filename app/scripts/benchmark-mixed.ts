import {openLibrary} from '../src/core/library'
import {textDocument} from '../src/core/types'
import {backup} from '../src/core/backup'
import {mkdirSync} from 'node:fs'
import {dirname,join} from 'node:path'
import {performance} from 'node:perf_hooks'
const path=process.argv[2],l=openLibrary(path),w=l.createWorkspace('Canvas','Mixed 10k'),png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+X5ZkAAAAASUVORK5CYII=','base64')
const ids:string[]=[],start=performance.now()
l.db.transaction(()=>{for(let i=0;i<10000;i++){
 const g={x:(i%100)*270,y:Math.floor(i/100)*140,width:220}
 const p=i%10===0?l.importImage(w.id,g,png,'image/png'):i%10===1?l.addReference(w.id,g,'https://example.com/'+i):l.add(w.id,g,textDocument('Generated mixed note '+i))
 ids.push(p.id)
}})()
const createdMs=performance.now()-start,t=performance.now()
l.db.transaction(()=>{for(let i=0;i<200;i++)l.connect(ids[i],ids[i+1],'Dense edge '+i)})()
const connectedMs=performance.now()-t,read=performance.now();l.readWorkspace(w.id);const readMs=performance.now()-read
const s=performance.now(),matches=l.search('mixed').length,coldSearchMs=performance.now()-s,ss=performance.now();l.search('mixed note');const warmSearchMs=performance.now()-ss
const dir=join(dirname(path),'mixed-backups');mkdirSync(dir,{recursive:true});const b=performance.now();backup(l,dir);const backupMs=performance.now()-b
console.log(JSON.stringify({count:10000,edges:200,createdMs,connectedMs,readMs,coldSearchMs,warmSearchMs,matches,backupMs,heapMiB:process.memoryUsage().heapUsed/1048576}))
l.close()
