// Formulas and endpoints from T3 upstream appearanceContrast.ts and appInit.tsx,
// revision 18421f79778091a5a90979202406b6a73e8a416b (MIT).
export function applyAppearance(root:HTMLElement,contrast:number,glassOpacity:number){
 root.style.setProperty('--appearance-contrast-base',Math.min(contrast,100)+'%')
 root.style.setProperty('--appearance-contrast-boost',Math.max(contrast-100,0)+'%')
 root.style.setProperty('--appearance-contrast-border-boost',Math.max(contrast-100,0)/4+'%')
 root.style.setProperty('--glass-opacity',glassOpacity+'%')
 if(glassOpacity===100){
  root.style.setProperty('--glass-blur','0px')
  root.style.setProperty('--glass-backdrop-filter','none')
 }else{
  root.style.removeProperty('--glass-blur')
  root.style.removeProperty('--glass-backdrop-filter')
 }
}
