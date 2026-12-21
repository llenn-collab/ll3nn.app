import {useEffect,useState} from 'react'
import type {Placement,Reference,Workspace} from '../core/types'
import {DocumentView} from './DocumentView'
type Props={placement:Placement;workspaces:Workspace[];onPreview:(r:Reference)=>void;readonly?:boolean;onRefresh?:()=>void}
export function MaterialView({placement:p,workspaces,onPreview,readonly,onRefresh}:Props){
 const [data,setData]=useState<string|null>(null),[error,setError]=useState(''),[busy,setBusy]=useState(false)
 const isVideo=p.kind==='link'&&!!p.url&&/(^https?:\/\/(www\.|m\.)?youtube\.com\/|^https?:\/\/youtu\.be\/)/i.test(p.url)
 useEffect(()=>{
  let alive=true
  setError('');setData(null)
  if(p.mediaHash){try{setData(window.ll3nn.execute({type:'media',hash:p.mediaHash}))}catch(e){setError(String(e))}}
  else if(isVideo&&!readonly){window.ll3nn.previewMedia(p.url!,true).then(v=>{if(alive)setData(v)}).catch(()=>{})}
  return ()=>{alive=false}
 },[p.mediaHash,p.url,isVideo,readonly])
 const fetchPreview=async(keep=false)=>{
  if(!p.url)return
  setBusy(true);setError('')
  try{
   if(keep){await window.ll3nn.keepOffline(p.id);onRefresh?.()}
   else setData(await window.ll3nn.previewMedia(p.url,isVideo,true))
  }catch(e){setError(String(e))}finally{setBusy(false)}
 }
 if(p.kind==='text')return <DocumentView content={p.content} workspaces={workspaces} onPreview={onPreview}/>
 const crop=p.crop
 return <div className="material-view" onDoubleClick={e=>e.stopPropagation()}>
 {data?<div className="image-crop" style={crop?{aspectRatio:crop.w+'/'+crop.h}:undefined}><img src={data} alt={p.kind==='image'?'Stored or referenced image':'YouTube thumbnail'} draggable={false} style={crop?{width:100/crop.w+'%',maxWidth:'none',transform:'translate('+(-crop.x*100)+'%, '+(-crop.y*100)+'%)'}:undefined}/></div>:p.kind==='image'?<div className="media-placeholder">{busy?'Retrieving image…':p.mediaHash?'Stored image unavailable':'Web image reference'}</div>:null}
 {p.url&&<button className="media-url" title={p.url} onClick={e=>{e.stopPropagation();void window.ll3nn.openExternal(p.url!)}}>{p.url}</button>}
 {!readonly&&!p.mediaHash&&p.url&&(p.kind==='image'||isVideo)&&<div className="media-actions"><button disabled={busy} onClick={()=>void fetchPreview(false)}>{data?'Refresh':'Load preview'}</button>{p.kind==='image'&&<button disabled={busy} onClick={()=>void fetchPreview(true)}>Keep offline</button>}</div>}
 {error&&<small role="alert">{error}</small>}
 </div>
}
