import {openLibrary} from '../src/core/library'
import {textDocument} from '../src/core/types'
import {performance} from 'node:perf_hooks'
const path=process.argv[2];if(!path)throw Error('Provide a new disposable SQLite path')
const start=performance.now(),l=openLibrary(path)
for(const [name,count,spacing] of [['Sparse',2000,380],['Dense',500,35]] as const){
 const w=l.createWorkspace('Canvas',name),t=performance.now()
 l.db.transaction(()=>{for(let i=0;i<count;i++)l.add(w.id,{x:(i%50)*spacing+20,y:Math.floor(i/50)*spacing+20,width:160},textDocument('Generated note '+i))})()
 const created=performance.now()-t,r=performance.now(),v=l.readWorkspace(w.id),read=performance.now()-r,edits:number[]=[]
 for(let i=0;i<30;i++){const t=performance.now();l.edit(v.placements[0].id,textDocument('Generated edit '+i));edits.push(performance.now()-t)}
 edits.sort((a,b)=>a-b)
 console.log(JSON.stringify({name,count,createdMs:created,readMs:read,editP50Ms:edits[15],editP95Ms:edits[28],heapMiB:process.memoryUsage().heapUsed/1048576}))
}
l.close();const t=performance.now(),r=openLibrary(path);for(const w of r.listWorkspaces())r.readWorkspace(w.id);console.log(JSON.stringify({reopenAndReadMs:performance.now()-t,totalMs:performance.now()-start}));r.close()
