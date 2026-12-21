export const MAX_IMAGE_BYTES=50*1024*1024
export function webURL(value:string):string{
 const u=new URL(value);if(!['http:','https:'].includes(u.protocol)||u.username||u.password)throw new Error('Only HTTP or HTTPS URLs are supported');return u.href
}
export function imageMime(bytes:Buffer):string{
 if(bytes.length>MAX_IMAGE_BYTES||!bytes.length)throw new Error('Image must be between 1 byte and 50 MB')
 if(bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])))return 'image/png'
 if(bytes[0]===255&&bytes[1]===216&&bytes[2]===255)return 'image/jpeg'
 if(['GIF87a','GIF89a'].includes(bytes.subarray(0,6).toString()))return 'image/gif'
 if(bytes.subarray(0,4).toString()==='RIFF'&&bytes.subarray(8,12).toString()==='WEBP')return 'image/webp'
 if(bytes.subarray(4,8).toString()==='ftyp'&&['avif','avis'].includes(bytes.subarray(8,12).toString()))return 'image/avif'
 if(bytes.subarray(0,2).toString()==='BM')return 'image/bmp'
 throw new Error('Unsupported or invalid raster image (PNG, JPEG, GIF, WebP, AVIF, BMP)')
}
export function youtubeThumbnail(url:string):string|null{
 try{
 const u=new URL(webURL(url)),host=u.hostname.toLowerCase().replace(/^www\./,'')
 const id=host==='youtu.be'?u.pathname.split('/')[1]:['youtube.com','m.youtube.com'].includes(host)?u.searchParams.get('v')??(/^\/(shorts|embed)\//.test(u.pathname)?u.pathname.split('/')[2]:null):null
 return id&&/^[\w-]{11}$/.test(id)?'https://i.ytimg.com/vi/'+id+'/hqdefault.jpg':null
 }catch{return null}
}
