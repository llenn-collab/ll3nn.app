import { expect, test } from 'vitest'
import { toWorld, zoomAt, canvasFitViewport } from '../src/ui/camera'
test('world placement is invariant under viewport offsets and pointer zoom', () => {
  const camera={x:35,y:-70,scale:1.4}
  const p={x:200,y:150}, bounds={left:256,top:52}
  const before=toWorld({x:p.x+bounds.left,y:p.y+bounds.top},bounds,camera)
  const zoom=zoomAt(camera,p,2.3)
  expect(toWorld({x:p.x+bounds.left,y:p.y+bounds.top},bounds,zoom)).toEqual(expect.objectContaining({x:expect.closeTo(before.x),y:expect.closeTo(before.y)}))
  expect(toWorld({x:p.x+48,y:p.y+52},{left:48,top:52},camera)).toEqual(before)
})

test('fit leaves room for the open details card but uses full width on very narrow canvases',()=>{
 expect(canvasFitViewport({w:1000,h:600},640)).toEqual({w:628,h:600})
 expect(canvasFitViewport({w:1000,h:600},null)).toEqual({w:1000,h:600})
 expect(canvasFitViewport({w:340,h:600},30)).toEqual({w:340,h:600})
})
