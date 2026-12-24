// Surface and viewport recipes from T3 AppRouteModal; local route state replaces its router.
import {Dialog as Primitive} from '@base-ui/react/dialog'
import {useRef,type ReactNode,type CSSProperties} from 'react'
import {DialogBackdrop} from './dialog'
import {useNativeTitlebarHeight} from './windowControlsOverlay'
export function SettingsRouteModal({children,onClose}:{children:ReactNode;onClose:()=>void}){
 const popupRef=useRef<HTMLDivElement>(null),backdropPress=useRef(false)
 const nativeTitlebarHeight=useNativeTitlebarHeight()
 return <Primitive.Root open onOpenChange={open=>{if(!open)onClose()}}><Primitive.Portal>
 <DialogBackdrop/>
 <Primitive.Viewport style={{'--app-modal-titlebar-height':nativeTitlebarHeight+'px','--app-modal-top-inset':`max(env(safe-area-inset-top), ${nativeTitlebarHeight}px)`,'--app-modal-sm-top':`max(1.5rem, ${nativeTitlebarHeight}px)`} as CSSProperties} className="fixed inset-0 z-50 flex items-center justify-center [-webkit-app-region:no-drag] sm:p-6 sm:pt-(--app-modal-sm-top) lg:p-10" onPointerDown={e=>{backdropPress.current=e.target===e.currentTarget}} onPointerUp={e=>{if(e.target!==e.currentTarget)backdropPress.current=false}} onClick={e=>{if(backdropPress.current&&e.target===e.currentTarget)onClose();backdropPress.current=false}}>
 <Primitive.Popup style={{zoom:"var(--app-zoom, 1)",width:"calc(100% / var(--app-zoom, 1))",height:"calc(100% / var(--app-zoom, 1))"}} ref={popupRef} initialFocus={popupRef} aria-label="Settings" data-slot="dialog-popup" data-app-modal="" className="ll3nn-settings-route relative flex size-full min-h-0 min-w-0 flex-col overflow-hidden bg-background max-sm:pt-(--app-modal-top-inset) text-foreground outline-none transition-[opacity,scale] duration-150 ease-out [-webkit-app-region:no-drag] data-ending-style:scale-[0.985] data-ending-style:opacity-0 data-starting-style:scale-[0.985] data-starting-style:opacity-0 sm:max-h-[60rem] sm:max-w-[80rem] sm:rounded-2xl sm:border sm:shadow-2xl/40">{children}</Primitive.Popup>
 </Primitive.Viewport></Primitive.Portal></Primitive.Root>
}
