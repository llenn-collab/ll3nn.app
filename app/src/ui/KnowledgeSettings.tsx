import {Checkbox} from './t3/checkbox'
import {SettingsSection} from './t3/SettingsSection'
import {SettingsFields} from './t3/SettingsFields'
import {Button} from './t3/button'
import {Input} from './t3/input'
import {Switch} from './t3/switch'
import {SettingSelect} from './t3/SettingSelect'
import {useEffect,useState} from 'react'
import type {Candidate} from '../core/libraryManager'
import {MaterialView} from './MaterialView'
type Status=Awaited<ReturnType<Window['ll3nn']['knowledgeStatus']>>
type Snapshots=Awaited<ReturnType<Window['ll3nn']['knowledgeSnapshots']>>
type Inspection=Awaited<ReturnType<Window['ll3nn']['inspectRestore']>>
const api=()=>window.ll3nn
export function KnowledgeSettings({onSwitch,reminders,onReminders}:{onSwitch:()=>void;reminders:boolean;onReminders:(value:boolean)=>void}){
 const [status,setStatus]=useState<Status|null>(null),[repo,setRepo]=useState(''),[verified,setVerified]=useState<Awaited<ReturnType<Window['ll3nn']['verifyKnowledgeRepo']>>|null>(null)
 const [generated,setGenerated]=useState(''),[key,setKey]=useState(''),[confirmed,setConfirmed]=useState(false),[existing,setExisting]=useState(false),[busy,setBusy]=useState(false),[message,setMessage]=useState(''),[snapshots,setSnapshots]=useState<Snapshots>([]),[candidate,setCandidate]=useState<Candidate|null>(null),[inspection,setInspection]=useState<Inspection>([]),[configure,setConfigure]=useState(false)
 const refresh=async()=>setStatus(await api().knowledgeStatus())
 useEffect(()=>{void refresh().catch(e=>setMessage(String(e)));const t=setInterval(()=>void refresh().catch(()=>{}),1500);return()=>clearInterval(t)},[])
 const act=async(fn:()=>Promise<unknown>)=>{setBusy(true);setMessage('');try{await fn();await refresh()}catch(e){setMessage(String(e))}finally{setBusy(false)}}
 const config=status?.config,latest=config?.verified
 return <SettingsSection title="Knowledge synchronisation" className="[&_[data-slot=settings-group]>label]:block [&_[data-slot=settings-group]>label]:p-3 [&_[data-slot=settings-group]>p]:p-3">
 <SettingsFields className=""><div><strong>Private knowledge repository</strong><p>{config?config.repo.account+' · '+config.repo.repository:'Not configured'}</p><p>Separate from the application source. Only Sync Now uploads encrypted knowledge.</p></div><Button variant="outline" disabled={busy} onClick={()=>{setConfigure(v=>!v);setVerified(null);setGenerated('');setKey('');setConfirmed(false)}}>{config?'Change setup…':'Configure…'}</Button></SettingsFields>
 {configure&&<><label>Private repository (owner/name)<Input nativeInput value={repo} onChange={e=>{setRepo(e.target.value);setVerified(null);setGenerated('');setKey('');setConfirmed(false)}}/></label><Button variant="outline" disabled={busy||!repo.trim()} onClick={()=>void act(async()=>{setVerified(await api().verifyKnowledgeRepo(repo.trim()))})}>Verify account and repository</Button>
 {verified&&<><p role="status">Verified private repository: {verified.account} · {verified.repository}</p><label><Checkbox checked={existing} aria-label="Recover an existing encrypted repository" onCheckedChange={checked=>{setExisting(checked);setGenerated('');setKey('');setConfirmed(false)}}/>Recover an existing encrypted repository</label>{!existing&&<Button variant="outline" disabled={busy||!!generated} onClick={()=>void act(async()=>setGenerated(await api().generateKnowledgeKey(verified.token)))}>Generate recovery key</Button>}
 {generated&&<><p>Save this recovery key independently, for example in your password manager. Losing it means the remote knowledge cannot be recovered.</p><Input nativeInput readOnly aria-label="Generated recovery key" value={generated}/></>}
 {(existing||generated)&&<><label>{existing?'Original recovery key':'Re-enter the independently saved recovery key'}<Input nativeInput type="password" autoComplete="off" value={key} onChange={e=>setKey(e.target.value.trim())}/></label><label><Checkbox checked={confirmed} aria-label="Confirm independent recovery copy" onCheckedChange={setConfirmed}/>I saved an independent recovery copy and confirmed the destination</label><Button variant="default" disabled={busy||!confirmed||key.length!==64||!existing&&key!==generated} onClick={()=>void act(async()=>{await api().configureKnowledge(verified.token,key,confirmed,existing);setKey('');setGenerated('');setVerified(null);setConfirmed(false);setConfigure(false);setSnapshots([]);setMessage(existing?'Repository verified. Inspect a snapshot before switching.':'Configuration saved. No upload performed.')})}>Confirm setup</Button></>}</>}
 </>}
 {config&&<>
 <SettingsFields className=""><div><strong>{busy?(status?.progress??'Knowledge operation in progress'):status?.pending?'Local changes pending':'Last verified snapshot is current'}</strong><p>{latest?new Date(latest.createdAt).toLocaleString()+' · '+latest.commit.slice(0,12):'No verified upload from this library'}</p>{latest&&<p>{latest.counts.workspaces} workspaces · {latest.counts.placements} placements · {latest.counts.originals} originals</p>}</div><Button variant="default" disabled={busy||!!candidate} onClick={()=>void act(async()=>{const r=await api().syncKnowledge();setMessage('Verified encrypted commit '+r.commit);setSnapshots([])})}>Sync Now</Button></SettingsFields>
 <SettingsFields className=""><div><strong>Encrypted recovery</strong><p>Fetch snapshots only on request. Inspect a separate verified library before switching.</p></div><Button variant="outline" disabled={busy||!!candidate} onClick={()=>void act(async()=>setSnapshots(await api().knowledgeSnapshots()))}>List snapshots</Button></SettingsFields>
 {snapshots.map(s=><SettingsFields className="" key={s.commit}><div><strong>{new Date(s.createdAt).toLocaleString()}</strong><p>{s.commit.slice(0,12)} · {s.counts.workspaces} workspaces · {s.counts.placements} placements · {s.counts.originals} originals</p></div><Button variant="outline" disabled={busy||!!candidate} onClick={()=>void act(async()=>{const c=await api().restoreKnowledge(s.commit);setCandidate(c);setInspection(await api().inspectRestore(c.token))})}>Inspect restore</Button></SettingsFields>)}
 {candidate&&<><h3>Verified separate restore</h3><p>{candidate.summary.workspaces} workspaces · {candidate.summary.placements} placements · {candidate.summary.originals} offline originals. Active library remains unchanged.</p>{inspection.map(w=><details key={w.id}><summary>{w.name} · {w.kind} · {w.placements.length} elements · {w.bin.length} in Trash</summary>{w.placements.slice(0,100).map(p=><div key={p.id} className="preview-card"><MaterialView placement={p} mediaLoader={hash=>api().candidateMedia(candidate.token,hash)} workspaces={inspection} onPreview={()=>{}} readonly/></div>)}</details>)}<Button variant="outline" disabled={busy} onClick={()=>void act(async()=>{await api().cancelRestore(candidate.token);setCandidate(null);setInspection([])})}>Cancel restore</Button><Button variant="default" disabled={busy} onClick={()=>void act(async()=>{await api().switchRestore(candidate.token);setCandidate(null);setInspection([]);onSwitch()})}>Switch to restored library</Button></>}
 </>}
 <SettingsFields className=""><div><strong>Sync reminders</strong><p>Reminder only. No schedule or automatic upload.</p></div><Switch aria-label="Sync reminders" checked={reminders} onCheckedChange={onReminders}/></SettingsFields>
 {(message||status?.error)&&<p role="status">{message||status?.error}</p>}
 </SettingsSection>
}
