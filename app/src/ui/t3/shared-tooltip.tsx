import {cloneElement,type ReactElement,type ReactNode} from 'react'
import {Tooltip,TooltipTrigger,TooltipPopup} from './tooltip'
export function SharedTooltipTrigger({render,label,children,side}:{render:ReactElement<Record<string,unknown>>;label:ReactNode;children?:ReactNode;side?:'top'|'bottom'|'left'|'right'}){
 return <Tooltip><TooltipTrigger render={children===undefined?render:cloneElement(render,{},children)}/><TooltipPopup side={side}>{label}</TooltipPopup></Tooltip>
}
