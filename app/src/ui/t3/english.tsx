import type {ReactNode} from 'react'
type Interpolation=Record<string,unknown>|string|number
type Tag=(strings:TemplateStringsArray,...values:Interpolation[])=>string
const tag:Tag=(strings,...values)=>strings.reduce((out,part,i)=>out+(i?String(typeof values[i-1]==='object'?Object.values(values[i-1])[0]:values[i-1]):'')+part,'')
export function useGT(){return ((input:TemplateStringsArray|Record<string,unknown>,...values:Interpolation[])=>Array.isArray(input)?tag(input as unknown as TemplateStringsArray,...values):tag) as Tag & ((options:Record<string,unknown>)=>Tag)}
export function T({children}:{children:ReactNode}){return <>{children}</>}
export const Var=T
