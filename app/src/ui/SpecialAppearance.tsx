import {createContext,useContext,type CSSProperties,type ReactNode} from 'react'
import {defaultUISettings,type UISettings} from '../core/preferences'
import {effectiveRole,resolvePlacementStyle,resolveTypography,type EffectiveTypography} from '../core/typography'
import type {Placement} from '../core/types'

export const TypographyContext=createContext<{ui:UISettings;membership:Record<string,string>}|null>(null)
export function usePlacementTypography(p:Placement,override?:EffectiveTypography){
 const context=useContext(TypographyContext)
 return override??resolveTypography(context?.ui??defaultUISettings,context?.membership[p.workspaceId]??null,p.workspaceId)
}
const glyphs={quotation:'“',conclusion:'∴',question:'?',insight:'✧',exception:'!',principle:'§',code:'‹/›'}
export function SpecialAppearance({placement,typography,children}:{placement:Placement;typography:EffectiveTypography;children:ReactNode}){
 const role=effectiveRole(placement),light=resolvePlacementStyle(typography,placement,'light'),dark=resolvePlacementStyle(typography,placement,'dark')
 if(!role||!light||!dark)return <>{children}</>
 const marker=role in glyphs?glyphs[role as keyof typeof glyphs]:null
 const style={fontSize:light.size,fontWeight:light.weight,lineHeight:light.lineHeight,letterSpacing:light.letterSpacing,fontStyle:light.italic?'italic':'normal',textDecoration:light.underline?'underline':undefined,'--role-color-light':light.color,'--role-color-dark':dark.color,'--role-opacity':light.opacity,...(role==='code'?{'--code-font-size':light.size+'px'}:{})} as CSSProperties
 return <div data-text-role={role} data-pastel={marker&&typography.pastel?'true':undefined} className={'role-appearance'+(marker?' role-special':'')} style={style}>
  {marker&&<span aria-hidden="true" contentEditable={false} data-role-marker={marker}/>}
  <div className="role-content">{children}</div>
 </div>
}
