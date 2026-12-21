import {test,expect} from 'vitest'
import {openLibrary} from '../src/core/library'
const g={x:0,y:0,width:200}
const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+X5ZkAAAAASUVORK5CYII=','base64')
test('local originals deduplicate by bytes; crops remain local; history survives bin clearing',()=>{
 const l=openLibrary(':memory:'),a=l.createWorkspace('Universe','A'),b=l.createWorkspace('Canvas','B')
 const p=l.importImage(a.id,g,png,'image/png'),q=l.importImage(b.id,g,png,'image/png')
 expect(p.itemId).not.toBe(q.itemId);expect(p.mediaHash).toBe(q.mediaHash)
 expect(l.storage().originalBytes).toBe(png.length)
 l.crop(p.id,{x:0,y:0,w:.5,h:1});expect(l.placement(q.id).crop).toBeNull()
 const c=l.commitWorkspace(a.id,'image');l.trash([p.id]);l.clearBin(a.id);l.trash([q.id]);l.clearBin(b.id)
 expect(l.storage().historyOnlyBytes).toBe(png.length);expect(l.media(l.readCommit(c.id).placements[0].mediaHash!)?.bytes).toEqual(png)
 l.close()
})
test('references remain references until explicit offline storage, historical references unchanged',()=>{
 const l=openLibrary(':memory:'),a=l.createWorkspace('Canvas','A')
 const p=l.addReference(a.id,g,'https://example.com/photo.png','image')
 const c=l.commitWorkspace(a.id,'web');expect(p.mediaHash).toBeNull()
 l.keepOffline(p.id,png,'image/png');expect(l.placement(p.id).mediaHash).not.toBeNull()
 expect(l.readCommit(c.id).placements[0].mediaHash).toBeNull();expect(l.readCommit(c.id).placements[0].url).toBe(p.url)
 expect(()=>l.addReference(a.id,g,'file:///secret','link')).toThrow()
 expect(()=>l.importImage(a.id,g,Buffer.from('fake'),'image/png')).toThrow()
 l.close()
})
