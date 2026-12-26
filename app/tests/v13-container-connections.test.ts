import {describe,expect,it} from 'vitest'
import Database from 'better-sqlite3'
import {mkdtempSync,rmSync} from 'node:fs'
import {openLibrary} from '../src/core/library'
import {textDocument} from '../src/core/types'
import {connectionFingerprint} from '../src/core/connectionGraph'

const setup=()=>{
  const l=openLibrary(':memory:')
  const w=l.createWorkspace('Canvas','Connections')
  const a=l.add(w.id,{x:0,y:0,width:100},textDocument('a'))
  const b=l.add(w.id,{x:113,y:0,width:100},textDocument('b'))
  const outside=l.add(w.id,{x:400,y:0,width:100},textDocument('outside'))
  return {l,w,a,b,outside}
}

describe('typed container connection endpoints (#21)',()=>{
  it('consolidates external member edges into one container endpoint atomically, preserving internal edges',()=>{
    const {l,w,a,b,outside}=setup()
    try{
      l.connect(a.id,outside.id,'first')
      l.connect(a.id,outside.id,'first')
      const second=l.connect(b.id,outside.id,'second')
      l.connect(a.id,b.id,'internal')
      const originals=l.readWorkspace(w.id).connections.filter(c=>c.toId===outside.id)
      expect(()=>l.group([a.id,b.id])).toThrow(/review/i)
      const members=l.group([a.id,b.id],[{survivorId:second.id,expected:Object.fromEntries(originals.map(c=>[c.id,connectionFingerprint(c)]))}])
      const groupId=members[0].groupId!
      expect(groupId).toBeTruthy()
      const view=l.readWorkspace(w.id)
      const external=view.connections.filter(c=>c.toId===outside.id||c.fromId===outside.id)
      const internal=view.connections.filter(c=>c.explanation==='internal')
      expect(external).toHaveLength(1)
      expect(external.every(c=>(c.fromKind??'placement')==='group'&&c.fromId===groupId)).toBe(true)
      expect(external.map(c=>c.explanation)).toEqual(['second'])
      expect(l.removedConnections(w.id).map(c=>c.explanation).sort()).toEqual(['first','first'])
      expect(internal).toHaveLength(1)
      expect(internal[0].fromId).toBe(a.id)
      // Undo restores the original member edges in one step; redo reconverges.
      l.undo(w.id)
      const undone=l.readWorkspace(w.id)
      expect(undone.connections.filter(c=>c.toId===outside.id)).toHaveLength(3)
      expect(undone.connections.some(c=>c.fromKind==='group')).toBe(false)
      l.redo(w.id)
      expect(l.readWorkspace(w.id).connections.filter(c=>(c.fromKind??'placement')==='group')).toHaveLength(1)
    }finally{l.close()}
  })
  it('asks which former member inherits a collective connection and never duplicates it',()=>{
    const {l,w,a,b,outside}=setup()
    try{
      l.connect(a.id,outside.id,'external')
      l.group([a.id,b.id])
      expect(()=>l.ungroup([a.id,b.id])).toThrow(/inherits/i)
      const members=l.ungroup([a.id,b.id],a.id)
      expect(members.map(p=>p.id).sort()).toEqual([a.id,b.id].sort())
      const view=l.readWorkspace(w.id)
      expect(view.connections).toHaveLength(1)
      expect(view.connections[0]).toMatchObject({fromId:a.id,toId:outside.id,fromKind:'placement',explanation:'external'})
      expect(view.placements.find(p=>p.id===a.id)!.groupId).toBeNull()
      expect(()=>l.ungroup([a.id,b.id],outside.id)).toThrow()
      l.undo(w.id)
      expect(l.readWorkspace(w.id).connections[0].fromKind).toBe('group')
    }finally{l.close()}
  })
  it('accepts an explicit group or section endpoint and rejects unknown or cross-workspace endpoints',()=>{
    const {l,w,a,b,outside}=setup()
    try{
      l.group([a.id,b.id])
      const groupId=l.placement(a.id).groupId!
      const edge=l.connect(groupId,outside.id,'container link','group')
      expect(edge).toMatchObject({fromId:groupId,fromKind:'group',toId:outside.id,toKind:'placement'})
      expect(()=>l.connect('missing-group',outside.id,'','group')).toThrow()
      expect(()=>l.connect('missing-section',outside.id,'','section')).toThrow()
      const section=l.createSection(w.id,'Section',{x:0,y:0,width:400,height:300},[a.id,b.id])
      const sectionEdge=l.connect(section.id,outside.id,'section link','section')
      expect(sectionEdge).toMatchObject({fromKind:'section',toKind:'placement'})
      const view=l.readWorkspace(w.id)
      expect(view.connections.some(c=>c.fromKind==='section'&&c.fromId===section.id)).toBe(true)
      const other=l.createWorkspace('Canvas','Other')
      const foreign=l.add(other.id,{x:0,y:0,width:100},textDocument('foreign'))
      expect(()=>l.connect(groupId,foreign.id,'cross','group')).toThrow(/same workspace/i)
    }finally{l.close()}
  })
  it('upgrades a version-8 connection table to typed endpoints in place',()=>{
    const dir=mkdtempSync(process.env.LL3NN_TEST_ROOT!+'/conn8-'),file=dir+'/library.sqlite'
    try{
      const first=openLibrary(file)
      const w=first.createWorkspace('Canvas','Upgrade')
      const p=first.add(w.id,{x:0,y:0,width:100},textDocument('p'))
      const q=first.add(w.id,{x:113,y:0,width:100},textDocument('q'))
      first.connect(p.id,q.id,'edge')
      first.close()
      const raw=new Database(file)
      raw.exec("DROP TRIGGER IF EXISTS authored_connections_insert; DROP TRIGGER IF EXISTS authored_connections_update; DROP TRIGGER IF EXISTS authored_connections_delete; DROP INDEX IF EXISTS connections_workspace; ALTER TABLE connections RENAME TO connections_v9; CREATE TABLE connections (id TEXT PRIMARY KEY, workspaceId TEXT NOT NULL REFERENCES workspaces(id), fromId TEXT NOT NULL, toId TEXT NOT NULL, explanation TEXT NOT NULL DEFAULT '', originId TEXT, label TEXT NOT NULL DEFAULT '', direction TEXT NOT NULL DEFAULT 'none', route TEXT NOT NULL DEFAULT 'curved', fromAnchor TEXT NOT NULL DEFAULT 'auto', toAnchor TEXT NOT NULL DEFAULT 'auto', CHECK(fromId<>toId)); INSERT INTO connections(id,workspaceId,fromId,toId,explanation,originId,label,direction,route,fromAnchor,toAnchor) SELECT id,workspaceId,fromId,toId,explanation,originId,label,direction,route,fromAnchor,toAnchor FROM connections_v9; DROP TABLE connections_v9; CREATE INDEX connections_workspace ON connections(workspaceId); ALTER TABLE removed_connections DROP COLUMN fromKind; ALTER TABLE removed_connections DROP COLUMN toKind; PRAGMA user_version=8")
      raw.close()
      const upgraded=openLibrary(file)
      expect(upgraded.db.pragma('user_version',{simple:true})).toBe(9)
      const view=upgraded.readWorkspace(w.id)
      expect(view.connections).toHaveLength(1)
      expect(view.connections[0]).toMatchObject({fromId:p.id,toId:q.id,fromKind:'placement',toKind:'placement'})
      const columns=(upgraded.db.prepare('PRAGMA table_info(removed_connections)').all() as {name:string}[]).map(c=>c.name)
      expect(columns).toEqual(expect.arrayContaining(['fromKind','toKind']))
      upgraded.close()
    }finally{rmSync(dir,{recursive:true,force:true})}
  })
  it('migrates legacy placement edges to typed placement endpoints and survives reopen',()=>{
    const {l,w,a,b,outside}=setup()
    try{
      l.connect(a.id,outside.id,'legacy')
      l.group([a.id,b.id])
      const groupId=l.placement(a.id).groupId!
      const edge=l.readWorkspace(w.id).connections.find(c=>c.fromId===groupId)!
      expect(edge).toMatchObject({fromKind:'group',toKind:'placement'})
      expect(edge.toId).toBe(outside.id)
    }finally{l.close()}
    const dir=mkdtempSync(process.env.LL3NN_TEST_ROOT!+'/conn-')
    const file=dir+'/library.sqlite'
    try{
      const first=openLibrary(file)
      const w=first.createWorkspace('Canvas','Persist')
      const p=first.add(w.id,{x:0,y:0,width:100},textDocument('p'))
      const q=first.add(w.id,{x:113,y:0,width:100},textDocument('q'))
      first.connect(p.id,q.id,'edge')
      first.close()
      const second=openLibrary(file)
      expect(second.readWorkspace(w.id).connections[0]).toMatchObject({fromId:p.id,toId:q.id,fromKind:'placement',toKind:'placement'})
      second.close()
    }finally{rmSync(dir,{recursive:true,force:true})}
  })
})
