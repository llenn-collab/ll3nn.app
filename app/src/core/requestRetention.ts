import type Database from 'better-sqlite3'
import type {AgentRequest} from './agents'

export function redactRequest(r:AgentRequest):AgentRequest{
 return {...r,changes:r.changes.map(c=>c.status==='rejected'
  ?{id:c.id,operation:c.operation,dependencies:c.dependencies,status:c.status}:c)}
}

// Only run against the writer or a disposable restore copy, never a backup source.
export function sanitizeRequests(db:Database.Database){
 db.transaction(()=>{
  if(db.prepare("SELECT 1 FROM sqlite_master WHERE name='agent_requests'").get()){
   const save=db.prepare('UPDATE agent_requests SET body=? WHERE id=?')
   for(const row of db.prepare("SELECT id,body FROM agent_requests WHERE instr(body,'rejected')>0").all() as {id:string;body:string}[]){
    const body=JSON.stringify(redactRequest(JSON.parse(row.body)))
    if(body!==row.body)save.run(body,row.id)
   }
  }
  if(db.prepare("SELECT 1 FROM sqlite_master WHERE name='proposals'").get()){
   db.exec(`INSERT OR REPLACE INTO metadata(key,value)
     SELECT 'rejectedPush:'||id,CAST(json_array_length(changes) AS TEXT)
     FROM proposals WHERE status='rejected' AND json_array_length(changes)>0;
     UPDATE proposals SET changes='[]' WHERE status='rejected' AND changes!='[]'`)
  }
 })()
}
