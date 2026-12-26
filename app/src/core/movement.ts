// Displacement in world units, relative to the start of a gesture.
// Zero and signed sequence values are valid; equal distance prefers magnitude.
export type MovementMode='free'|'fibonacci'
export type Displacement={x:number;y:number}
export const FIBONACCI_MOVEMENT:readonly number[]=(()=>{
 const values=[0,1,2]
 while(Number.isSafeInteger(values.at(-1)!+values.at(-2)!))values.push(values.at(-1)!+values.at(-2)!)
 return Object.freeze(values)
})()
function snapAxis(value:number){
 const magnitude=Math.abs(value)
 let best=0
 for(const candidate of FIBONACCI_MOVEMENT){
  if(Math.abs(candidate-magnitude)<=Math.abs(best-magnitude))best=candidate
  else break
 }
 return best===0?0:Math.sign(value)*best
}
export function resolveMovement(delta:Displacement,mode:MovementMode):Displacement{
 if(!Number.isFinite(delta.x)||!Number.isFinite(delta.y))throw new Error('Invalid movement')
 return mode==='free'?{...delta}:{x:snapAxis(delta.x),y:snapAxis(delta.y)}
}
