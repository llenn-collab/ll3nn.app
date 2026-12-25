// Geometry comparison for matched synthetic native captures. Preserve observed
// product-specific differences as unresolved deviations, never a parity pass.
const path=require('node:path')
const ref=require('./v13-native-header-reference.json')
const {lights}=require('./v13-native-header-pixels.cjs')
function verifyNativeHeader(out,reports,readLights=lights){
 const failures=[],deviations=[],seen=new Set()
 const expect=(tag,field,actual,expected,tolerance=0.5)=>{
  if(actual==null||expected==null||actual.length!==expected.length||actual.some((n,i)=>!Number.isFinite(n)||Math.abs(n-expected[i])>tolerance))failures.push({tag,field,actual,expected,tolerance})
 }
 for(const report of reports){
  const {tag,metrics}=report,r=ref.cases.find(c=>c.tag===tag)
  if(!r||seen.has(tag)){failures.push({tag,field:'unexpected or duplicate case'});continue}
  seen.add(tag)
  expect(tag,'content',metrics.viewport,r.content,0)
  expect(tag,'backingScale',[metrics.dpr],[ref.backingScale],0)
  const first=(...keys)=>keys.flatMap(k=>metrics.bounds[k]??[])[0]
  const rect=(...keys)=>{const a=first(...keys);return a?['x','y','width','height'].map(k=>a[k]):null}
  const sidebar=rect('[aria-label="Expand sidebar"]','[aria-label="Collapse sidebar"]')
  const detail=rect('[aria-label="Show details"]','[aria-label="Hide details"]')
  const project=rect('.breadcrumb-project>span:last-child')
  expect(tag,'sidebar toggle',sidebar,r.sidebar)
  expect(tag,'sidebar glyph',rect('[aria-label="Expand sidebar"] svg','[aria-label="Collapse sidebar"] svg'),r.sidebarGlyph)
  expect(tag,'header height',[first('.titlebar')?.height],[52*r.zoom])
  for(const [name,actual,expected] of [['details',detail,r.details],['project',project,r.project]]){
   if((actual===null)!==(expected===null)||actual!==null&&expected!==null&&actual.some((n,i)=>Math.abs(n-expected[i])>.5))deviations.push({tag,field:name,actual,expected})
  }
  if(r.rightEdge!==null){const end=first('.titlebar-right');expect(tag,'right perimeter',end?[end.x+end.width]:null,[r.rightEdge])}
  for(const [name,a] of [['sidebar',first('[aria-label="Collapse sidebar"]','[aria-label="Expand sidebar"]')],['details',first('[aria-label="Show details"]','[aria-label="Hide details"]')]]){
   if((name==='sidebar'||r.details!==null||a)&&a?.appRegion!=='no-drag')failures.push({tag,field:name+' hit region',actual:a?.appRegion})
  }
  const native=readLights(path.join(out,tag+'-native.png'))
  expect(tag,'native PNG dimensions',[native.w,native.h],r.content.map(v=>v*ref.backingScale),0)
  for(const [name,expected] of Object.entries(r.lights)){
   const found=native.components[name]
   expect(tag,'native '+name,found?.length===1?['left','top','right','bottom'].map(k=>found[0][k]):null,expected,1)
  }
 }
 for(const r of ref.cases)if(!seen.has(r.tag))failures.push({tag:r.tag,field:'missing case'})
 return {summary:{referenceRevision:ref.revision,cases:seen.size,expectedCases:ref.cases.length,geometryFailures:failures.length,unresolvedDeviations:deviations.length,matchedParity:!failures.length&&!deviations.length},failures,deviations}
}
module.exports={verifyNativeHeader}
