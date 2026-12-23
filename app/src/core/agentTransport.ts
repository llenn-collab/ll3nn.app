import {createServer,createConnection,type Server} from 'node:net'
import {chmodSync,lstatSync,unlinkSync} from 'node:fs'
import {assertTestPath} from './testIsolation'
import {AgentService,type AgentCommand} from './agents'
import type {Library} from './library'
const LIMIT=16*1024*1024
export function startAgentServer(path:string,library:()=>Library):Promise<{server:Server;close:()=>Promise<void>}>{
 assertTestPath(path)
 return new Promise((resolve,reject)=>{
  const server=createServer(socket=>{
   socket.setTimeout(30000,()=>socket.destroy())
   let size=0,parts:Buffer[]=[],handled=false
   socket.on('error',()=>socket.destroy())
   socket.on('data',raw=>{const chunk=Buffer.isBuffer(raw)?raw:Buffer.from(raw);
    if(handled)return
    size+=chunk.length;if(size>LIMIT){socket.end(JSON.stringify({ok:false,error:'Request too large'})+'\n');handled=true;return}
    parts.push(chunk);if(chunk.includes(10)){
     handled=true
     try{const raw=Buffer.concat(parts).toString('utf8'),line=raw.slice(0,raw.indexOf('\n')),v=JSON.parse(line);const value=new AgentService(library()).dispatch(v.token,v.command);socket.end(JSON.stringify({ok:true,value})+'\n')}
     catch(e){socket.end(JSON.stringify({ok:false,error:e instanceof Error?e.message:'Invalid request'})+'\n')}
    }
   })
  })
  // Never remove an existing socket: another live host may own it.
  server.once('error',reject)
  server.listen(path,()=>{try{chmodSync(path,0o600);server.removeListener('error',reject);server.on('error',()=>{});resolve({server,close:()=>new Promise<void>((done,fail)=>server.close(e=>{if(e)fail(e);else{try{if(lstatSync(path).isSocket())unlinkSync(path)}catch{}done()}}))})}catch(e){server.close();reject(e)}})
 })
}
export function agentCall(path:string,token:string,command:AgentCommand):Promise<unknown>{
 assertTestPath(path)
 return new Promise((resolve,reject)=>{
  const socket=createConnection(path),parts:Buffer[]=[];let size=0,done=false
  socket.setTimeout(30000,()=>socket.destroy(new Error('Agent host timed out')))
  socket.once('error',reject)
  socket.once('connect',()=>socket.write(JSON.stringify({token,command})+'\n'))
  socket.on('data',raw=>{const chunk=Buffer.isBuffer(raw)?raw:Buffer.from(raw);size+=chunk.length;if(size>LIMIT*4){socket.destroy(new Error('Response too large'));return}parts.push(chunk)})
  socket.once('end',()=>{try{const r=JSON.parse(Buffer.concat(parts).toString('utf8'));done=true;if(!r.ok)reject(new Error(r.error));else resolve(r.value)}catch(e){reject(e)}})
  socket.once('close',()=>{if(!done)reject(new Error('Agent host disconnected; retry the same request ID'))})
 })
}
