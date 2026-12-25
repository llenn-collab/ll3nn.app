/** Window chrome geometry verified against native T3 5c1c0bc5c98a (macOS, 2× backing scale).
 * App zoom is a CSS interface preference in ll3nn, not webContents zoom. Native points stay
 * independent of the canvas camera and of renderer pixel density.
 */
const HEADER_HEIGHT=52,MACOS_BUTTON_RADIUS=7,MACOS_CONTROLS_INSET=90
export const nativeTitlebarControlsInset=(zoomPercent:number)=>MACOS_CONTROLS_INSET*100/zoomPercent
export const nativeTitlebarTrafficLights=(zoomPercent:number)=>({x:16,y:Math.round(HEADER_HEIGHT*zoomPercent/200-MACOS_BUTTON_RADIUS)})
