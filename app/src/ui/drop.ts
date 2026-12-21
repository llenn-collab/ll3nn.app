import type {Geometry,Placement} from '../core/types'
export async function captureDrop(data:DataTransfer,workspaceId:string,geometry:Geometry):Promise<Placement[]>{
 const files=Array.from(data.files),html=data.getData('text/html'),uri=data.getData('text/uri-list').split(/\r?\n/).find(s=>s&&!s.startsWith('#'))??'',plain=data.getData('text/plain').trim()
 const parsed=html?new DOMParser().parseFromString(html,'text/html'):null
 const img=parsed?.querySelector('img')?.getAttribute('src')??''
 const web=(s:string)=>/^https?:\/\//i.test(s)
 if(web(img)||web(uri)||web(plain)){
  const url=web(img)?img:web(uri)?uri:plain
  const image=web(img)||/\.(png|jpe?g|gif|webp|avif|bmp)(\?|#|$)/i.test(url)
  return [window.ll3nn.execute({type:'addReference',workspaceId,geometry,url,kind:image?'image':'link'})]
 }
 const result:Placement[]=[]
 for(const file of files){if(file.size>50*1024*1024)throw new Error('Image exceeds 50 MB');result.push(window.ll3nn.execute({type:'importImage',workspaceId,geometry:{...geometry,x:geometry.x+result.length*32,y:geometry.y+result.length*32},bytes:new Uint8Array(await file.arrayBuffer()),mime:file.type}))}
 if(result.length)return result
 if(plain)return [window.ll3nn.execute({type:'add',workspaceId,geometry,content:{type:'doc',content:[{type:'paragraph',content:[{type:'text',text:plain}]}]}})]
 throw new Error('No supported material in drop')
}
