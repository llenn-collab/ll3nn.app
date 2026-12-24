import type {Camera} from './camera'
/** Debounced, retryable non-authorial view state; clear before switching libraries. */
export class CameraPersistence {
 private pending=new Map<string,Camera>()
 private timer:ReturnType<typeof setTimeout>|null=null
 enqueue(id:string,camera:Camera,write:(id:string,camera:Camera)=>void){
  this.pending.set(id,camera)
  if(this.timer)clearTimeout(this.timer)
  this.timer=setTimeout(()=>this.flush(write),200)
 }
 flush(write:(id:string,camera:Camera)=>void){
  if(this.timer)clearTimeout(this.timer)
  this.timer=null
  for(const [id,camera] of this.pending){try{write(id,camera);this.pending.delete(id)}catch{/* retry at the next flush */}}
 }
 clear(){if(this.timer)clearTimeout(this.timer);this.timer=null;this.pending.clear()}
}
