import {expect,test} from 'vitest'
import {nativeTitlebarControlsInset,nativeTitlebarTrafficLights} from '../src/core/titlebarGeometry'

test('compact titlebar centers native traffic lights at supported zooms',()=>{
 // Approved 40 CSS px header, native button diameter 14 points.
 expect(nativeTitlebarTrafficLights(100)).toEqual({x:16,y:13})
 expect(nativeTitlebarTrafficLights(110)).toEqual({x:16,y:15})
 expect(nativeTitlebarTrafficLights(75)).toEqual({x:16,y:8})
 expect(nativeTitlebarTrafficLights(125)).toEqual({x:16,y:18})
 expect(nativeTitlebarTrafficLights(150)).toEqual({x:16,y:23})
})
test('sidebar titlebar inset remains physically fixed during interface zoom',()=>{
 expect(nativeTitlebarControlsInset(100)).toBe(90)
 expect(nativeTitlebarControlsInset(110)*1.1).toBeCloseTo(90,8)
})
