// © math.epi
// 掛載題庫 → 講義：把題庫（exam-bank v1，和考卷排版工作台同一種檔）的題目放進講義。
// 選題視窗、讀檔、密碼、雲端、線上登入都在 bank-picker.js（建置產物，正本在 math-epi/exam-layout 的 staging-src/bank/），這個檔只管「講義要怎麼放」。
(function(){
'use strict';
const $id=i=>document.getElementById(i);
const MATH=/(\$\$[\s\S]*?\$\$|\$(?:\\.|[^$\\])*\$)/;
const BLANK='\\underline{\\hspace{3em}}';
/* 題庫裡直接打的符號：編譯用的字型沒有，或在數學式裡不能直接用，換成 LaTeX 指令 */
const SYM={'∴':'\\therefore','∵':'\\because','×':'\\times','÷':'\\div','±':'\\pm','−':'-','‐':'-','≤':'\\le','≥':'\\ge','≯':'\\not>','≠':'\\ne','≈':'\\approx','≡':'\\equiv','≐':'\\doteq','≺':'\\prec','≻':'\\succ','∈':'\\in','∉':'\\notin','⊂':'\\subset','⊃':'\\supset','⊆':'\\subseteq','⊄':'\\not\\subset','⊁':'\\nsucc','∩':'\\cap','∪':'\\cup','∧':'\\wedge','∨':'\\vee','∀':'\\forall','∃':'\\exists','∤':'\\nmid','∠':'\\angle','⊥':'\\perp','△':'\\triangle','∆':'\\Delta','∞':'\\infty','∫':'\\int','√':'\\surd','∕':'/','⋅':'\\cdot','∗':'*','⊕':'\\oplus','⊝':'\\ominus',
  '→':'\\to','←':'\\leftarrow','↑':'\\uparrow','↓':'\\downarrow','↗':'\\nearrow','↘':'\\searrow','↙':'\\swarrow','↖':'\\nwarrow','⇒':'\\Rightarrow','⟹':'\\Rightarrow','⇔':'\\Leftrightarrow','⇓':'\\Downarrow','…':'\\ldots','⋯':'\\cdots','′':"{}'",'″':"{}''",'℃':'{}^{\\circ}\\mathrm{C}','℉':'{}^{\\circ}\\mathrm{F}','°':'{}^{\\circ}','˚':'{}^{\\circ}','ℝ':'\\mathbb{R}','ℤ':'\\mathbb{Z}','ℕ':'\\mathbb{N}','ℚ':'\\mathbb{Q}',
  'α':'\\alpha','β':'\\beta','θ':'\\theta','π':'\\pi','φ':'\\varphi','ω':'\\omega','Ω':'\\Omega','Μ':'\\mathrm{M}','Г':'\\Gamma','Ʃ':'\\Sigma','½':'\\frac{1}{2}','²':'{}^{2}','³':'{}^{3}','´':"{}'"};
'₀₁₂₃₄₅₆₇₈₉'.split('').forEach((c,i)=>{SYM[c]='{}_{'+i+'}';});
'⁰¹²³⁴⁵⁶⁷⁸⁹'.split('').forEach((c,i)=>{SYM[c]='{}^{'+i+'}';});
SYM['⁻']='{}^{-}';SYM['⁺']='{}^{+}';
/* 中文字型也沒有的字：換成意思相同、印得出來的寫法 */
const ALT={'━':'─','█':'■','✽':'＊','⨁':'⊕','․':'.','﹑':'、','﹒':'．','﹕':'：','﹗':'！','㊿':'(50)'};
[...'❶❷❸❹❺❻❼❽❾❿'].forEach((c,i)=>{ALT[c]='〔'+(i+1)+'〕';});[...'➊➋➌➍➎➏➐➑➒➓'].forEach((c,i)=>{ALT[c]='〔'+(i+1)+'〕';});
const ALT_RE=new RegExp('['+Object.keys(ALT).join('')+']','g');
/* 排版時看不到的字元（零寬、方向記號、組合用橫線） */
const HIDDEN=/[\u200b-\u200f\u202a-\u202e\u2060\ufeff\u0304]/g;
/** 數學式：\text{…} 裡面不動，其他地方的中文、圈號等放進 \text{}。 */
function mathFix(t){
  const box=/\\(?:text|textrm|textbf|mbox)\{(?:[^{}]|\{[^{}]*\})*\}/g,one=s=>s.replace(/\\blank(?![a-zA-Z])/g,()=>BLANK).replace(/[^\x00-\x7f]+/g,r=>{
    let out='',txt='';const flush=()=>{if(txt)out+='\\text{'+txt+'}';txt='';};
    for(const c of r)if(SYM[c]){flush();out+=SYM[c]+' ';}else if(/[\s\u2000-\u200a]/.test(c)){flush();out+='\\ ';}else txt+=c;
    flush();return out;
  });
  let out='',at=0;for(const m of t.matchAll(box)){out+=one(t.slice(at,m.index))+m[0];at=m.index+m[0].length;}
  return out+one(t.slice(at));
}
/** 一般文字：空格換成底線，符號換成數學式，跳脫 LaTeX 特殊字元；一行一段。 */
function textFix(t){
  let out='',run='';const flush=()=>{if(run)out+='$'+run.trim()+'$';run='';};
  // 前一段或後一段可能就是數學式，$ 相連會被預覽看成 $$，所以空格兩邊留空白
  for(const p of t.replace(HIDDEN,'').split(/(\\blank(?![a-zA-Z]))/)){
    if(p==='\\blank'){flush();out+=' $'+BLANK+'$ ';continue;}
    for(const c of p)if(SYM[c])run+=SYM[c]+' ';else{flush();out+=c;}
    flush();
  }
  return out.replace(/(?<!\\)([%&#])/g,'\\$1').replace(/[ \t]*\n\s*/g,'\n\n');
}
function toTex(s){
  return String(s||'').replace(ALT_RE,c=>ALT[c]).split(MATH).map((t,i)=>i%2?(t.startsWith('$$')?'$$'+mathFix(t.slice(2,-2))+'$$':'$'+mathFix(t.slice(1,-1))+'$'):textFix(t)).join('').trim();
}
/** 行內數學式首尾相連（$a$$b$）時中間補空白，否則預覽會看成獨立算式。 */
function joinFix(s){
  let out='',last=false;
  for(const [i,t] of s.split(MATH).entries()){if(!t){continue;}if(i%2){out+=(last?' ':'')+t;last=true;}else{out+=t;last=false;}}
  return out;
}
const tex=s=>joinFix(toTex(s));

/* ── 圖 ── */
function addFig(p,name,made){
  const same=p.image?f=>f.kind==='image'&&f.data===p.image:f=>f.kind!=='image'&&f.body===p&&(f.scale||1)===1;
  let f=state.figs.find(same);
  if(!f){
    f={id:state.nextFig++,name,body:'',svg:'',notes:'',scale:1};
    if(p.image)Object.assign(f,{kind:'image',data:p.image,file:'img-'+f.id+(p.image.startsWith('data:image/png')?'.png':'.jpg'),width:p.w?Math.max(15,Math.min(90,Math.round(p.w/7))):50});
    else{f.body=p;figEnsureSvg(f);}
    state.figs.push(f);made.push(f.id);
  }
  return {f,tag:'{{fig:'+f.id+'}}'};
}
/** 圖的寬度（公分）；預覽圖 1 公分＝40 單位。量不出來回傳 0。 */
const CM=(()=>{try{const m=/viewBox="[\d.\-]+ [\d.\-]+ ([\d.]+)/.exec(tikzToSvg('\\draw (0,0)--(10,0);')),n=/viewBox="[\d.\-]+ [\d.\-]+ ([\d.]+)/.exec(tikzToSvg('\\draw (0,0)--(20,0);'));return (n[1]-m[1])/10;}catch(e){return 0;}})();
const figCm=f=>{const m=/viewBox="[\d.\-]+ [\d.\-]+ ([\d.]+)/.exec(f.svg||'');return m&&CM?m[1]/CM:0;};

/* ── 選項 ── */
const letter=i=>'('+String.fromCharCode(65+i)+') ';
/** 估計排出來有幾個中文字寬，用來決定選項要不要排在同一行。 */
function width(t){
  if(/\\begin\{/.test(t))return 99;
  let n=0;
  t.split(MATH).forEach((p,i)=>{
    if(i%2)p=p.replace(/^\$+|\$+$/g,'').replace(/\\mathrel\{(?:[^{}]|\{[^{}]*\})*\}|\\npar(?![a-zA-Z])/g,'xx').replace(/\\d?t?frac\s*(\{(?:[^{}]|\{[^{}]*\})*\})\s*(\{(?:[^{}]|\{[^{}]*\})*\})/g,(m,a,b)=>a.length>b.length?a:b).replace(/\\[a-zA-Z]+\s*/g,'x').replace(/[{}^_\s]/g,'');
    for(const c of p)n+=c.charCodeAt(0)>0x2e7f?1:.55;
  });
  return n;
}
function optionsTex(x,made){
  const n=Math.max(x.options.length,x.optionFigures.length),opts=Array.from({length:n},(_,i)=>tex(x.options[i]).replace(/\n+/g,' '));
  const figs=Array.from({length:n},(_,i)=>x.optionFigures[i]?addFig(x.optionFigures[i],'題庫 '+x.id+' 選項 '+String.fromCharCode(65+i),made):null);
  if(figs.some(Boolean)){
    // 圖的選項並排：照最寬的一張決定一列放幾個
    const w=Math.max(...figs.map(g=>g?g.f.kind==='image'?6:figCm(g.f)||99:0)),cols=w<=4.4?3:w<=7?2:1;
    const cell=i=>letter(i)+opts[i]+(figs[i]?'\n\n'+figs[i].tag:'');
    if(cols===1)return opts.map((o,i)=>cell(i)).join('\n\n');
    const cw=cols===3?4.8:7.4,rows=[];
    for(let i=0;i<n;i+=cols)rows.push(Array.from({length:cols},(_,k)=>i+k<n?letter(i+k)+opts[i+k]+(figs[i+k]?' '+figs[i+k].tag:''):'').join(' & ')+' \\\\');
    return '\\begin{tabular}{'+Array(cols).fill('m{'+cw+'cm}').join('')+'}\n'+rows.join('\n')+'\n\\end{tabular}';
  }
  const W=opts.map(o=>width(o)+2),sum=W.reduce((a,b)=>a+b+2,0);
  return opts.map((o,i)=>letter(i)+o).join(sum<=33?'　　':'\n\n');
}

/* ── 一題 → 講義的一個區塊 ── */
const OPT_KEY='handout-bank-opt';
let opt={kind:'example',ans:true,sol:true,src:false};
try{const o=JSON.parse(localStorage.getItem(OPT_KEY)||'{}');if(o.kind==='practice')opt.kind='practice';['ans','sol','src'].forEach(k=>{if(typeof o[k]==='boolean')opt[k]=o[k];});}catch(e){}
const saveOpt=()=>{try{localStorage.setItem(OPT_KEY,JSON.stringify(opt));}catch(e){}};
function toBlock(x,o,made){
  const parts=[tex(x.stem)],nm='題庫 '+x.id;
  x.figures.forEach(p=>parts.push(addFig(p,nm+' 附圖',made).tag));
  if(x.table)parts.push(tableTex(x.table.map(r=>r.map(tex)),{border:'full'}));
  if(x.options.length||x.optionFigures.some(Boolean))parts.push(optionsTex(x,made));
  const b=newBlock(o.kind),ans=o.ans?tex(x.answer):'';
  b.title=o.src&&x.source?'（'+x.source.replace(/[\\{}$&#^_~%]/g,' ').trim()+'）':'';
  b.body=parts.join('\n\n');
  if(o.kind==='practice')b.psol=ans;else b.ans=ans;
  b.sol=o.sol?[tex(x.solution),...x.solutionFigures.map(p=>addFig(p,nm+' 詳解附圖',made).tag)].filter(Boolean).join('\n\n'):'';
  b.collapsed=true;
  b.bank={id:x.id,...(x.locked?{locked:true}:{})}; // locked：加密或線上題庫的題，不存進個人題庫（那裡的備份檔沒有密碼）
  return b;
}
const HOST={
  h,GD_ON,GD_API,GD_API_KEY,gdLoad,gdToken,gdFetch,gdErrText,gdPick,
  dark:()=>getComputedStyle(document.documentElement).colorScheme==='dark',
  doc:'講義',
  html:t=>texToHtml(tex(t)),
  figure(tikz,box){
    let sv='';try{sv=tikzToSvg(tikz);}catch(e){}
    if(!sv)return false;
    const show=()=>{const el=mathSvg(sv);if(el){el.style.maxWidth='100%';el.style.height='auto';box.replaceChildren(el);}};
    if(window.MathJax&&MathJax.startup)MathJax.startup.promise.then(show);else box.append(h('img',{src:svgUrl(sv),alt:''}));
    return true;
  },
  table(rows){const d=h('div',{class:'pv-tabw'});d.innerHTML=texToHtml(tableTex(rows.map(r=>r.map(tex)),{border:'full'}));return d;},
  typeset:el=>typeset(el),
  used:()=>new Set(state.blocks.map(b=>b.bank&&b.bank.id).filter(Boolean)),
  options(){
    const kind=h('select',{id:'bkKind','aria-label':'放成例題或類題',onchange:()=>{opt.kind=kind.value;saveOpt();}},h('option',{value:'example'},'放成'+L('example')),h('option',{value:'practice'},'放成'+L('practice')));kind.value=opt.kind;
    const box=(k,label)=>{const i=h('input',{type:'checkbox',id:'bkOpt-'+k,checked:opt[k],onchange:()=>{opt[k]=i.checked;saveOpt();}});return h('label',{},i,label);};
    return h('span',{class:'bkho'},kind,box('ans','答案'),box('sol','詳解'),box('src','出處'));
  },
  add(list){
    const figs=[],blocks=list.map(x=>toBlock(x,opt,figs)),ids=new Set(blocks.map(b=>b.id));
    state.blocks.push(...blocks);if(window.QB)QB.assignCodes();changedAll();renderLib();
    const el=document.querySelector('#blocks > .blk[data-bid="'+blocks[0].id+'"]');if(el)el.scrollIntoView({block:'start'});
    return {note:'放在講義最後面，可以再拖曳調整順序。',undo(){
      state.blocks=state.blocks.filter(b=>!ids.has(b.id));
      const text=JSON.stringify(state.blocks);state.figs=state.figs.filter(f=>!figs.includes(f.id)||text.includes('{{fig:'+f.id+'}}'));
      changedAll();renderLib();
    }};
  }
};
window.HandoutBank={toBlock,tex}; // 測試用
if(!window.BankPicker){console.warn('掛載題庫的程式沒有載入');return;}
const picker=window.BankPicker(HOST);
document.head.append(h('style',{},'.bkho{display:inline-flex;flex-wrap:wrap;gap:6px 14px;align-items:center;font-size:13.5px}.bkho label{display:inline-flex;gap:5px;align-items:center;cursor:pointer}.bkho select{background:#14284D;color:#EAF2FF;border:1px solid rgba(159,180,214,.45);border-radius:7px;padding:5px 8px}#bankDlg .bkbody p{margin:3px 0}'));
const btn=h('button',{type:'button',class:'btn',id:'btnMount',title:'從題庫檔或線上題庫挑題，放進這份講義',onclick:()=>picker.open()},'🗂 掛載題庫');
($id('btnBank')||$id('btnLib')).after(btn);
})();
