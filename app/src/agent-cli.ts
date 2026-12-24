import {version} from '../package.json'
import {readFileSync} from 'node:fs'
import {createInterface} from 'node:readline'
import {agentCall} from './core/agentTransport'
import {startAgentServer} from './core/agentTransport'
import {openLibrary} from './core/library'
import type {AgentCommand} from './core/agents'
import {agentSchemas} from './core/agentSchemas'
const [mode,path,libraryPath]=process.argv.slice(2)
const description='Usage: npm run agent -- call SOCKET < command.json | mcp SOCKET | host SOCKET LIBRARY.sqlite. Set LL3NN_AGENT_TOKEN for call/mcp. Commands: capabilities,schema,list,read,search,element,neighbors,media,export,layout,validate,submit,status,requests,revise. Host is owner-only and must be started with app closed.'
async function main(){
 if(mode==='host'&&path&&libraryPath){
  const l=openLibrary(libraryPath);try{const h=await startAgentServer(path,()=>l);const stop=async()=>{await h.close();l.close();process.exit(0)};process.once('SIGINT',()=>void stop());process.once('SIGTERM',()=>void stop());console.error('Local agent host listening')}catch(e){l.close();throw e};return
 }
 if(!path||!['call','mcp'].includes(mode??'')){console.log(description);process.exitCode=mode==='--help'?0:2;return}
 const token=process.env.LL3NN_AGENT_TOKEN;if(!token)throw new Error('LL3NN_AGENT_TOKEN is required')
 const call=(command:AgentCommand)=>agentCall(path,token,command)
 if(mode==='call'){console.log(JSON.stringify(await call(JSON.parse(readFileSync(0,'utf8'))),null,2));return}
 const rl=createInterface({input:process.stdin,crlfDelay:Infinity})
 const names=Object.keys(agentSchemas)
 for await(const line of rl){let req:any;try{req=JSON.parse(line);if(req.id===undefined)continue;let result:unknown
  if(req.method==='initialize')result={protocolVersion:'2025-03-26',capabilities:{tools:{}},serverInfo:{name:'ll3nn-local',version}}
  else if(req.method==='ping')result={}
  else if(req.method==='tools/list')result={tools:names.map(name=>({name:'ll3nn_'+name,description:'Scoped local '+name+'; submissions require owner approval.',inputSchema:agentSchemas[name as keyof typeof agentSchemas]}))}
  else if(req.method==='tools/call'){const name=String(req.params?.name??'').replace(/^ll3nn_/,'');if(!names.includes(name))throw new Error('Unknown tool');try{result={content:[{type:'text',text:JSON.stringify(await call({...req.params?.arguments,type:name} as AgentCommand))}]}}catch(e){result={content:[{type:'text',text:String(e)}],isError:true}}}
  else throw new Error('Unsupported method')
  console.log(JSON.stringify({jsonrpc:'2.0',id:req.id,result}))
 }catch(e){console.log(JSON.stringify({jsonrpc:'2.0',id:req?.id??null,error:{code:-32602,message:String(e)}}))}}
}
void main().catch(e=>{console.error(e instanceof Error?e.message:String(e));process.exitCode=1})
