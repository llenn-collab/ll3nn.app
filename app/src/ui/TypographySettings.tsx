import {useState,type ReactNode} from 'react'
import {SettingsSection} from './t3/SettingsSection'
import {Input} from './t3/input'
import {ChromeButton} from './t3/controls'
import {canvasSizes,interfaceSizes,codeSizes,type UISettings} from '../core/preferences'
import {rankKeys,proseRoles,specialKinds,resolveTypography,resolveRoleStyle,type TextRole,type TypographyPatch,type RoleStyle,type SpecialKind,type Axis} from '../core/typography'
import type {Placement,Workspace} from '../core/types'
import {textDocument} from '../core/types'
import {structuredDocument} from '../core/structured'
import {SpecialAppearance} from './SpecialAppearance'
const labels:Record<TextRole|'special',string>={heading:'Heading',subheading:'Subheading',body:'Body copy',special:'Special',code:'Code',quotation:'Quotation',conclusion:'Conclusion',question:'Question',insight:'Insight',exception:'Exception',principle:'Principle'}
function Row({label,children}:{label:string;children:ReactNode}){return <div className="typography-setting-row"><span>{label}</span><div>{children}</div></div>}
function Choice({label,value,options,onChange}:{label:string;value:string;options:[string,string][];onChange:(v:string)=>void}){return <select aria-label={label} className="typography-select" value={value} onChange={e=>onChange(e.target.value)}>{options.map(([id,name])=><option key={id} value={id}>{name}</option>)}</select>}
function NumberField({label,value,min,max,step=1,onChange}:{label:string;value:number;min:number;max:number;step?:number;onChange:(v:number)=>void}){return <Input nativeInput aria-label={label} type="number" value={value} min={min} max={max} step={step} onChange={e=>{const n=e.target.valueAsNumber;if(Number.isFinite(n)&&n>=min&&n<=max)onChange(n)}}/>}
function Toggle({label,checked,onChange}:{label:string;checked:boolean;onChange:(v:boolean)=>void}){return <input type="checkbox" aria-label={label} checked={checked} onChange={e=>onChange(e.target.checked)}/>}
type Props={ui:UISettings;onUI:(patch:Partial<UISettings>)=>void;onTypography:(patch:TypographyPatch)=>void;projects:{id:string;name:string}[];workspaces:Workspace[];activeWorkspaceId?:string|null;membership?:Record<string,string>}
export function TypographySettings({ui,onUI,onTypography,projects,workspaces,activeWorkspaceId,membership={}}:Props){
 const [scope,setScope]=useState(''),[project,setProject]=useState(''),[role,setRole]=useState<typeof proseRoles[number]>('heading'),[special,setSpecial]=useState<SpecialKind>('quotation'),[axis,setAxis]=useState<'vertical'|'horizontal'>('vertical'),[gapSpecial,setGapSpecial]=useState<SpecialKind>('quotation')
 const styleId=workspaces.some(w=>w.id===scope)?scope:'',projectId=projects.some(p=>p.id===project)?project:''
 const profile=resolveTypography(ui,projectId||null,styleId||'')
 const stylePatch=(patch:Extract<TypographyPatch,{scope:'global'}>['patch'])=>onTypography(styleId?{scope:'workspace',id:styleId,patch}:{scope:'global',patch})
 const spacingPatch=(patch:NonNullable<Extract<TypographyPatch,{scope:'project'}>['patch']>)=>onTypography(projectId?{scope:'project',id:projectId,patch}:{scope:'global',patch:{spacing:patch}})
 const sizes=(key:'fontSize'|'canvasFontSize'|'codeFontSize',title:string,values:readonly number[])=> <Row label={title}><Choice label={title} value={String(ui[key])} options={values.map(v=>[String(v),v+' px'])} onChange={v=>onUI({[key]:Number(v)})}/></Row>
 const fields=(r:TextRole,change:(p:Partial<Omit<RoleStyle,'size'>> & {size?:number|null})=>void,prefix:string)=>{
  const raw=proseRoles.includes(r as typeof proseRoles[number])?profile.roles[r as typeof proseRoles[number]]:profile.special[r as SpecialKind]
  const resolved=resolveRoleStyle(profile,r,'light')
  return <>
   <Row label="Size"><NumberField label={prefix+' size override'} value={resolved.size} min={8} max={128} onChange={size=>change({size})}/><ChromeButton variant="outline" onClick={()=>change({size:null})}>Inherit size</ChromeButton></Row>
   <Row label="Weight"><NumberField label={prefix+' weight'} value={raw.weight} min={100} max={900} step={100} onChange={weight=>change({weight})}/></Row>
   <Row label="Opacity"><NumberField label={prefix+' opacity'} value={raw.opacity} min={0} max={1} step={.05} onChange={opacity=>change({opacity})}/></Row>
   <Row label="Italic"><Toggle label={prefix+' italic'} checked={raw.italic} onChange={italic=>change({italic})}/></Row>
   <Row label="Underline"><Toggle label={prefix+' underline'} checked={raw.underline} onChange={underline=>change({underline})}/></Row>
   <Row label="Letter spacing"><NumberField label={prefix+' letter spacing'} value={raw.letterSpacing} min={-5} max={20} step={.1} onChange={letterSpacing=>change({letterSpacing})}/></Row>
   <Row label="Line height"><NumberField label={prefix+' line height'} value={raw.lineHeight} min={.8} max={3} step={.05} onChange={lineHeight=>change({lineHeight})}/></Row>
  </>
 }
 const sample=(r:TextRole,content:string,gap=0)=> {
  const placement={kind:'text',workspaceId:styleId||activeWorkspaceId||'',textRole:r==='code'?null:r,content:r==='code'?structuredDocument({kind:'code',source:content,language:'javascript',wrap:true,numbers:false,collapsed:false}):textDocument(content)} as Placement
  return <div data-preview-role={r} style={{marginTop:gap}} key={r}><SpecialAppearance placement={placement} typography={profile}>{content}</SpecialAppearance></div>
 }
 const subtypeGap=(a:Axis,edge:'before'|'after')=>profile.spacing.special[gapSpecial]?.[a]?.[edge]
 return <>
  <SettingsSection title="Type scale" description="Body copy is the base. Heading and subheading use the golden ratio unless explicitly overridden.">
   {sizes('fontSize','Interface size',interfaceSizes)}{sizes('canvasFontSize','Canvas text size',canvasSizes)}{sizes('codeFontSize','Code size',codeSizes)}
   <Row label="Justify prose"><Toggle label="Justify prose" checked={ui.justify} onChange={justify=>onUI({justify})}/></Row>
  </SettingsSection>
  <SettingsSection title="Text roles" description="Workspace style overrides inherit global values. Project spacing is configured separately.">
   <Row label="Style scope"><Choice label="Style scope" value={styleId} options={[[ '', 'Global'],...workspaces.map(w=>[w.id,w.name] as [string,string])]} onChange={setScope}/>{styleId&&<ChromeButton variant="outline" onClick={()=>onTypography({scope:'workspace',id:styleId,patch:null})}>Reset workspace styles</ChromeButton>}</Row>
   <Row label="Role"><Choice label="Text role style" value={role} options={proseRoles.map(r=>[r,labels[r]])} onChange={v=>setRole(v as typeof role)}/></Row>
   {fields(role,patch=>stylePatch({roles:{[role]:patch}}),'Role')}
   <Row label="Allow inline formatting"><Toggle label="Allow inline formatting" checked={profile.allowInlineFormatting} onChange={allowInlineFormatting=>stylePatch({allowInlineFormatting})}/></Row>
   <div aria-label="Typography preview" className="typography-preview">
    {sample('heading','Ideas and relationships')}
    {sample('body','Body copy inherits the selected type scale.',profile.spacing.vertical.heading.body)}
    {sample('subheading','A related thought',profile.spacing.vertical.body.subheading)}
    {sample('quotation','A quotation retains its original content.',profile.spacing.special.quotation?.y?.before??profile.spacing.vertical.subheading.special)}
    {sample('conclusion','An important conclusion.')}
    {sample('question','What follows?')}{sample('insight','A new connection.')}{sample('exception','A notable exception.')}{sample('principle','An enduring principle.')}{sample('code','const idea = 1;')}
   </div>
  </SettingsSection>
  <SettingsSection title="Special" description="Subtype appearance is independent of authored content.">
   <Row label="Pastel treatments"><Toggle label="Pastel treatments" checked={profile.pastel} onChange={pastel=>stylePatch({pastel})}/></Row>
   <Row label="Special subtype"><Choice label="Special subtype style" value={special} options={specialKinds.map(r=>[r,labels[r]])} onChange={v=>setSpecial(v as SpecialKind)}/></Row>
   {fields(special,patch=>stylePatch({special:{[special]:patch}}),'Special')}
   {(['Light','Dark'] as const).map(theme=><Row key={theme} label={theme+' color'}><input aria-label={'Special '+theme.toLowerCase()+' color'} type="color" value={profile.special[special][theme==='Light'?'colorLight':'colorDark']} onChange={e=>stylePatch({special:{[special]:{[theme==='Light'?'colorLight':'colorDark']:e.target.value}}})}/></Row>)}
  </SettingsSection>
  <SettingsSection title="Spatial rhythm" description="Directional gaps are world units. Projects inherit the global spacing profile until overridden.">
   <Row label="Spacing project"><Choice label="Spacing project" value={projectId} options={[[ '', 'Global'],...projects.map(p=>[p.id,p.name] as [string,string])]} onChange={setProject}/>{projectId&&<ChromeButton variant="outline" onClick={()=>onTypography({scope:'project',id:projectId,patch:null})}>Reset project spacing</ChromeButton>}</Row>
   <Row label="Magnetic spacing"><Toggle label="Magnetic spacing" checked={profile.spacing.magnetic} onChange={magnetic=>spacingPatch({magnetic})}/></Row>
   <Row label="Direction"><Choice label="Spacing direction" value={axis} options={[['vertical','Vertical'],['horizontal','Horizontal']]} onChange={v=>setAxis(v as typeof axis)}/></Row>
   <div className="typography-matrix"><table><thead><tr><th>From / to</th>{rankKeys.map(r=><th key={r}>{labels[r]}</th>)}</tr></thead><tbody>{rankKeys.map(from=><tr key={from}><th scope="row">{labels[from]}</th>{rankKeys.map(to=><td key={to}><NumberField label={labels[from]+' to '+labels[to]+' gap'} min={0} max={1000} value={profile.spacing[axis][from][to]} onChange={value=>spacingPatch({[axis]:{[from]:{[to]:value}}})}/></td>)}</tr>)}</tbody></table></div>
   <Row label="Special spacing"><Choice label="Special spacing subtype" value={gapSpecial} options={specialKinds.map(r=>[r,labels[r]])} onChange={v=>setGapSpecial(v as SpecialKind)}/></Row>
   {(['before','after'] as const).map(edge=>{const a=axis==='vertical'?'y':'x';return <Row key={edge} label={'Special '+edge+' gap'}><Input nativeInput type="number" aria-label={'Special '+edge+' gap'} placeholder="Inherit" min={0} max={1000} value={subtypeGap(a,edge)??''} onChange={e=>{const n=e.target.valueAsNumber;if(Number.isFinite(n)&&n>=0&&n<=1000)spacingPatch({special:{[gapSpecial]:{[a]:{[edge]:n}}}})}}/></Row>})}
  </SettingsSection>
 </>
}
