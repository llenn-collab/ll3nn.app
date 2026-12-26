import {describe,expect,it} from 'vitest'
import {applyTextWidthAction,defaultSizingPreferences,detectTextContext,estimateWrappedHeight,fitToTextWidth,planTextWidth,readabilityWidth,type SizingBox} from '../src/core/textSizing'

const box=(id:string,x:number,y:number,width:number,mode:'auto'|'manual'='auto',height=50):SizingBox=>({id,x,y,width,height,widthMode:mode,locked:false})
const plan=(target:SizingBox,peers:SizingBox[],intrinsicWidth:number,extra:Partial<Parameters<typeof planTextWidth>[0]>={})=>planTextWidth({box:target,peers,intrinsicWidth,...extra})

describe('context-aware prose sizing (#19)',()=>{
  it('never applies a fixed 520-unit or universal width cap',()=>{
    const wide=plan(box('a',0,0,300),[],1240)
    expect(wide.width).toBe(1240)
    expect(wide.source).toBe('intrinsic')
    const fit=fitToTextWidth(1240,180)
    expect(fit).toBe(1240)
    expect(readabilityWidth(150,400)).toBe(436)
  })
  it('inherits an established visual column and prefers a manual neighbour',()=>{
    const target=box('a',0,0,300)
    const peers=[box('b',0,63,500,'manual'),box('c',0,126,520,'auto')]
    const context=detectTextContext(target,peers)
    expect(context.kind).toBe('column')
    expect(context.column).toEqual(['a','b','c'])
    const sized=plan(target,peers,300)
    expect(sized).toMatchObject({width:500,source:'column-manual',mode:'auto'})
    const noManual=plan(target,[box('c',0,63,520,'auto')],300)
    expect(noManual).toMatchObject({width:520,source:'column'})
  })
  it('keeps manual widths and their precedence without implicit synchronisation',()=>{
    const manual=box('a',0,0,333,'manual')
    expect(plan(manual,[box('b',0,63,500,'manual')],900)).toMatchObject({width:333,mode:'manual',source:'manual'})
    expect(plan(manual,[box('b',0,63,500,'manual')],900).candidates).toEqual([])
    const disabled=plan(box('a',0,0,300),[],800,{preferences:{autoTextWidth:false}})
    expect(disabled).toMatchObject({width:300,mode:'manual'})
    const structured=plan(box('a',0,0,300),[],800,{structured:true})
    expect(structured).toMatchObject({width:300,mode:'manual'})
  })
  it('detects a contiguous visual row and treats row height as a soft preference',()=>{
    const target=box('a',0,0,100)
    const peers=[box('b',113,0,240,'auto'),box('c',366,0,240,'auto')]
    expect(detectTextContext(target,peers)).toMatchObject({kind:'row',row:['a','b','c']})
    const sized=plan(target,peers,300,{rowHeight:60})
    expect(sized).toMatchObject({width:240,source:'row-height'})
  })
  it('recalculates when moved into a new context and stays stable when re-planned',()=>{
    const target=box('a',0,0,300)
    const first=plan(target,[box('b',0,63,640,'manual')],300)
    expect(first.width).toBe(640)
    const moved=plan(box('a',700,0,300),[],300)
    expect(moved.width).toBe(300)
    const again=plan({...target,width:first.width},[box('b',0,63,640,'manual')],300)
    expect(again.width).toBe(first.width)
  })
  it('Fit to text restores persistent auto mode and Resize text box keeps the manual width',()=>{
    const target=box('a',0,0,400,'manual')
    const fit=applyTextWidthAction({box:target,peers:[box('b',0,63,640,'manual')],intrinsicWidth:300},'fit-to-text')
    expect(fit).toMatchObject({width:640,mode:'auto',source:'column-manual'})
    const manual=applyTextWidthAction({box:box('a',0,0,300),peers:[],intrinsicWidth:900},'resize-text',450)
    expect(manual).toMatchObject({width:450,mode:'manual',source:'manual'})
    expect(defaultSizingPreferences).toMatchObject({autoTextWidth:true,columnWidthInheritance:true,rowHeightAdaptation:true,manualWidthPrecedence:true,readabilityOptimization:true})
  })
  it('estimates wrapped height monotonically for row-height decisions',()=>{
    const text='a'.repeat(300)
    expect(estimateWrappedHeight(text,200,14)).toBeGreaterThan(estimateWrappedHeight(text,600,14))
    expect(estimateWrappedHeight('line\nline',300,14)).toBeGreaterThan(0)
    expect(estimateWrappedHeight('x',0,14)).toBe(0)
  })
})
