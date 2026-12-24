// Local, bounded diagnostic event codes only: no stack, content, path, identifiers or tokens.
import {appendFileSync,existsSync,renameSync,statSync} from 'node:fs'
import {join} from 'node:path'
import {assertTestPath} from './testIsolation'
const events=['renderer-error','renderer-unhandled-rejection','renderer-gone','main-error'] as const
export type DiagnosticEvent=typeof events[number]
export function recordDiagnostic(directory:string,event:unknown):boolean{
 if(typeof event!=='string'||!events.includes(event as DiagnosticEvent))return false
 try{
  const file=join(directory,'diagnostics.jsonl'),previous=join(directory,'diagnostics.previous.jsonl')
  assertTestPath(file);assertTestPath(previous)
  if(existsSync(file)&&statSync(file).size>=128*1024)renameSync(file,previous)
  appendFileSync(file,JSON.stringify({event,time:new Date().toISOString()})+'\n',{mode:0o600})
  return true
 }catch{return false}
}
