import {test,expect} from 'vitest'
import {openLibrary} from '../src/core/library'
import {interpretPaste,validatePortable,layoutPositions} from '../src/core/portable'
import {textDocument} from '../src/core/types'
test('extensions survive separate workspace copies without leaking into another export',()=>{
 const l=openLibrary(':memory:');try{
  const a=l.createWorkspace('Canvas','A'),b=l.createWorkspace('Universe','B')
  const one=interpretPaste('One').document,two=interpretPaste('Two').document
  one.extensions={example:{value:'ONE'}};two.extensions={example:{value:'TWO'}}
  l.importPortable(a.id,one,{x:0,y:0},'freeform');l.importPortable(b.id,two,{x:0,y:0},'freeform')
  expect(l.exportPortable({workspaceIds:[a.id],outside:'preserve'}).extensions).toEqual(one.extensions)
  expect(l.exportPortable({workspaceIds:[b.id],outside:'preserve'}).extensions).toEqual(two.extensions)
  const all=l.exportPortable({workspaceIds:[a.id,b.id],outside:'preserve'}),r=l.importPortable(null,all,{x:200,y:200},'freeform')
  expect(l.exportPortable({workspaceIds:[r.workspaceIds[0]],outside:'preserve'}).extensions).toEqual(one.extensions)
  expect(l.exportPortable({workspaceIds:[r.workspaceIds[1]],outside:'preserve'}).extensions).toEqual(two.extensions)
 }finally{l.close()}
})
test('outside records need an endpoint in the exported graph and cannot claim an arbitrary record',()=>{
 const p=interpretPaste('hello').document
 p.outsideRefs.push({from:'unrelated',to:'unrelated2',kind:'edge'})
 expect(()=>validatePortable(p)).toThrow(/outside/i)
})
test('mind map and clustered layouts are distinct and deterministically avoid overlap',()=>{
 const nodes=Array.from({length:5},(_,i)=>({id:String(i),width:120,height:80}))
 const edges=[{fromId:'0',toId:'1'},{fromId:'0',toId:'2'},{fromId:'3',toId:'4'}]
 const modes=['hierarchical','mind map','clustered','grid'] as const
 const plans=modes.map(mode=>layoutPositions(nodes,edges,[],{x:0,y:0},mode))
 expect(new Set(plans.map(p=>JSON.stringify(p))).size).toBe(4)
 for(const p of plans)for(const a of nodes)for(const b of nodes)if(a.id<b.id)expect(p[a.id].x+a.width<=p[b.id].x||p[b.id].x+b.width<=p[a.id].x||p[a.id].y+a.height<=p[b.id].y||p[b.id].y+b.height<=p[a.id].y).toBe(true)
})
