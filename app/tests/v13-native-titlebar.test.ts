import {expect,test} from 'vitest'
import {nativeTitlebarControlsInset,nativeTitlebarTrafficLights} from '../src/core/titlebarGeometry'

test('native titlebar matches measured pinned T3 point positions at both reference zooms',()=>{
 // Native reference 2× PNG: red left 32, top 38 @100%; top 44 @110%.
 expect(nativeTitlebarTrafficLights(100)).toEqual({x:16,y:19})
 expect(nativeTitlebarTrafficLights(110)).toEqual({x:16,y:22})
})
test('sidebar titlebar inset remains physically fixed during interface zoom',()=>{
 expect(nativeTitlebarControlsInset(100)).toBe(90)
 expect(nativeTitlebarControlsInset(110)*1.1).toBeCloseTo(90,8)
})
