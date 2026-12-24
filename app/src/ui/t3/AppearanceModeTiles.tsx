import {cn} from './cn'
import {ThemeWireframe,type ThemeCardPreviewColors} from './ThemeWireframe'
import type {Theme} from '../../core/commands'
type ThemeMode=Theme
const colors:Record<'light'|'dark',ThemeCardPreviewColors>={
 light:{sidebar:'#fafafa',surface:'#ffffff',accentSurface:'#f4f4f5',messageSurface:'#e4e4e7',canvas:'#fcfcfc',accent:'#f4f4f5',messageAction:'#4f46e5'},
 dark:{sidebar:'#0f0f10',surface:'#121212',accentSurface:'#27272a',messageSurface:'#27272a',canvas:'#0a0a0a',accent:'#1c1c1f',messageAction:'#8b9cff'}
}
export function AppearanceModeTiles({appearanceMode,setMode}:{appearanceMode:Theme;setMode:(mode:Theme)=>void}){
 const wireframeColors=(mode:'light'|'dark')=>colors[mode]
  const renderWireframe = (mode: ThemeMode) => (
    <ThemeWireframe
      className="h-[8.75rem] max-sm:h-20"
      panes={
        mode === "system"
          ? [
              { clip: "left", colors: wireframeColors("light") },
              { clip: "right", colors: wireframeColors("dark") },
            ]
          : [{ colors: wireframeColors(mode === "dark" ? "dark" : "light") }]
      }
    />
  );

  const renderModeTiles = () => (
    <div aria-label={"Appearance mode"} className="grid w-full grid-cols-3 gap-3" role="group">
      {(["system", "light", "dark"] as const).map((mode) => {
        const isActive = appearanceMode === mode;
        return (
          <button
            aria-label={
              mode === "system"
                ? "Follow the system appearance"
                : mode === "light"
                  ? "Use light mode"
                  : "Use dark mode"
            }
            aria-pressed={isActive}
            className={cn(
              // The accent ring marks the picked tile; focus is a neutral ring set inside it with a gap.
              "flex cursor-pointer flex-col items-stretch gap-1.5 rounded-xl border p-2 outline-none transition-colors focus-visible:outline-2 focus-visible:outline-solid focus-visible:-outline-offset-7 focus-visible:outline-foreground/60",
              isActive
                ? "border-transparent bg-accent/30 ring-2 ring-inset ring-ring forced-colors:bg-[Highlight]"
                : "border-border/70 bg-card/60 hover:bg-accent/10",
            )}
            key={mode}
            onClick={() => setMode(mode)}
            type="button"
          >
            {renderWireframe(mode)}
            <span
              className={cn(
                "flex items-center justify-center text-xs font-medium",
                isActive ? "text-foreground" : "text-muted-foreground",
              )}
            >
              {mode === "system" ? "System" : mode === "light" ? "Light" : "Dark"}
            </span>
          </button>
        );
      })}
    </div>
  );
 return renderModeTiles()
}
