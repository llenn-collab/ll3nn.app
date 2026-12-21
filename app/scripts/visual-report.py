from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
import shutil,json,html
root=Path('out/upgrade-evidence')
kit=Path('../upgrade-handoff/T3 Code/T3-Code-Design-Kit')
refs={'sidebar':'02-nightly-sidebar','settings':'03-settings','palette':'04-command-palette','chips':'07-inline-context-styling','composer':'06-composer','review':'11-source-control-diffs-and-reviews','shell':'17-app-shell-windows-and-overlays'}
for family,folder in refs.items():
 for theme in ('dark','light'):
  shutil.copyfile(kit/folder/f'rendered-{theme}.png',root/f'kit-{family}-{theme}.png')
def crop(im,box):
 return im.crop(tuple(round(x*2) for x in box))
def scaled(im,maxw=680,maxh=800):
 im=im.copy();im.thumbnail((maxw,maxh));return im
# CSS-coordinate crops derived from actual measured rectangles. Each crop remains 2x until layout.
for theme in ('light','dark'):
 for stage in ('before','after'):
  im=Image.open(root/f'{stage}-1280-canvas-{theme}.png').convert('RGB')
  m=json.loads((root/f'{stage}-1280-metrics-{theme}.json').read_text())
  crop(im,(0,0,256,800)).save(root/f'{stage}-sidebar-{theme}.png')
  r=m['text'];crop(im,(r['x']-5,r['y']-75,r['x']+r['width']+10,r['y']+r['height']+24)).save(root/f'{stage}-chips-{theme}.png')
  # Existing screenshot bounds of modal are centered in the viewport. Crop enough chrome around the panel.
  for surface,box in [('settings',(100,50,1180,800)),('palette',(330,75,950,530)),('review',(90,50,1190,795))]:
   crop(Image.open(root/f'{stage}-1280-{surface}-{theme}.png').convert('RGB'),box).save(root/f'{stage}-{surface}-crop-{theme}.png')
 for family in ('sidebar','chips','settings','palette','review'):
  suffix=family if family in ('sidebar','chips') else family+'-crop'
  paths=[root/f'kit-{family}-{theme}.png',root/f'before-{suffix}-{theme}.png',root/f'after-{suffix}-{theme}.png']
  imgs=[scaled(Image.open(p).convert('RGB'),640,780) for p in paths]
  w=3*660;h=max(i.height for i in imgs)+72
  board=Image.new('RGB',(w,h),'#ededed');draw=ImageDraw.Draw(board)
  font=ImageFont.truetype('/System/Library/Fonts/Supplemental/Arial.ttf',20)
  for i,(label,img) in enumerate(zip(['T3 specimen','v0.1.0 actual','v0.2.0 actual'],imgs)):
   draw.text((i*660+12,14),label,fill='#111111',font=font);board.paste(img,(i*660+10,48))
  board.save(root/f'comparison-{family}-{theme}.png')
parts=['<!doctype html><meta charset="utf-8"><title>ll3nn upgrade visual evidence</title><style>body{font:16px -apple-system,sans-serif;max-width:1250px;margin:40px auto;padding:0 24px;background:#f4f4f5;color:#161616}img{max-width:100%;height:auto;border:1px solid #bbb;border-radius:8px}h2{margin-top:40px}a{color:#1556a5}code{background:#e7e7e7;padding:2px 4px}.grid{display:grid;grid-template-columns:1fr 1fr;gap:14px}.grid figure{margin:0}figcaption{font-size:13px;margin-bottom:4px}</style><h1>ll3nn visual evidence · upgrade B</h1><p>Actual packaged Electron screenshots of the same disposable schema-2 fixture, CSS viewports 1280 × 800 and 900 × 650 at device pixel ratio 2 (CDP viewport override). The T3 kit supplied portable rendered reference specimens; their original scales vary. Comparison boards are resized for viewing; source images and measured CSS rectangles are retained. Native window controls are not part of the renderer screenshot.</p>']
notes={'sidebar':'52px header, 256px sidebar; 32px rows; 8px radius; fixed footer, one search entry, separate New and row menu. T3 Nightly branding/artwork deliberately omitted.','chips':'Reference contract: 1em glyph, 0.2em gap, normal leading, no background, semantic ink. Measured v0.1.0: 15px font, 14px icon, 23.25px chip line-height. v0.2.0: 14px font and icon, normal line-height, correct cyan #0d9ab4 dark / #006d80 light; separately verified 18px font/icon.','settings':'240px navigation at wide viewport, 48px header, 24px content padding, 16px title, 12px/16px row padding; actual ll3nn controls differ from T3 settings.','palette':'576px × max 420px, 8px outer inset, 20px kbd, 28px row minimum. ll3nn actions differ.','review':'Adapted semantic added/removed word differences plus three original/current/submitted panes; stacked at narrow viewport. T3 code-diff layout intentionally not copied.','composer':'Focused text box 16px radius, 14px type, 1.625 line-height; toolbar now adjacent, no placement-bar overlap. Box retains world geometry rather than fixed chat width.','shell':'Retained native drag region and ll3nn branding; source visual shell shown as reference.'}
for family in refs:
 parts.append(f'<h2>{html.escape(family.title())}</h2><p>{html.escape(notes[family])}</p><p>Reference: <code>{refs[family]}/rendered-dark.png</code> (and light).</p>')
 if family in ('sidebar','chips','settings','palette','review'):
  for theme in ('dark','light'):parts.append(f'<h3>{theme.title()}</h3><a href="comparison-{family}-{theme}.png"><img src="comparison-{family}-{theme}.png"></a>')
 else:
  parts.append(f'<a href="kit-{family}-dark.png"><img src="kit-{family}-dark.png"></a>')
for size in ('1280','900'):
 for theme in ('dark','light'):
  for surface in ('canvas','settings','palette','review'):
   parts.append(f'<h2>{size}px · {theme} · {surface}</h2><div class="grid">'+''.join(f'<figure><figcaption>{stage}</figcaption><a href="{stage}-{size}-{surface}-{theme}.png"><img src="{stage}-{size}-{surface}-{theme}.png"></a></figure>' for stage in ('before','after'))+'</div>')
parts.append('<h2>Additional verification</h2><p><a href="after-900-18px-chip.png">18px editor/chip rendering</a> · <a href="after-chip-preview.png">Chip preview</a> · <a href="a-menu.png">Workspace menu</a> · <a href="a-confirm.png">Trash confirmation</a> · <a href="a-trash.png">Trash recovery</a></p><p>Visual gaps: not certified pixel identical; portable specimens are not live T3; full VoiceOver traversal, system theme transition, and every interactive state remain unverified. Compare via original files at 100% rather than scaled overview boards.</p>')
(root/'visual-report.html').write_text(''.join(parts))
print('VISUAL_REPORT',root/'visual-report.html',len(list(root.glob('comparison-*.png'))),'boards')
