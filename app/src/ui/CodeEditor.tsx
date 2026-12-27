import {useRef,useState} from 'react'
import {Check,ChevronDown,Code2,FileJson,FileText,Terminal,Search} from 'lucide-react'
import {Popover,PopoverTrigger,PopoverPopup} from './t3/popover'
import {Input} from './t3/input'
import {detectCodeLanguage,type Code} from '../core/structured'

const languages=[['auto','Auto detect'],['text','Plain text'],['asm','Assembly'],['bash','Bash'],['c','C'],['cpp','C++'],['csharp','C#'],['css','CSS'],['dart','Dart'],['diff','Diff'],['dockerfile','Dockerfile'],['elixir','Elixir'],['go','Go'],['graphql','GraphQL'],['haskell','Haskell'],['html','HTML'],['java','Java'],['javascript','JavaScript'],['json','JSON'],['jsx','JSX'],['kotlin','Kotlin'],['lua','Lua'],['markdown','Markdown'],['php','PHP'],['powershell','PowerShell'],['python','Python'],['r','R'],['ruby','Ruby'],['rust','Rust'],['scala','Scala'],['scss','SCSS'],['sql','SQL'],['svelte','Svelte'],['swift','Swift'],['systemverilog','SystemVerilog'],['toml','TOML'],['tsx','TSX'],['typescript','TypeScript'],['verilog','Verilog'],['xml','XML'],['yaml','YAML']]
const labelFor=(language:string)=>languages.find(([id])=>id===language)?.[1]??language
function LanguageIcon({language}:{language:string}){
 const Icon=language==='json'?FileJson:language==='text'||language==='markdown'?FileText:['bash','powershell'].includes(language)?Terminal:Code2
 return <Icon aria-hidden="true" size={14}/>
}
export function CodeLanguagePicker({language,onChange}:{language:string;onChange:(language:string)=>void}){
 const [open,setOpen]=useState(false),[query,setQuery]=useState('')
 const choices=(languages.some(([id])=>id===language)?languages:[...languages,[language,language]]).filter(pair=>pair.join(' ').toLowerCase().includes(query.trim().toLowerCase()))
 const choose=(id:string)=>{onChange(id);setOpen(false);setQuery('')}
 return <Popover open={open} onOpenChange={v=>{setOpen(v);if(!v)setQuery('')}}>
  <PopoverTrigger className="code-language-trigger" aria-label="Code language"><LanguageIcon language={language}/><span>{labelFor(language)}</span><ChevronDown size={12}/></PopoverTrigger>
  <PopoverPopup aria-label="Choose code language" width="sm" padding="compact" align="start">
   <div className="code-language-search"><Search size={14}/><Input nativeInput autoFocus aria-label="Search languages" placeholder="Search languages" value={query} onChange={e=>setQuery(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&choices.length){e.preventDefault();choose(choices[0][0])}}}/></div>
   <div className="code-language-options">{choices.map(([id,label])=><button type="button" key={id} aria-label={label} aria-pressed={id===language} onClick={()=>choose(id)}><LanguageIcon language={id}/><span>{label}</span>{id===language&&<Check aria-hidden size={14}/>}</button>)}{!choices.length&&<p className="muted">No matching languages</p>}</div>
  </PopoverPopup>
 </Popover>
}
type Token={text:string;kind?:string}
// Lightweight, offline lexical highlighting. Not a parser or code execution engine.
function tokenize(source:string,language:string):Token[]{
 if(language==='text')return [{text:source}]
 const hash=['bash','python','ruby','r','powershell','yaml','toml','dockerfile','perl'].includes(language)
 const json=language==='json'
 const comment=json?'':hash?'#[^\\n]*|':language==='sql'?'--[^\\n]*|\\/\\*[\\s\\S]*?\\*\\/|':'\\/\\/[^\\n]*|\\/\\*[\\s\\S]*?\\*\\/|'
 const keywords=json?'true|false|null':language==='bash'?'if|then|else|fi|for|in|do|done|case|esac|echo|export|function|return|set|local|exit':language==='python'?'def|class|import|from|as|return|if|elif|else|for|in|while|try|except|finally|with|pass|None|True|False|async|await|yield':language==='sql'?'SELECT|FROM|WHERE|JOIN|ON|AS|GROUP|BY|ORDER|INSERT|UPDATE|DELETE|CREATE|TABLE|NULL|AND|OR':'const|let|var|function|return|if|else|for|while|class|import|export|from|def|async|await|true|false|null|None|True|False|struct|enum|public|private|static|int|void|new|fn|impl|use|package|func|val|fun|interface|type'
 const pattern=new RegExp(comment+'"(?:\\\\.|[^"\\\\])*"|\\x27(?:\\\\.|[^\\x27\\\\])*\\x27|\\b(?:'+keywords+')\\b|\\b\\d+(?:\\.\\d+)?\\b',language==='sql'?'gi':'g')
 const tokens:Token[]=[];let offset=0
 for(const match of source.matchAll(pattern)){const text=match[0],index=match.index!;if(index>offset)tokens.push({text:source.slice(offset,index)});tokens.push({text,kind:/^(\/\/|\/\*|#|--)/.test(text)?'comment':/^["']/.test(text)?'string':/^\d/.test(text)?'number':'keyword'});offset=index+text.length}
 if(offset<source.length)tokens.push({text:source.slice(offset)})
 return tokens
}
export function CodeEditor({value,onChange,readOnly,theme}:{value:Code;onChange:(value:Code)=>void;readOnly:boolean;theme?:'light'|'dark'}){
 const [composing,setComposing]=useState(false),[copied,setCopied]=useState(false),[error,setError]=useState('')
 const mirror=useRef<HTMLPreElement>(null),gutter=useRef<HTMLPreElement>(null)
 const language=value.language==='auto'?detectCodeLanguage(value.source):value.language
 const highlight=(source:string)=>tokenize(source,language).map((t,i)=>t.kind?<span className={'syntax-'+t.kind} key={i}>{t.text}</span>:t.text)
 const sync=(el:HTMLTextAreaElement)=>{if(mirror.current){mirror.current.scrollTop=el.scrollTop;mirror.current.scrollLeft=el.scrollLeft}if(gutter.current)gutter.current.scrollTop=el.scrollTop}
 const rows=Math.min(20,Math.max(3,value.source.split('\n').length+1))
 return <div className="code-frame unified-code" data-code-theme={theme}>
  <header className="structured-toolbar">{readOnly?<span><LanguageIcon language={language}/>{labelFor(language)}</span>:<><CodeLanguagePicker language={value.language} onChange={language=>onChange({...value,language})}/><button type="button" aria-pressed={value.wrap} onClick={()=>onChange({...value,wrap:!value.wrap})}>Wrap</button><button type="button" aria-pressed={value.numbers} onClick={()=>onChange({...value,numbers:!value.numbers})}>Numbers</button><button type="button" onClick={()=>onChange({...value,collapsed:!value.collapsed})}>{value.collapsed?'Expand':'Collapse'}</button></>}
  <button type="button" onClick={async()=>{try{await navigator.clipboard.writeText(value.source);setCopied(true);setError('')}catch(e){setError(String(e))}}}>{copied?'Copied':'Copy code'}</button></header>
  {!value.collapsed&&(readOnly?<pre className={value.wrap?'code-wrap':''}><code>{value.numbers?value.source.split('\n').map((line,i)=><span className="code-line" key={i}><span className="line-number" aria-hidden="true">{i+1}</span>{highlight(line)}{'\n'}</span>):highlight(value.source)}</code></pre>:<div className="code-edit-stack" data-wrap={value.wrap} data-composing={composing} data-numbers={value.numbers} style={{'--code-rows':rows} as React.CSSProperties}>
    {value.numbers&&<pre className="code-edit-gutter" ref={gutter} aria-hidden="true">{value.source.split('\n').map((_,i)=>i+1).join('\n')}</pre>}
    <div className="code-edit-body"><pre ref={mirror} className="code-highlight-mirror" aria-hidden="true">{highlight(value.source)}{'\n'}</pre>
    <textarea aria-label="Code source" className="code-editor" spellCheck={false} autoCorrect="off" autoCapitalize="off" wrap={value.wrap?'soft':'off'} value={value.source} rows={rows} onScroll={e=>sync(e.currentTarget)} onCompositionStart={()=>setComposing(true)} onCompositionEnd={()=>setComposing(false)} onChange={e=>onChange({...value,source:e.target.value})}/></div>
   </div>)}
  {error&&<p role="alert">{error}</p>}
 </div>
}
