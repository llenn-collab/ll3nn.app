import {imageMime,MAX_IMAGE_BYTES,webURL,youtubeThumbnail} from './media'
type Cached={mime:string;bytes:Buffer;used:number}
export class PreviewCache{
 private cache=new Map<string,Cached>()
 private pending=new Map<string,Promise<Cached>>()
 constructor(private limit=30*1024*1024){}
 get bytes(){return [...this.cache.values()].reduce((n,v)=>n+v.bytes.length,0)}
 clear(){this.cache.clear()}
 private store(url:string,value:Cached){
  if(value.bytes.length>this.limit)return
  this.cache.set(url,value)
  while(this.bytes>this.limit){const old=[...this.cache.entries()].sort((a,b)=>a[1].used-b[1].used)[0];if(!old)break;this.cache.delete(old[0])}
 }
 async fetch(url:string,refresh=false):Promise<Cached>{
  url=webURL(url)
  const cached=this.cache.get(url);if(cached&&!refresh){cached.used=Date.now();return cached}
  const existing=this.pending.get(url);if(existing)return existing
  if(this.pending.size>=8)throw new Error('Too many image requests; retry shortly')
  const request=(async()=>{
   const res=await fetch(url,{redirect:'follow',credentials:'omit',signal:AbortSignal.timeout(15000),headers:{Accept:'image/*'}})
   if(!res.ok||!res.body)throw new Error('Image unavailable (HTTP '+res.status+')')
   if(Number(res.headers.get('content-length')??0)>MAX_IMAGE_BYTES)throw new Error('Image exceeds 50 MB')
   const reader=res.body.getReader(),chunks:Buffer[]=[];let total=0
   try{for(;;){const {value,done}=await reader.read();if(done)break;total+=value.length;if(total>MAX_IMAGE_BYTES){await reader.cancel();throw new Error('Image exceeds 50 MB')}chunks.push(Buffer.from(value))}}finally{reader.releaseLock()}
   const bytes=Buffer.concat(chunks),mime=imageMime(bytes),value={mime,bytes,used:Date.now()};this.store(url,value);return value
  })()
  this.pending.set(url,request)
  try{return await request}finally{this.pending.delete(url)}
 }
 async data(url:string,youtube=false,refresh=false){
  if(youtube){const thumb=youtubeThumbnail(url);if(!thumb)return null;url=thumb}
  const v=await this.fetch(url,refresh);return 'data:'+v.mime+';base64,'+v.bytes.toString('base64')
 }
}
