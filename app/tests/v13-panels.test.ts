import {expect,test} from 'vitest'
import {defaultUISettings,readUISettings,updateUISettings} from '../src/core/preferences'
import {defaultShortcuts} from '../src/core/shortcuts'
test.each([
 [false,false,'sidebar'],[true,false,'neither'],[true,true,'details'],[false,true,'details']
] as const)('migrates legacy collapsed=%s detailsOpen=%s to %s',(collapsed,detailsOpen,canvasPanel)=>{
 expect(readUISettings({collapsed,detailsOpen}).canvasPanel).toBe(canvasPanel)
})
test('a deliberate neither state survives persisted reads and unrelated settings changes',()=>{
 const s=updateUISettings(defaultUISettings,{canvasPanel:'neither'})
 expect(readUISettings(JSON.parse(JSON.stringify(s)))).toMatchObject({canvasPanel:'neither',collapsed:true,detailsOpen:false})
 expect(updateUISettings(s,{sidebarWidth:320})).toMatchObject({canvasPanel:'neither',sidebarWidth:320})
 expect(readUISettings({canvasPanel:'sidebar',collapsed:true,detailsOpen:true})).toMatchObject({canvasPanel:'sidebar',collapsed:false,detailsOpen:false})
})
test('new default sidebar binding does not overwrite an existing custom chord',()=>{
 const {sidebar,...old}=defaultShortcuts
 expect(readUISettings({shortcuts:{...old,focus:'Mod+B'} as unknown as typeof defaultUISettings.shortcuts}).shortcuts).toMatchObject({sidebar:'',focus:'Mod+B'})
})

import {activateCanvasPanel,effectiveCanvasPanel} from '../src/core/preferences'
test.each([
 ['sidebar','details','details','neither','details'],
 ['details','sidebar','sidebar','sidebar','neither'],
 ['neither','sidebar','details','sidebar','details'],
] as const)('exhaustive transition row for %s',(saved,keySidebar,keyDetails,ptrSidebar,ptrDetails)=>{
 expect(activateCanvasPanel(saved,'sidebar','keyboard',true)).toBe(keySidebar)
 expect(activateCanvasPanel(saved,'details','keyboard',true)).toBe(keyDetails)
 expect(activateCanvasPanel(saved,'sidebar','pointer',true)).toBe(ptrSidebar)
 expect(activateCanvasPanel(saved,'details','pointer',true)).toBe(ptrDetails)
 expect(effectiveCanvasPanel(saved,false)).toBe('sidebar')
 for(const target of ['sidebar','details'] as const)for(const origin of ['keyboard','pointer'] as const)expect(activateCanvasPanel(saved,target,origin,false)).toBe(saved)
})
