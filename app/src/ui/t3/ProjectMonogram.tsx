import {SquareDashedIcon} from 'lucide-react'
import {projectMonogram} from './projectMonogramText'
type ProjectIconColor = "neutral"|"gray"|"red"|"orange"|"amber"|"yellow"|"lime"|"green"|"emerald"|"teal"|"cyan"|"sky"|"blue"|"indigo"|"violet"|"purple"|"fuchsia"|"pink"|"rose";
const palette={neutral:"text-sidebar-muted-foreground",gray:"text-gray-600 dark:text-gray-400",red:"text-red-600 dark:text-red-400",orange:"text-orange-600 dark:text-orange-400",amber:"text-amber-600 dark:text-amber-400",yellow:"text-yellow-600 dark:text-yellow-400",lime:"text-lime-600 dark:text-lime-400",green:"text-green-600 dark:text-green-400",emerald:"text-emerald-600 dark:text-emerald-400",teal:"text-teal-600 dark:text-teal-400",cyan:"text-cyan-600 dark:text-cyan-400",sky:"text-sky-600 dark:text-sky-400",blue:"text-blue-600 dark:text-blue-400",indigo:"text-indigo-600 dark:text-indigo-400",violet:"text-violet-600 dark:text-violet-400",purple:"text-purple-600 dark:text-purple-400",fuchsia:"text-fuchsia-600 dark:text-fuchsia-400",pink:"text-pink-600 dark:text-pink-400",rose:"text-rose-600 dark:text-rose-400"} as const;
const projectIconColorClassName = (color: ProjectIconColor) => palette[color];
export function generatedProjectColor(name:string):ProjectIconColor {
 const colors=Object.keys(palette).filter(c=>c!=="neutral") as ProjectIconColor[];
 let hash=0;for(const c of name.normalize("NFKC").trim().toLocaleLowerCase("en-US")||"project")hash=(hash*31+c.codePointAt(0)!)%colors.length;
 return colors[hash%colors.length]!;
}
import { cn } from "./cn";

const monogramSegmenter = new Intl.Segmenter(undefined, { granularity: "grapheme" });

export function ProjectMonogram({
  text,
  color,
  className,
}: {
  readonly text: string;
  readonly color: ProjectIconColor;
  readonly className?: string | undefined;
}) {
  // Wrap the tile to avoid menu/button SVG margin trimming.
  return (
    <span
      aria-hidden="true"
      data-slot="project-monogram"
      className={cn("inline-flex size-4 shrink-0 items-center justify-center", className)}
    >
      <svg
        viewBox="0 0 16 16"
        className={cn(
          "size-full overflow-hidden rounded-[25%] font-mono select-none",
          projectIconColorClassName(color),
        )}
        style={{
          backgroundColor: "color-mix(in srgb, currentColor 14%, transparent)",
        }}
      >
        <text
          x="8"
          y="10.8"
          textAnchor="middle"
          fill="currentColor"
          className="font-mono"
          fontSize="8.25"
          fontWeight="700"
          textLength={Array.from(monogramSegmenter.segment(text)).length === 1 ? 6 : 12}
          lengthAdjust="spacingAndGlyphs"
          textRendering="geometricPrecision"
        >
          {text}
        </text>
      </svg>
    </span>
  );
}

// The same name-derived identity is used by rows, breadcrumbs and project menus.
export function ProjectIdentity({name}:{name?:string}){
 return name===undefined?<SquareDashedIcon className="size-4 shrink-0" aria-hidden="true"/>:<ProjectMonogram text={projectMonogram(name)} color={generatedProjectColor(name)}/>
}
