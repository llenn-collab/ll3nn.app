import {openLibrary} from '../src/core/library'
import {textDocument} from '../src/core/types'
import {writeFileSync} from 'node:fs'
const path=process.argv[2];if(!path)throw Error('fixture path required')
const l=openLibrary(path)
const a=l.createWorkspace('Universe','Psychology'),b=l.createWorkspace('Canvas','Video'),c=l.createWorkspace('Universe','Psychology'),d=l.createWorkspace('Canvas','A particularly long research workspace name for testing truncation')
const g={x:140,y:100,width:330},p=l.add(a.id,g,textDocument('Rain on the roof\nMemory is reconstructed through association.'))
const q=l.pull(p.id,b.id,g,p.revisionId)
l.edit(p.id,textDocument('Rain on the roof — source draft'))
const doc=textDocument('');doc.content=[{type:'paragraph',content:[{type:'text',text:'Notes on perception in '},{type:'workspaceReference',attrs:{targetId:a.id,targetKind:'Universe',fallback:a.name}},{type:'text',text:' and its relation to memory.'}]},{type:'paragraph',content:[{type:'text',text:'A multiline draft for spatial writing.'}]}]
l.edit(q.id,doc)
const image=l.importImage(b.id,{x:510,y:110,width:180},Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+X5ZkAAAAASUVORK5CYII=','base64'),'image/png')
l.crop(image.id,{x:0,y:0,w:.5,h:1})
l.connect(q.id,image.id,'Visual association')
const k=l.commitWorkspace(b.id,'Starting point'),fork=l.forkWorkspace(b.id,'Video experiment',k.id)
const [pr]=l.push([q.id],[a.id]);l.push([q.id],[a.id],{dependencies:{[a.id]:[pr.id]}})
const r=l.add(b.id,{x:40,y:400,width:200},textDocument('In item bin'));l.trash([r.id])
for(let i=1;i<=12;i++)l.createWorkspace(i%2?'Canvas':'Universe','Research '+String(i).padStart(2,'0'))
l.setSetting('activeWorkspace',b.id);l.setSetting('theme','dark')
writeFileSync(path+'.json',JSON.stringify(l.listWorkspaces().map(w=>({...l.readWorkspace(w.id),bin:l.bin(w.id),commits:l.listCommits(w.id),proposals:l.listProposals(w.id)})),null,2));l.close()
