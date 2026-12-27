import {SpecialAppearance,usePlacementTypography} from './SpecialAppearance'
import type {EffectiveTypography} from '../core/typography'
import {useEffect,useState} from 'react'
import type {Placement,Reference,Workspace} from '../core/types'
import {DocumentView} from './DocumentView'
type Props={typography?:EffectiveTypography;placement:Placement;workspaces:Workspace[];onPreview:(r:Reference)=>void;readonly?:boolean;externalLinks?:'preview'|'browser';onRefresh?:()=>void;mediaLoader?:(hash:string)=>Promise<string|null>}
export function MaterialView({placement:p,workspaces,onPreview,readonly,onRefresh,mediaLoader,typography:profile,externalLinks='browser'}:Props){
 const typography=usePlacementTypography(p,profile)
 const [data,setData]=useState<string|null>(null),[error,setError]=useState(''),[busy,setBusy]=useState(false)
 const [aspect,setAspect]=useState(1),[retryKey,setRetryKey]=useState(0)
 const isVideo=p.kind==='link'&&!!p.url&&/(^https?:\/\/(www\.|m\.)?youtube\.com\/|^https?:\/\/youtu\.be\/)/i.test(p.url)
 useEffect(()=>{
  let alive=true
  setError('');setData(null)
  if(p.mediaHash){if(mediaLoader){mediaLoader(p.mediaHash).then(v=>{if(alive)setData(v)}).catch(e=>{if(alive)setError(String(e))})}else{try{setData(window.ll3nn.execute({type:'media',hash:p.mediaHash}))}catch(e){setError(String(e))}}}
  else if(isVideo&&!readonly){window.ll3nn.previewMedia(p.url!,true).then(v=>{if(alive)setData(v)}).catch(()=>{})}
  return ()=>{alive=false}
 },[p.mediaHash,p.url,isVideo,readonly,retryKey])
 const fetchPreview=async(keep=false)=>{
  if(!p.url)return
  setBusy(true);setError('')
  try{
   if(keep){await window.ll3nn.keepOffline(p.id);onRefresh?.()}
   else setData(await window.ll3nn.previewMedia(p.url,isVideo,true))
  }catch(e){setError(String(e))}finally{setBusy(false)}
 }
 if(p.kind==='text')return <SpecialAppearance placement={p} typography={typography}><DocumentView content={p.content} workspaces={workspaces} onPreview={onPreview}/></SpecialAppearance>
 const crop=p.crop,previewPreferred=externalLinks==='preview'&&!readonly&&!p.mediaHash&&(p.kind==='image'||isVideo)
 return <div className="material-view" onDoubleClick={e=>e.stopPropagation()}>
 {data?<div className="image-crop" style={crop?{aspectRatio:aspect*crop.w/crop.h}:undefined}><img src={data} alt={p.kind==='image'?'Stored or referenced image':'YouTube thumbnail'} draggable={false} onLoad={e=>setAspect(e.currentTarget.naturalWidth/e.currentTarget.naturalHeight)} onError={()=>setError('Image could not be decoded')} style={crop?{width:100/crop.w+'%',maxWidth:'none',transform:'translate('+(-crop.x*100)+'%, '+(-crop.y*100)+'%)'}:undefined}/></div>:p.kind==='image'?<div className="media-placeholder">{busy?'Retrieving image…':p.mediaHash?'Stored image unavailable':'Web image reference'}</div>:null}
 {p.url&&<button className="media-url" title={p.url} onClick={e=>{e.stopPropagation();if(previewPreferred)void fetchPreview();else void window.ll3nn.openExternal(p.url!)}}>{p.url}</button>}
 {previewPreferred&&p.url&&<button className="media-url" onClick={e=>{e.stopPropagation();void window.ll3nn.openExternal(p.url!)}}>Open in browser</button>}
 {p.kind==='image'&&!data&&<small className="media-state">{p.mediaHash?'Original missing':'URL only · no offline original'}</small>}
 {!readonly&&p.mediaHash&&!data&&<label className="secondary-button">Locate original<input type="file" accept="image/*" onChange={async e=>{const f=e.target.files?.[0];if(!f)return;const session=window.ll3nn.execute({type:'librarySession'});e.target.value='';try{if(f.size>50*1024*1024)throw new Error('Image exceeds 50 MB');window.ll3nn.execute({type:'repairOriginal',id:p.id,bytes:new Uint8Array(await f.arrayBuffer()),mime:f.type,session});setRetryKey(k=>k+1);onRefresh?.()}catch(e){setError(String(e))}}}/></label>}
 {!readonly&&!p.mediaHash&&p.url&&(p.kind==='image'||isVideo)&&<div className="media-actions"><button disabled={busy} onClick={()=>void fetchPreview(false)}>{data?'Refresh':'Load preview'}</button>{p.kind==='image'&&<button disabled={busy} onClick={()=>void fetchPreview(true)}>Keep offline</button>}</div>}
 {error&&<small role="alert">{error}</small>}
 </div>
}
