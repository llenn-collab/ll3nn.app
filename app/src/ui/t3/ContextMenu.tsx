import {ContextMenu as Primitive} from '@base-ui/react/context-menu'
import type {ComponentProps,ReactNode} from 'react'
import {cn} from './cn'
import {usePortalContainer} from './portal-container'
// T3 contextMenuFallback.ts: 8rem minimum, 24rem maximum, 4px padding,
// 28px desktop rows, 14px text, 16px icons. Base UI supplies focus and placement.
export const ContextMenu=Primitive.Root
export const ContextMenuTrigger=Primitive.Trigger
export function ContextMenuPopup({children,...props}:ComponentProps<typeof Primitive.Popup>){
 return <Primitive.Portal container={usePortalContainer()}><Primitive.Positioner className="z-[130]" sideOffset={0} collisionPadding={4}><Primitive.Popup data-slot="context-menu-popup" {...props} className={cn("dropdown-glass min-w-32 max-w-[min(24rem,calc(100vw-0.5rem))] overflow-hidden rounded-lg bg-clip-padding text-popover-foreground outline-none [-webkit-app-region:no-drag]",props.className as string)}><div className="max-h-[calc(100dvh-0.5rem)] overflow-x-hidden overflow-y-auto p-1">{children}</div></Primitive.Popup></Primitive.Positioner></Primitive.Portal>
}
export function ContextMenuItem({children,destructive=false,...props}:ComponentProps<typeof Primitive.Item>&{destructive?:boolean;children:ReactNode}){
 return <Primitive.Item data-slot="context-menu-item" {...props} className={cn("flex min-h-7 w-full cursor-default select-none items-center gap-2 rounded-sm px-2 py-1 text-left text-sm leading-5 text-foreground outline-none data-highlighted:bg-accent data-highlighted:text-accent-foreground data-disabled:pointer-events-none data-disabled:opacity-64 [&>svg]:size-4 [&>svg]:shrink-0 [&>svg]:text-muted-foreground",destructive&&"text-destructive-foreground data-highlighted:bg-destructive/10 data-highlighted:text-destructive-foreground [&>svg]:text-current",props.className as string)}>{children}</Primitive.Item>
}
export function ContextMenuSeparator(){return <Primitive.Separator className="mx-2 my-1 h-px bg-border"/>}

export const ContextMenuSub=Primitive.SubmenuRoot
export function ContextMenuSubTrigger({children,...props}:ComponentProps<typeof Primitive.SubmenuTrigger>){
 return <Primitive.SubmenuTrigger {...props} className="flex min-h-7 items-center justify-between gap-2 rounded-sm px-2 py-1 text-sm outline-none data-highlighted:bg-accent data-popup-open:bg-accent">{children}<span aria-hidden>›</span></Primitive.SubmenuTrigger>
}
export function ContextMenuSubPopup({children,...props}:ComponentProps<typeof Primitive.Popup>){
 return <Primitive.Portal container={usePortalContainer()}><Primitive.Positioner side="right" align="start" sideOffset={4} className="z-[131]"><Primitive.Popup {...props} className="dropdown-glass min-w-32 max-w-80 overflow-auto rounded-lg p-1 text-popover-foreground outline-none">{children}</Primitive.Popup></Primitive.Positioner></Primitive.Portal>
}
