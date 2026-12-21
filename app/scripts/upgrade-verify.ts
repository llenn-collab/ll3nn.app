import {openLibrary} from '../src/core/library'
import {backup,restore,verifyLibrary} from '../src/core/backup'
import {textDocument} from '../src/core/types'
import {mkdirSync} from 'node:fs'
import {join} from 'node:path'
import assert from 'node:assert/strict'
const root=process.argv[2]
const l=openLibrary(join(root,'c-journey/library.sqlite'))
const ws=l.listWorkspaces(),a=ws.find(w=>w.name==='Psychology')!,b=ws.find(w=>w.name==='Video')!
assert.equal(l.readWorkspace(a.id).placements.length,1);assert.equal(l.readWorkspace(b.id).placements.length,2)
const source=l.readWorkspace(a.id).placements[0],reused=l.readWorkspace(b.id).placements.find(p=>p.originId===source.id)!
assert.equal(source.revisionId,reused.revisionId)
assert(l.getSetting<Record<string,unknown>>('cameras',{})[b.id])
const c=l.createWorkspace('Canvas','Third'),d=l.createWorkspace('Canvas','Fourth')
l.edit(source.id,textDocument('Updated wording'))
const sent=l.push([source.id],[b.id,c.id,d.id])
const r=l.review(sent[1].id);l.accept(sent[1].id,r.token)
const earlier=l.readWorkspace(c.id).placements[0];l.edit(source.id,textDocument('Next wording'));l.updatePush(sent.map(p=>p.id))
assert.equal(l.readWorkspace(c.id).placements[0].revisionId,earlier.revisionId)
const last=l.review(sent[2].id);l.accept(last.proposal.id,last.token);assert(l.undo(d.id))
mkdirSync(join(root,'c-journey/backups'),{recursive:true})
const file=backup(l,join(root,'c-journey/backups')),destination=join(root,'c-journey/restored.sqlite')
const summary=restore(file,destination),reopened=openLibrary(destination)
for(const w of l.listWorkspaces())assert.deepEqual(reopened.readWorkspace(w.id),l.readWorkspace(w.id))
assert.deepEqual(reopened.listProposals(a.id),l.listProposals(a.id))
reopened.close();l.close();console.log('C_REOPEN_THREE_DESTINATIONS_RESTORE_PASS',JSON.stringify(summary))
console.log('RESTORED_VERIFIED',verifyLibrary(destination))
