import type {ReactNode} from 'react'
import {Dialog,DialogPopup,DialogHeader,DialogTitle,DialogPanel,DialogFooter,DialogClose} from './dialog'
import {Button} from './button'
import {XIcon} from 'lucide-react'
export function ActionDialog({label,title,closeLabel,onClose,children,footer}:{label:string;title:string;closeLabel:string;onClose:()=>void;children:ReactNode;footer?:ReactNode}){
 return <Dialog open onOpenChange={open=>{if(!open)onClose()}}><DialogPopup showCloseButton={false} bottomStickOnMobile={false} aria-label={label} className="ll3nn-action-dialog max-w-[460px] max-h-[85dvh]">
  <DialogHeader className="pr-14"><DialogTitle className="text-base">{title}</DialogTitle><DialogClose render={<Button variant="ghost" size="icon-sm" aria-label={closeLabel} className="absolute right-2 top-2"/>}><XIcon/></DialogClose></DialogHeader>
  <DialogPanel className="dialog-content min-h-0 gap-3 pt-1">{children}</DialogPanel>
  {footer&&<DialogFooter>{footer}</DialogFooter>}
 </DialogPopup></Dialog>
}
