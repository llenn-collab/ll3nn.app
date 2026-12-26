import {createRequire} from 'node:module'
import {expect,test} from 'vitest'
const require=createRequire(import.meta.url)
const {verifyNativeHeader}=require('../scripts/v13-native-header-verify.cjs')
const {cases,backingScale}=require('../scripts/v13-native-header-reference.json')
const bounds=(a:number[])=>({x:a[0],y:a[1],width:a[2],height:a[3],appRegion:'no-drag'})
const exact=()=>cases.map((r:any)=>({tag:r.tag,metrics:{viewport:r.content,dpr:backingScale,bounds:{
 '.titlebar':[bounds([0,0,r.content[0],52*r.zoom])],
 '[aria-label="Collapse sidebar"]':[bounds(r.sidebar)],
 '[aria-label="Collapse sidebar"] svg':[bounds(r.sidebarGlyph)],
 '[aria-label="Show details"]':[bounds(r.details??[0,0,0,0])],
 '.breadcrumb-project>span:last-child':[bounds(r.project)],
 '.titlebar-right':[bounds([0,0,r.rightEdge??0,52*r.zoom])]
}}}))
// The source hides the details control in the narrow expanded-sidebar case.
// The reference itself, not a missing candidate measurement, defines absence.
function reports(){const out=exact();for(const report of out){const r=cases.find((c:any)=>c.tag===report.tag);if(!r.details)report.metrics.bounds['[aria-label="Show details"]']=[]};return out}
const pixels=(f:string)=>{const r=cases.find((c:any)=>f.endsWith(c.tag+'-native.png'));return {w:r.content[0]*backingScale,h:r.content[1]*backingScale,components:Object.fromEntries(Object.entries(r.lights).map(([k,v]:any)=>[k,[{left:v[0],top:v[1],right:v[2],bottom:v[3]}]]))}}
test('matched captures have zero geometry failures and zero deviations, including absent controls',()=>{
 const result=verifyNativeHeader('/tmp',reports(),pixels)
 expect(result.summary).toMatchObject({cases:36,geometryFailures:0,unresolvedDeviations:0,matchedParity:true})
})
test('missing captures and failed native lights cannot be reported as parity',()=>{
 const result=verifyNativeHeader('/tmp',reports().slice(1),()=>({w:0,h:0,components:{}}))
 expect(result.summary.matchedParity).toBe(false)
 expect(result.failures.some((f:any)=>f.field==='missing case')).toBe(true)
 expect(result.failures.some((f:any)=>f.field==='native red')).toBe(true)
})
test('non-identical breadcrumb alignment remains an explicit deviation',()=>{
 const rows=reports();rows[0].metrics.bounds['.breadcrumb-project>span:last-child'][0].x+=3
 const result=verifyNativeHeader('/tmp',rows,pixels)
 expect(result.summary).toMatchObject({geometryFailures:0,unresolvedDeviations:1,matchedParity:false})
})
