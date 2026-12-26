import {describe,it,expect} from 'vitest'
import {Library} from '../src/core/library'
import {textDocument} from '../src/core/types'
const g={x:0,y:0,width:260}
describe('release C reliability',()=>{
 it('replays a capture only once and refuses another library session',()=>{
  const l=new Library(':memory:'),w=l.createWorkspace('Canvas','A')
  const entries=[{kind:'text' as const,content:textDocument('one')},{kind:'text' as const,content:textDocument('two')}]
  const a=l.captureBatch(w.id,g,entries,'batch-1',l.sessionId)
  expect(l.captureBatch(w.id,g,entries,'batch-1',l.sessionId).map(p=>p.id)).toEqual(a.map(p=>p.id))
  expect(l.readWorkspace(w.id).placements).toHaveLength(2)
  expect(()=>l.captureBatch(w.id,g,entries,'batch-2','wrong')).toThrow()
  l.undo(w.id);expect(l.readWorkspace(w.id).placements).toHaveLength(0);l.close()
 })
 it('rolls back an invalid batch and rejects a stale text save',()=>{
  const l=new Library(':memory:'),w=l.createWorkspace('Canvas','A')
  expect(()=>l.captureBatch(w.id,g,[{kind:'text',content:textDocument('valid')},{kind:'link',url:'file:///secret'}],'batch',l.sessionId)).toThrow()
  expect(l.readWorkspace(w.id).placements).toHaveLength(0)
  const p=l.add(w.id,g,textDocument('original'))
  l.edit(p.id,textDocument('newer'),false,p.revisionId)
  expect(()=>l.edit(p.id,textDocument('stale'),false,p.revisionId)).toThrow()
  expect(l.placement(p.id).content).toEqual(textDocument('newer'));l.close()
 })
 it('nudges a group once and undoes in one step',()=>{
  const l=new Library(':memory:'),w=l.createWorkspace('Canvas','A')
  const a=l.add(w.id,g),b=l.add(w.id,{...g,x:294})
  l.group([a.id,b.id]);l.arrangeSelection([a.id,b.id],'nudge',10,5)
  expect(l.placement(a.id).x).toBe(10);expect(l.placement(b.id).x).toBe(304)
  l.undo(w.id);expect(l.placement(a.id).x).toBe(0);expect(l.placement(b.id).x).toBe(294)
  l.flags([b.id],{locked:true});expect(()=>l.arrangeSelection([a.id],'nudge',1,0)).toThrow();l.close()
 })
})

import {execute} from '../src/core/commands'
import {fitCamera} from '../src/ui/camera'
it('persists camera and navigation without modifying authored serial; rejects stale session',()=>{
 const l=new Library(':memory:'),a=l.createWorkspace('Universe','A'),b=l.createWorkspace('Canvas','B')
 const serial=l.getSetting('changeSerial',0)
 execute(l,{type:'setCamera',id:a.id,camera:{x:24,y:52,scale:.5},session:l.sessionId})
 expect(execute(l,{type:'cameraState'})[a.id]).toEqual({x:24,y:52,scale:.5})
 execute(l,{type:'activeWorkspace',id:a.id});execute(l,{type:'activeWorkspace',id:b.id})
 execute(l,{type:'pinWorkspace',id:a.id})
 expect(execute(l,{type:'navigation'})).toEqual({recent:[b.id,a.id],pinned:[a.id],projects:[],membership:{},settled:[],visitedAt:{[a.id]:expect.any(Number),[b.id]:expect.any(Number)}})
 expect(l.getSetting('changeSerial',0)).toBe(serial)
 expect(()=>execute(l,{type:'setCamera',id:a.id,camera:{x:0,y:0,scale:1},session:'old'})).toThrow()
 expect(fitCamera([{x:0,y:0,width:200,height:100}],{w:500,h:500})).toEqual({x:50,y:150,scale:2})
 l.close()
})
it('search reaches beyond 100 and cached corpus updates on change',()=>{
 const l=new Library(':memory:'),a=l.createWorkspace('Canvas','A')
 // Search corpus deliberately shares a position; spacing is not the subject.
 l.setSetting('uiSettings',{fibonacciSpacing:false})
 for(let i=0;i<105;i++)l.add(a.id,g,textDocument('needle'))
 expect(l.search('needle')).toHaveLength(105)
 const p=l.readWorkspace(a.id).placements[104];l.edit(p.id,textDocument('different'))
 expect(l.search('needle')).toHaveLength(104);expect(l.search('different')).toHaveLength(1);l.close()
})
it('repair requires exact original and preserves placement identity',()=>{
 const l=new Library(':memory:'),a=l.createWorkspace('Canvas','A')
 const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+X5ZkAAAAASUVORK5CYII=','base64')
 const p=l.importImage(a.id,g,png,'image/png')
 l.db.prepare('DELETE FROM originals WHERE hash=?').run(p.mediaHash)
 expect(()=>l.repairOriginal(p.id,Buffer.from('wrong'),'image/png',l.sessionId)).toThrow()
 expect(l.repairOriginal(p.id,png,'image/png',l.sessionId)).toEqual(p)
 expect(l.media(p.mediaHash!)?.bytes).toEqual(png);l.close()
})
