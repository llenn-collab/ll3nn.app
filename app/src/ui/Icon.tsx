import {createElement,type CSSProperties} from 'react'
import {glyphs} from './iconGeometry'
export function Icon({name,size=16,style}:{name:string;size?:number|string;style?:CSSProperties}){
 return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={style}>{(glyphs[name]??glyphs.more).map(([tag,attrs],i)=>createElement(tag,{...attrs,key:i}))}</svg>
}
