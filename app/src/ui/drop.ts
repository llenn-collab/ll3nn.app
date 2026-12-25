import type {Geometry,Placement} from '../core/types'
import type {CaptureEntry} from '../core/library'
import {textDocument} from '../core/types'
export function captureFiles(files:File[],workspaceId:string,geometry:Geometry):()=>Promise<Placement[]>{
 const session=window.ll3nn.execute({type:'librarySession'}),requestId=crypto.randomUUID()
 let entries:CaptureEntry[]|undefined
 return async()=>{
  if(!entries){if(!files.length)throw new Error('Choose a file again');entries=await Promise.all(files.map(async file=>{
   if(file.size>50*1024*1024)throw new Error('Image exceeds 50 MB')
   let aspectRatio:number|undefined
   // Decode local dimensions, not remote content. If unavailable the core
   // retains its conservative estimate; always release the bitmap.
   if(typeof createImageBitmap==='function')try{const bitmap=await createImageBitmap(file);try{if(bitmap.width>0&&bitmap.height>0)aspectRatio=bitmap.width/bitmap.height}finally{bitmap.close()}}catch{}
   return {kind:'image' as const,bytes:new Uint8Array(await file.arrayBuffer()),mime:file.type,aspectRatio}
  }))}
  return window.ll3nn.execute({type:'captureBatch',workspaceId,geometry,entries,requestId,session})
 }
}
export function prepareDrop(data:DataTransfer,workspaceId:string,geometry:Geometry):()=>Promise<Placement[]>{
 const files=Array.from(data.files),html=data.getData('text/html'),uri=data.getData('text/uri-list').split(/\r?\n/).find(s=>s&&!s.startsWith('#'))??'',plain=data.getData('text/plain').trim()
 // macOS can supply both an image and the source page URL.
 const images=files.filter(f=>f.type.startsWith('image/'))
 if(images.length&&images.length===files.length)return captureFiles(images,workspaceId,geometry)
 const img=html?new DOMParser().parseFromString(html,'text/html').querySelector('img')?.getAttribute('src')??'':''
 const web=(s:string)=>/^https?:\/\//i.test(s)
 const session=window.ll3nn.execute({type:'librarySession'}),requestId=crypto.randomUUID()
 let entries:CaptureEntry[]
 if(web(img)||web(uri)||web(plain)){
  const url=web(img)?img:web(uri)?uri:plain
  entries=[{kind:web(img)||/\.(png|jpe?g|gif|webp|avif|bmp)(\?|#|$)/i.test(url)?'imageReference':'link',url}]
 }else if(files.length)return captureFiles(files,workspaceId,geometry)
 else if(plain)entries=[{kind:'text',content:textDocument(plain)}]
 else return async()=>{throw new Error('No supported material in drop; choose material again')}
 return async()=>window.ll3nn.execute({type:'captureBatch',workspaceId,geometry,entries,requestId,session})
}
