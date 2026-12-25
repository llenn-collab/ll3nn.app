import {describe,expect,it} from 'vitest'
import {groupControl,nextFitMode,sectionGear,sectionSelectionState,resizeHandleVisible,moveHandleRemoved} from '../src/core/canvasControls'

// Wayfinder #22: one contextual control, Fit alternation, section gear and the
// removal of the move handle. These tables are what the canvas renders from.
describe('canvas control state (#22)',()=>{
  it('offers exactly one contextual Group/Ungroup control',()=>{
    expect(groupControl({selectedUnits:0,selectedGroups:[]})).toMatchObject({kind:'group',disabled:true})
    expect(groupControl({selectedUnits:1,selectedGroups:[]})).toMatchObject({kind:'group',disabled:true})
    expect(groupControl({selectedUnits:2,selectedGroups:[]})).toMatchObject({kind:'group',disabled:false})
    expect(groupControl({selectedUnits:3,selectedGroups:['g'],fullySelectedGroups:['g']})).toMatchObject({kind:'ungroup',label:'Ungroup',disabled:false})
    expect(groupControl({selectedUnits:2,selectedGroups:['g'],fullySelectedGroups:[]})).toMatchObject({kind:'group'})
    expect(groupControl({selectedUnits:2,selectedGroups:[],protectedSelection:true})).toMatchObject({disabled:true,reason:'Unlock protected material first'})
  })
  it('alternates Fit selection and Fit canvas for the same selection and restarts on a new one',()=>{
    expect(nextFitMode({selection:[],previous:null})).toBe('canvas')
    expect(nextFitMode({selection:['a'],previous:null})).toBe('selection')
    expect(nextFitMode({selection:['a'],previous:{mode:'selection',selection:['a']}})).toBe('canvas')
    expect(nextFitMode({selection:['a'],previous:{mode:'canvas',selection:['a']}})).toBe('selection')
    expect(nextFitMode({selection:['b'],previous:{mode:'canvas',selection:['a']}})).toBe('selection')
  })
  it('keeps one labelled section gear and follows locked/collapsed state',()=>{
    expect(sectionGear({collapsed:false,locked:false})).toEqual({visible:true,label:'Section settings',disabled:false})
    expect(sectionGear({collapsed:false,locked:true})).toMatchObject({visible:true,disabled:false})
    expect(sectionGear({collapsed:true,locked:false})).toMatchObject({visible:true})
    expect(sectionSelectionState({hasSelection:false,sectionLocked:false,collapsed:false})).toMatchObject({gearVisible:true,createMaterial:false,resizeVisible:true})
    expect(sectionSelectionState({hasSelection:true,sectionLocked:false,collapsed:false})).toMatchObject({createMaterial:true})
    expect(sectionSelectionState({hasSelection:true,sectionLocked:true,collapsed:false})).toMatchObject({gearVisible:true,createMaterial:false,resizeVisible:false,deleteEnabled:false})
    expect(sectionSelectionState({hasSelection:true,sectionLocked:false,collapsed:true})).toMatchObject({resizeVisible:false})
  })
  it('removes the move handle and keeps resize only for direct selection',()=>{
    expect(moveHandleRemoved).toBe(true)
    expect(resizeHandleVisible({locked:false,groupDirect:true})).toBe(true)
    expect(resizeHandleVisible({locked:true,groupDirect:true})).toBe(false)
    expect(resizeHandleVisible({locked:false,groupDirect:false})).toBe(false)
    expect(resizeHandleVisible({hideResize:true,locked:false,groupDirect:true})).toBe(false)
  })
})
