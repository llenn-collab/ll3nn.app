import type {ReactNode,CSSProperties} from 'react'
import {useId} from 'react'
import {cn} from './cn'
/** T3 SettingsRow layout, shared by local form sections without changing their actions. */
export function SettingsFields({children,className}:{children:ReactNode;className?:string}){
 return <div data-slot="settings-row" className={cn('group/settings-row @container/settings-row rounded-xl px-3 py-3 sm:px-4 flex flex-wrap items-center justify-between gap-3 [&>div:first-child]:min-w-0 [&>div:first-child]:flex-1 [&_strong]:text-sm [&_strong]:font-medium [&_p]:text-xs [&_p]:text-muted-foreground [&_p]:leading-normal [&_p]:mt-1',className)}>{children}</div>
}
export function SettingSlider({label,value,min=0,max=100,step=5,onChange}:{label:string;value:number;min?:number;max?:number;step?:number;onChange:(n:number)=>void}){
 const id=useId(),ratio=(value-min)/(max-min)
 return <div className="flex w-full items-center gap-3 sm:w-52"><output htmlFor={id} className="min-w-12 rounded-md bg-muted px-2 py-1 text-center font-mono text-xs font-medium tabular-nums text-foreground">{value}%</output><input id={id} aria-label={label} className="settings-slider min-w-0 flex-1" type="range" min={min} max={max} step={step} value={value} style={{'--settings-slider-progress':ratio*100+'%','--settings-slider-fill-offset':0.5-ratio+'rem'} as CSSProperties} onChange={e=>onChange(Number(e.target.value))}/></div>
}
