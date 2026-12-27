import type {ReactNode} from 'react'
import {Select,SelectTrigger,SelectValue,SelectPopup,SelectItem} from './select'
type Option={value:string;label:string}
export function SettingSelect({label,value,options,onChange,renderOption}:{label:string;value:string;options:readonly Option[];onChange:(v:string)=>void;renderOption?:(option:Option)=>ReactNode}){
 const current=options.find(o=>o.value===value)
 return <Select items={options} value={value} onValueChange={v=>{if(v!==null)onChange(v)}}><SelectTrigger aria-label={label}><SelectValue>{renderOption&&current?renderOption(current):undefined}</SelectValue></SelectTrigger><SelectPopup>{options.map(o=><SelectItem key={o.value} value={o.value}>{renderOption?renderOption(o):o.label}</SelectItem>)}</SelectPopup></Select>
}
