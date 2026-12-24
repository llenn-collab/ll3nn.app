import {createElement,type CSSProperties} from 'react'
import {glyphs} from './iconGeometry'
export function Icon({name,size=16,style}:{name:string;size?:number|string;style?:CSSProperties}){
 // Keep the optical span of shorter strokes close to the 18-unit panel glyphs.
 const inset=['back','forward','plus','minus','x','check'].includes(name)?2:0
 return <svg data-icon={name} width={size} height={size} viewBox={inset?"2 2 20 20":"0 0 24 24"} fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={style}>{(glyphs[name]??glyphs.more).map(([tag,attrs],i)=>createElement(tag,{...attrs,key:i}))}</svg>
}
