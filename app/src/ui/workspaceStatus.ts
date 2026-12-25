import type {Workspace} from '../core/types'
import type {Proposal} from '../core/review'
import type {AgentRequest} from '../core/agents'
export type WorkspaceStatus={kind:'input'|'working'|'waiting'|'done'|'woke'|'snoozed'|'idle';since?:number;count?:number}
export function workspaceStatus(w:Workspace,activeId:string|null,settled:readonly string[],visitedAt:Record<string,number>,proposals:readonly Proposal[],agents:readonly AgentRequest[],snoozedUntil:Record<string,number>={},now=Date.now()):WorkspaceStatus{
 const incoming=proposals.filter(p=>p.toWorkspaceId===w.id&&p.status==='pending'&&!p.paused)
 const outgoing=proposals.filter(p=>p.fromWorkspaceId===w.id&&p.status==='pending'&&!p.paused)
 const agentIncoming=agents.filter(r=>r.workspaceId===w.id&&r.status==='pending')
 const count=incoming.length+agentIncoming.length
 if(count)return {kind:'input',count}
 if(settled.includes(w.id))return {kind:'done'}
 if(w.id===activeId&&w.kind==='Canvas')return {kind:'working',since:visitedAt[w.id]??w.createdAt}
 if(outgoing.length)return {kind:'waiting',since:Math.min(...outgoing.map(p=>p.createdAt)),count:outgoing.length}
 const resolved=Math.max(0,...proposals.filter(p=>p.toWorkspaceId===w.id&&p.status==='accepted').map(p=>p.resolvedAt??0),...agents.filter(r=>r.workspaceId===w.id&&r.status==='resolved'&&r.changes.some(c=>c.status==='accepted')).map(r=>r.updatedAt))
 if(snoozedUntil[w.id])return {kind:snoozedUntil[w.id]<=now?'woke':'snoozed'}
 if(w.id!==activeId&&resolved>(visitedAt[w.id]??w.createdAt))return {kind:'done',since:resolved}
 return {kind:'idle',since:visitedAt[w.id]??w.createdAt}
}
export function elapsedLabel(since:number|undefined,now=Date.now()){
 if(!since)return ''
 const m=Math.max(0,Math.floor((now-since)/60000))
 return m<1?'now':m<60?m+'m':m<1440?Math.floor(m/60)+'h':Math.floor(m/1440)+'d'
}
