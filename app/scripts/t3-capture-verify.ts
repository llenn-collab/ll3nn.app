// Usage: node --import tsx scripts/t3-capture-verify.ts /absolute/local/evidence/record.json
// Evidence must be synthetic; this script never exports or uploads files.
import {readFileSync,realpathSync} from 'node:fs'
import {dirname,resolve,relative,isAbsolute} from 'node:path'
import {createHash} from 'node:crypto'
import {capturePairProblems,type CaptureRecord} from '../src/ui/t3/catalogue'
type Evidence=CaptureRecord&{imageFile:string;accessibilityFile:string}
type EvidencePair={reference:Evidence;prototype:Evidence}
function readLocal(root:string,filename:string):Buffer{
 if(typeof filename!=='string'||isAbsolute(filename))throw Error('Evidence files must be relative to the record')
 const file=realpathSync(resolve(root,filename)),rel=relative(root,file)
 if(rel==='..'||rel.startsWith('../')||isAbsolute(rel))throw Error('Evidence file outside record directory')
 return readFileSync(file)
}
const digest=(bytes:Buffer)=>createHash('sha256').update(bytes).digest('hex')
export function verifyEvidenceFiles(root:string,pair:EvidencePair):string[]{
 const problems=capturePairProblems(pair.reference,pair.prototype)
 for(const record of [pair.reference,pair.prototype]){
  const prefix=record.surface+': '
  try{
   const png=readLocal(root,record.imageFile)
   const accessibility=readLocal(root,record.accessibilityFile)
   if(png.length<24||png.subarray(0,8).toString('hex')!=='89504e470d0a1a0a'||png.toString('ascii',12,16)!=='IHDR')
    problems.push(prefix+'expected PNG')
   else {
    const {contentRect,backingScale}=record.conditions
    if(png.readUInt32BE(16)!==Math.round(contentRect.width*backingScale)||png.readUInt32BE(20)!==Math.round(contentRect.height*backingScale))
     problems.push(prefix+'image dimensions differ from native content rect and scale')
   }
   JSON.parse(accessibility.toString('utf8'))
   if(digest(png)!==record.imageSHA256||digest(accessibility)!==record.accessibilitySHA256)
    problems.push(prefix+'evidence hash mismatch')
  }catch(error){problems.push(prefix+'invalid local evidence: '+(error instanceof Error?error.message:String(error)))}
 }
 return problems
}
if(process.argv[1]?.endsWith('/t3-capture-verify.ts')){
 try{
  const recordPath=realpathSync(process.argv[2])
  const record=JSON.parse(readFileSync(recordPath,'utf8')) as EvidencePair
  const problems=verifyEvidenceFiles(dirname(recordPath),record)
  if(problems.length){console.error(problems.join('\n'));process.exitCode=1}
  else console.log('Matched capture metadata, file dimensions and SHA-256 validated. Visual and accessibility parity still require review.')
 }catch(error){console.error('Invalid capture pair: '+(error instanceof Error?error.message:String(error)));process.exitCode=1}
}
