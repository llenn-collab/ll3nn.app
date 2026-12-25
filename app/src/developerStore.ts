import {existsSync,mkdtempSync,readFileSync,renameSync,writeFileSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {randomUUID} from 'node:crypto'
import type {Note} from './developer'

const file='developer-drafts.json'
function png(value:unknown){
 if(typeof value!=='string'||!value.startsWith('data:image/png;base64,iVBORw0KGgo')||value.length>32_000_000)throw Error('Expected PNG')
 const bytes=Buffer.from(value.slice(22),'base64')
 if(bytes.length<57||bytes.toString('ascii',12,16)!=='IHDR'||bytes.toString('ascii',bytes.length-8,bytes.length-4)!=='IEND'
  ||bytes.readUInt32BE(16)*bytes.readUInt32BE(20)>64_000_000||bytes.toString('base64')!==value.slice(22))throw Error('Invalid image')
 return bytes
}
function validate(notes:unknown):asserts notes is Note[]{
 if(!Array.isArray(notes)||notes.length>200||JSON.stringify(notes).length>96_000_000)throw Error('Draft limit exceeded')
 for(const n of notes){
  if(!n||Object.keys(n).some(key=>!['target','state','comment','measurement','steps','image','refs','box'].includes(key))
   ||![n.target,n.comment,n.measurement,n.steps,n.state].every(s=>typeof s==='string'&&s.length<=10000)
   ||!Array.isArray(n.refs)||n.refs.length>12||!n.box||Object.keys(n.box).length!==4
   ||![n.box.x,n.box.y,n.box.width,n.box.height].every(Number.isSafeInteger)
   ||n.box.x<0||n.box.y<0||n.box.width<=0||n.box.height<=0)throw Error('Invalid note')
  if(n.image)png(n.image)
  else if(n.image!=='')throw Error('Invalid screenshot')
  n.refs.forEach(png)
 }
}
export function loadDrafts(dir:string){
 const path=join(dir,file)
 const notes:unknown=existsSync(path)?JSON.parse(readFileSync(path,'utf8')):[]
 validate(notes)
 return notes
}
export function saveDrafts(dir:string,notes:unknown){
 validate(notes)
 const temp=join(dir,randomUUID())
 try{
  writeFileSync(temp,JSON.stringify(notes),{flag:'wx',mode:0o600})
  renameSync(temp,join(dir,file))
 }finally{rmSync(temp,{force:true})}
}
// Keep user text literal, including Markdown links and embedded HTML.
const literal=(s:string)=>s.split(/\r\n?|\n/).map(line=>'    '+line).join('\n')
export function exportNotes(dir:string,notes:unknown){
 validate(notes)
 if(!notes.length)throw Error('Select feedback')
 const out=mkdtempSync(join(dir,'ll3nn-feedback-'))
 try{
  const sections=notes.map((n,i)=>{
   const asset=(name:string,image:string)=>{
    writeFileSync(join(out,name),png(image),{flag:'wx',mode:0o600})
    return '![Annotation or reference]('+name+')'
   }
   const b=n.box
   return ['## '+(i+1),literal(n.target),b.width+' × '+b.height+' CSS px at '+b.x+', '+b.y,
    'Interaction',literal(n.state),'Reproduction',literal(n.steps),'Comment',literal(n.comment),
    'Measurements',literal(n.measurement),n.image?asset(i+1+'.png',n.image):'',
    ...n.refs.map((r,j)=>asset((i+1)+'-'+(j+1)+'.png',r))].join('\n\n')
  })
  writeFileSync(join(out,'feedback.md'),['# ll3nn Developer feedback',...sections].join('\n\n'),{flag:'wx',mode:0o600})
  return out
 }catch(error){rmSync(out,{recursive:true,force:true});throw error}
}
