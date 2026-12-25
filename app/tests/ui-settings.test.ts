import {test,expect} from 'vitest'
import {openLibrary} from '../src/core/library'
import {execute,defaultUISettings} from '../src/core/commands'
test('interface settings are library local, validated and preserve unrelated fields',()=>{
 const a=openLibrary(':memory:'),b=openLibrary(':memory:')
 expect(execute(a,{type:'uiSettings'})).toEqual(defaultUISettings)
 execute(a,{type:'setUISettings',patch:{sidebarWidth:999,grid:0,fontSize:18,folded:{Universe:true,Canvas:false}}})
 expect(execute(a,{type:'uiSettings'})).toMatchObject({sidebarWidth:420,grid:0,fontSize:18,folded:{Universe:true,Canvas:false}})
 execute(a,{type:'setUISettings',patch:{canvasPanel:'neither',fontSize:NaN}})
 expect(execute(a,{type:'uiSettings'})).toMatchObject({sidebarWidth:420,collapsed:true,fontSize:18})
 expect(execute(b,{type:'uiSettings'})).toEqual(defaultUISettings)
 a.close();b.close()
})
