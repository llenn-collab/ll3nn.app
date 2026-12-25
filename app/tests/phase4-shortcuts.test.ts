import {test,expect} from 'vitest'
import {defaultShortcuts,updateShortcuts,matchShortcut} from '../src/core/shortcuts'
import {openLibrary} from '../src/core/library'
import {execute} from '../src/core/commands'
test('shortcut reassignment is persistent and rejects collisions and native editing shortcuts',()=>{
 const l=openLibrary(':memory:')
 try{
  const p=execute(l,{type:'uiSettings'})
  expect(p.detailsOpen).toBe(false);expect(p.detailsWidth).toBe(280)
  expect(p.shortcuts).toEqual(defaultShortcuts)
  expect(()=>updateShortcuts(p.shortcuts,{search:'Mod+Z'})).toThrow(/conflict/i)
  expect(()=>updateShortcuts(p.shortcuts,{search:'Mod+C'})).toThrow(/reserved/i)
  expect(()=>updateShortcuts(p.shortcuts,{search:'K'})).toThrow(/modifier/i)
  const s=execute(l,{type:'setUISettings',patch:{canvasPanel:'details',detailsWidth:380,shortcuts:{...p.shortcuts,search:'Mod+Shift+K'}}})
  expect(s.detailsWidth).toBe(380);expect(s.detailsOpen).toBe(true)
  expect(execute(l,{type:'uiSettings'}).shortcuts.search).toBe('Mod+Shift+K')
  expect(matchShortcut({key:'k',metaKey:true,ctrlKey:false,altKey:false,shiftKey:true},s.shortcuts.search)).toBe(true)
  expect(matchShortcut({key:'k',metaKey:true,ctrlKey:false,altKey:false,shiftKey:false},s.shortcuts.search)).toBe(false)
 }finally{l.close()}
})
