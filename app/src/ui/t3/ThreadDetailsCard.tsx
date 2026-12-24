import type {ReactNode,MouseEventHandler} from 'react'
import {cn} from './cn'
import {ScrollArea} from './scroll-area'
// Card surface and scroll structure copied from T3 ThreadDetailsCard; placement is supplied by ll3nn.
export function ThreadDetailsCard({children,height,onContextMenu}:{children:ReactNode;height?:number;onContextMenu?:MouseEventHandler<HTMLDivElement>}){
 const mode='inline' as 'inline'|'popover'; const placement=height!==undefined
  const card = (
    <div
      className={cn(
        "dropdown-glass isolate contain-paint grid max-h-full grid-rows-[minmax(0,1fr)] overflow-hidden rounded-2xl",
        mode === "popover" &&
          "max-h-[min(calc(100dvh-6.5rem),calc(var(--available-height,100dvh)-1rem))]",
      )}
      style={placement ? { maxHeight: height } : undefined}
      onContextMenu={onContextMenu}
      data-thread-details-card
    >
      <ScrollArea scrollFade className="min-h-0">
        <div >{children}</div>
      </ScrollArea>
    </div>
  );
  return card;
}
