export type Point={x:number;y:number}
export type Camera=Point & {scale:number}
export function toWorld(point:Point,bounds:{left:number;top:number},camera:Camera):Point {
  return {x:(point.x-bounds.left-camera.x)/camera.scale,y:(point.y-bounds.top-camera.y)/camera.scale}
}
export function scrubZoom(camera:Camera,anchor:Point,dx:number):Camera {
  return zoomAt(camera,anchor,camera.scale*2**(dx/180))
}
export function zoomAt(camera:Camera,point:Point,scale:number):Camera {
  scale=Math.max(0.1,Math.min(4,scale))
  const ratio=scale/camera.scale
  return {x:point.x-(point.x-camera.x)*ratio,y:point.y-(point.y-camera.y)*ratio,scale}
}

export function fitCamera(rects:{x:number;y:number;width:number;height:number}[],size:{w:number;h:number}):Camera {
 if(!rects.length)return {x:size.w/2,y:size.h/2,scale:1}
 const x=Math.min(...rects.map(r=>r.x)),y=Math.min(...rects.map(r=>r.y)),right=Math.max(...rects.map(r=>r.x+r.width)),bottom=Math.max(...rects.map(r=>r.y+r.height))
 const scale=Math.max(.1,Math.min(4,(size.w-100)/Math.max(1,right-x),(size.h-100)/Math.max(1,bottom-y)))
 return {x:size.w/2-(x+right)/2*scale,y:size.h/2-(y+bottom)/2*scale,scale}
}

// Keep the same world point under the viewport center as chrome/window dimensions change.
export function recenterCamera(camera:Camera,before:{w:number;h:number},after:{w:number;h:number}):Camera{
 return {...camera,x:camera.x+(after.w-before.w)/2,y:camera.y+(after.h-before.h)/2}
}

// The floating Details card does not resize the canvas. Fit and center tools
// target the unobstructed area when that area is wide enough to be useful.
export function canvasFitViewport(size:{w:number;h:number},cardLeft:number|null){
 const available=cardLeft===null?size.w:Math.min(size.w,Math.max(0,cardLeft-12))
 return {w:available>=180?available:size.w,h:size.h}
}
