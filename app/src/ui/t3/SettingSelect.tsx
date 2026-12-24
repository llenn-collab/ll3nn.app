import {Select,SelectTrigger,SelectValue,SelectPopup,SelectItem} from './select'
export function SettingSelect({label,value,options,onChange}:{label:string;value:string;options:readonly {value:string;label:string}[];onChange:(v:string)=>void}){
 return <Select items={options} value={value} onValueChange={v=>{if(v!==null)onChange(v)}}><SelectTrigger aria-label={label}><SelectValue/></SelectTrigger><SelectPopup>{options.map(o=><SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}</SelectPopup></Select>
}
