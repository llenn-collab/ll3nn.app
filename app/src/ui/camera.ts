export type Point={x:number;y:number}
export type Camera=Point & {scale:number}
export function toWorld(point:Point,bounds:{left:number;top:number},camera:Camera):Point {
  return {x:(point.x-bounds.left-camera.x)/camera.scale,y:(point.y-bounds.top-camera.y)/camera.scale}
}
export function zoomAt(camera:Camera,point:Point,scale:number):Camera {
  scale=Math.max(0.1,Math.min(4,scale))
  const ratio=scale/camera.scale
  return {x:point.x-(point.x-camera.x)*ratio,y:point.y-(point.y-camera.y)*ratio,scale}
}
