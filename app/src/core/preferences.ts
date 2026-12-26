import {defaultShortcuts,updateShortcuts,type Shortcuts} from './shortcuts'
import {defaultSpacingPolicy,normalizeSpacingPolicy,type ReflowStrategy,type SpacingPolicy} from './spatialGrammar'
// Independent sizes follow Q126–147; old library settings are normalized without rewriting content.
export const interfaceSizes=[14,15,16,17,18] as const
export const canvasSizes=[12,14,16,18,20,24,28,32] as const
export const codeSizes=[12,13,14,15,16] as const
export const appZooms=[75,80,90,100,110,125,150] as const
export const gridSpacings=[12,16,24,32,48,64] as const
export type SnapMode='off'|'subtle'|'standard'|'strong'
export type CanvasPanel='sidebar'|'details'|'neither'
export type PanelOrigin='keyboard'|'pointer'
export const effectiveCanvasPanel=(saved:CanvasPanel,available:boolean):CanvasPanel=>available?saved:'sidebar'
export function activateCanvasPanel(saved:CanvasPanel,target:Exclude<CanvasPanel,'neither'>,origin:PanelOrigin,available:boolean):CanvasPanel{
 if(!available)return saved
 return saved!==target?target:origin==='pointer'?'neither':target==='sidebar'?'details':'sidebar'
}
export const clickPanelOrigin=(detail:number):PanelOrigin=>detail>0?'pointer':'keyboard'
const validCanvasPanel=(value:unknown):value is CanvasPanel=>value==='sidebar'||value==='details'||value==='neither'
// Q51–Q57: a dedicated Fibonacci section treats the sequence membership,
// minimum/maximum, contact and overlap as hard constraints, and the preferred
// gaps, reflow preset, measurement and text-sizing switches as preferences.
// There is no Option bypass (Q16) and no fixed 520 width cap (Q36).
export type UISettings={
 canvasPanel:CanvasPanel;
 sizingBaseline?:number;detailsOpen:boolean;detailsWidth:number;shortcuts:Shortcuts;sidebarWidth:number;collapsed:boolean;folded:{Universe:boolean;Canvas:boolean};grid:number;fontSize:number;
 canvasFontSize:number;codeFontSize:number;appZoom:number;gridVisible:boolean;gridSpacing:number;
 justify:boolean;reducedMotion:boolean;autoTextWidth:boolean;developerEnabled:boolean;appearanceContrast:number;glassOpacity:number;
 fibonacciSpacing:boolean;fibonacciMin:number;fibonacciMax:number;preferredGap:number;hierarchyGap:number;reflowStrategy:ReflowStrategy;showMeasurements:boolean;
 columnWidthInheritance:boolean;rowHeightAdaptation:boolean;manualWidthPrecedence:boolean;readabilityOptimization:boolean;
 snapMode:SnapMode;gridSnap:boolean;syncReminders:boolean;
}
export const defaultUISettings:UISettings={
 sizingBaseline:2,canvasPanel:'sidebar',detailsOpen:false,detailsWidth:280,shortcuts:{...defaultShortcuts},sidebarWidth:256,collapsed:false,folded:{Universe:false,Canvas:false},grid:.65,fontSize:16,
 canvasFontSize:14,codeFontSize:13,appZoom:100,gridVisible:true,gridSpacing:24,justify:true,reducedMotion:false,autoTextWidth:true,developerEnabled:false,appearanceContrast:100,glassOpacity:80,
 fibonacciSpacing:true,fibonacciMin:defaultSpacingPolicy.minGap,fibonacciMax:defaultSpacingPolicy.maxGap,preferredGap:defaultSpacingPolicy.preferredGap,hierarchyGap:defaultSpacingPolicy.hierarchyGap,
 reflowStrategy:defaultSpacingPolicy.reflowStrategy,showMeasurements:defaultSpacingPolicy.measurements,
 columnWidthInheritance:true,rowHeightAdaptation:true,manualWidthPrecedence:true,readabilityOptimization:true,
 snapMode:'subtle',gridSnap:false,syncReminders:false
}
export const spacingPolicy=(ui:Pick<UISettings,'fibonacciSpacing'|'fibonacciMin'|'fibonacciMax'|'preferredGap'|'hierarchyGap'|'reflowStrategy'|'showMeasurements'>):SpacingPolicy=>
 normalizeSpacingPolicy({enabled:ui.fibonacciSpacing,minGap:ui.fibonacciMin,maxGap:ui.fibonacciMax,preferredGap:ui.preferredGap,hierarchyGap:ui.hierarchyGap,reflowStrategy:ui.reflowStrategy,measurements:ui.showMeasurements})
const clamp=(v:unknown,fallback:number,min:number,max:number)=>typeof v==='number'&&Number.isFinite(v)?Math.max(min,Math.min(max,v)):fallback
const choice=(v:unknown,fallback:number,choices:readonly number[])=>typeof v==='number'&&choices.includes(v)?v:fallback
const bool=(v:unknown,fallback:boolean)=>typeof v==='boolean'?v:fallback
const nearest=(n:number,values:readonly number[])=>values.reduce((a,b)=>Math.abs(n-b)<Math.abs(n-a)?b:a)
const setting=(v:unknown,fallback:number)=>typeof v==='number'&&Number.isFinite(v)?v:fallback
// Section-level reset (Q51) keeps every unrelated preference intact.
export function resetFibonacciSettings(ui:UISettings):UISettings{
 return {...ui,fibonacciSpacing:defaultUISettings.fibonacciSpacing,fibonacciMin:defaultUISettings.fibonacciMin,fibonacciMax:defaultUISettings.fibonacciMax,
  preferredGap:defaultUISettings.preferredGap,hierarchyGap:defaultUISettings.hierarchyGap,reflowStrategy:defaultUISettings.reflowStrategy,
  showMeasurements:defaultUISettings.showMeasurements,autoTextWidth:defaultUISettings.autoTextWidth,columnWidthInheritance:defaultUISettings.columnWidthInheritance,
  rowHeightAdaptation:defaultUISettings.rowHeightAdaptation,manualWidthPrecedence:defaultUISettings.manualWidthPrecedence,readabilityOptimization:defaultUISettings.readabilityOptimization}
}
export function updateUISettings(old:UISettings,p:Partial<UISettings>):UISettings{
 const canvasPanel=validCanvasPanel(p.canvasPanel)?p.canvasPanel:old.canvasPanel
 const detailsOpen=canvasPanel==='details'
 const policy=normalizeSpacingPolicy({
  enabled:bool(p.fibonacciSpacing,old.fibonacciSpacing),
  minGap:setting(p.fibonacciMin,old.fibonacciMin),maxGap:setting(p.fibonacciMax,old.fibonacciMax),
  preferredGap:setting(p.preferredGap,old.preferredGap),hierarchyGap:setting(p.hierarchyGap,old.hierarchyGap),
  reflowStrategy:p.reflowStrategy&&(['adaptive','preserve-positions','preserve-spacing','compact','spacious'] as const).includes(p.reflowStrategy)?p.reflowStrategy:old.reflowStrategy,
  measurements:bool(p.showMeasurements,old.showMeasurements)
 })
 return {
  sizingBaseline:2,canvasPanel,detailsOpen,detailsWidth:clamp(p.detailsWidth,old.detailsWidth,240,480),shortcuts:p.shortcuts===undefined?old.shortcuts:updateShortcuts(old.shortcuts,p.shortcuts),
  sidebarWidth:clamp(p.sidebarWidth,old.sidebarWidth,208,420),
  collapsed:canvasPanel!=='sidebar',folded:{Universe:bool(p.folded?.Universe,old.folded.Universe),Canvas:bool(p.folded?.Canvas,old.folded.Canvas)},
  grid:clamp(p.grid,old.grid,0,1),fontSize:choice(p.fontSize,old.fontSize,interfaceSizes),
  canvasFontSize:choice(p.canvasFontSize,old.canvasFontSize,canvasSizes),codeFontSize:choice(p.codeFontSize,old.codeFontSize,codeSizes),
  appZoom:choice(p.appZoom,old.appZoom,appZooms),gridVisible:bool(p.gridVisible,old.gridVisible),gridSpacing:choice(p.gridSpacing,old.gridSpacing,gridSpacings),
  justify:bool(p.justify,old.justify),reducedMotion:bool(p.reducedMotion,old.reducedMotion),autoTextWidth:bool(p.autoTextWidth,old.autoTextWidth),developerEnabled:bool(p.developerEnabled,old.developerEnabled),appearanceContrast:Math.round(clamp(p.appearanceContrast,old.appearanceContrast,50,200)),glassOpacity:Math.round(clamp(p.glassOpacity,old.glassOpacity,40,100)),
  fibonacciSpacing:policy.enabled,fibonacciMin:policy.minGap,fibonacciMax:policy.maxGap,preferredGap:policy.preferredGap,hierarchyGap:policy.hierarchyGap,reflowStrategy:policy.reflowStrategy,showMeasurements:policy.measurements,
  columnWidthInheritance:bool(p.columnWidthInheritance,old.columnWidthInheritance),rowHeightAdaptation:bool(p.rowHeightAdaptation,old.rowHeightAdaptation),
  manualWidthPrecedence:bool(p.manualWidthPrecedence,old.manualWidthPrecedence),readabilityOptimization:bool(p.readabilityOptimization,old.readabilityOptimization),
  snapMode:p.snapMode&&(['off','subtle','standard','strong'] as const).includes(p.snapMode)?p.snapMode:old.snapMode,
  gridSnap:bool(p.gridSnap,old.gridSnap),syncReminders:bool(p.syncReminders,old.syncReminders)
 }
}
export function readUISettings(stored:Partial<UISettings>|null):UISettings{
 if(!stored||typeof stored!=='object')return defaultUISettings
 const legacy=typeof stored.fontSize==='number'&&Number.isFinite(stored.fontSize)?stored.fontSize:null
 // v0.3 used one preference for both surfaces. Retain the closest allowed size.
 const safe={...stored};if(!validCanvasPanel(safe.canvasPanel))safe.canvasPanel=stored.detailsOpen===true?'details':stored.collapsed===true?'neither':'sidebar';if(safe.shortcuts){for(const key of ['sidebar','details'] as const){if(!Object.hasOwn(safe.shortcuts,key)&&Object.values(safe.shortcuts).includes(defaultShortcuts[key]))safe.shortcuts={...safe.shortcuts,[key]:''}}}if(safe.sizingBaseline===1){Object.assign(safe,{fontSize:16,canvasFontSize:14,codeFontSize:13,appZoom:100,sidebarWidth:256,detailsWidth:280})}if(!safe.sizingBaseline){if(safe.canvasFontSize===16)safe.canvasFontSize=14;if(safe.codeFontSize===14)safe.codeFontSize=13;}
 // Legacy records: the removed Option bypass and fixed initial width are dropped,
 // while the confirmed switches default on without touching existing geometry.
 delete (safe as Record<string,unknown>).optionSpacingBypass
 delete (safe as Record<string,unknown>).initialTextWidth
 try{if(safe.shortcuts)updateShortcuts({...defaultShortcuts},safe.shortcuts)}catch{delete safe.shortcuts}
 const result=updateUISettings({...defaultUISettings,fontSize:legacy===null?16:nearest(legacy,interfaceSizes),canvasFontSize:legacy===null?14:nearest(legacy,canvasSizes)},safe)
 return result
}
