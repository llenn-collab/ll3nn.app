export type HistoryEntry<T> = {before:T;after:T;key?:string;at:number}
export class History<T> {
  private stacks=new Map<string,{undo:HistoryEntry<T>[];redo:HistoryEntry<T>[]}>()
  private stack(id:string){let s=this.stacks.get(id);if(!s){s={undo:[],redo:[]};this.stacks.set(id,s)}return s}
  record(id:string,before:T,after:T,key?:string){
    if(JSON.stringify(before)===JSON.stringify(after))return
    const s=this.stack(id), now=Date.now(), last=s.undo.at(-1)
    if(key&&last?.key===key&&now-last.at<800&&!s.redo.length){last.after=after;last.at=now}
    else {s.undo.push({before,after,key,at:now});if(s.undo.length>100)s.undo.shift()}
    s.redo=[]
  }
  undo(id:string,apply:(value:T,previous:T)=>void){
    const s=this.stack(id),entry=s.undo.at(-1);if(!entry)return false
    apply(entry.before,entry.after);s.undo.pop();s.redo.push({...entry,key:undefined});return true
  }
  redo(id:string,apply:(value:T,previous:T)=>void){
    const s=this.stack(id),entry=s.redo.at(-1);if(!entry)return false
    apply(entry.after,entry.before);s.redo.pop();s.undo.push({...entry,key:undefined});return true
  }
  forgetMatching(id:string,predicate:(value:T)=>boolean){const s=this.stacks.get(id);if(s){s.undo=s.undo.filter(e=>!predicate(e.before)&&!predicate(e.after));s.redo=s.redo.filter(e=>!predicate(e.before)&&!predicate(e.after))}}
  clear(id?:string){if(id)this.stacks.delete(id);else this.stacks.clear()}
}
