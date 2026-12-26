import {seedLegacyGeometry} from './helpers/legacyGeometry'
import {expect,it} from 'vitest'
import {openLibrary} from '../src/core/library'
import {execute} from '../src/core/commands'
import {estimatePortableHeight} from '../src/core/portable'
import {textDocument} from '../src/core/types'

it('retains collective endpoints through collective movement, history and portable round trip',()=>{
 const l=openLibrary(':memory:')
 try{
  const w=l.createWorkspace('Canvas','Wayfinder integration')
  const [a,b,c]=seedLegacyGeometry(l,()=>[l.add(w.id,{x:0,y:0,width:100},textDocument('a')),l.add(w.id,{x:117,y:0,width:100},textDocument('b')),l.add(w.id,{x:430,y:0,width:100},textDocument('c'))])
  const group=l.group([a.id,b.id])[0].groupId!
  l.connect(group,c.id,'context','group')
  const before=l.readWorkspace(w.id)
  l.transformSelection([a.id,b.id],{x:a.x,y:a.y},{x:21,y:-13},1)
  const after=l.readWorkspace(w.id)
  expect(after.connections).toEqual(before.connections)
  l.undo(w.id);expect(l.readWorkspace(w.id)).toEqual(before)
  l.redo(w.id);expect(l.readWorkspace(w.id)).toEqual(after)
  const pkg=l.exportPortable({workspaceIds:[w.id],outside:'preserve'})
  const imported=l.importPortable(null,pkg,{x:0,y:0},'freeform')
  const view=l.readWorkspace(imported.workspaceIds[0])
  expect(view.connections).toEqual([expect.objectContaining({fromKind:'group',fromId:view.placements.find(p=>p.groupId)!.groupId,explanation:'context'})])
 }finally{l.close()}
})
