const $=i=>document.getElementById(i),all=(s,r=document)=>[...r.querySelectorAll(s)],still=matchMedia('(prefers-reduced-motion:reduce)').matches;
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),wait=ms=>new Promise(r=>setTimeout(r,ms));
const make=(tag,props={},...kids)=>{const e=Object.assign(document.createElement(tag),props);e.append(...kids);return e};
const svg=(w,h,body)=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true">${body}</svg>`;
const rect=(x,y,w,h,f,r=0)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}"/>`,dot=(x,y,r,f)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`,line=(d,s,w=3,x='')=>`<path d="${d}" fill="none" stroke="${s}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${x}/>`,shape=(d,f)=>`<path d="${d}" fill="${f}"/>`;
const range=n=>Array.from({length:n},(_,i)=>i);
// A tiny seeded generator, so drawings come out the same on every visit
const seeded=s=>()=>(s=s*16807%2147483647)/2147483647;

/* ---------- corner menus ---------- */
const menus=all('[aria-controls=tocp],[aria-controls=ctp]'),toggle=(b,open)=>{b.setAttribute('aria-expanded',open);$(b.getAttribute('aria-controls')).hidden=!open};
menus.forEach(b=>b.onclick=()=>{const open=b.getAttribute('aria-expanded')!=='true';menus.forEach(m=>toggle(m,m===b&&open))});
document.addEventListener('click',e=>{if(e.target.closest('.pop a')||!e.target.closest('.toc,.say-hi'))menus.forEach(b=>toggle(b,false))});
document.addEventListener('keydown',e=>{if(e.key==='Escape')menus.forEach(b=>{if(b.getAttribute('aria-expanded')==='true'){toggle(b,false);b.focus()}})});

/* ---------- intro: failed attempts, then the one that works ---------- */
(async()=>{const box=$('tries'),tries=['I do APIs, queues, databases, a bit of everything.','I write the part of the app you never see.','I made an operating system once, does that help?'],last='I build backends that stay correct when things fail.';
  const type=async(el,t)=>{if(still){el.textContent=t;return}for(let i=1;i<=t.length;i++){el.textContent=t.slice(0,i);await wait(16)}};
  for(const [i,t] of tries.entries()){const s=make('span');box.append(s,make('br'));await type(s,t);if(!still)await wait(220);s.className='no';if(!still)await wait(160*2**i)}
  const b=make('b');box.append(b);await type(b,last)})();
$('polaroid').onclick=e=>{const b=e.currentTarget;b.setAttribute('aria-expanded',b.getAttribute('aria-expanded')!=='true')};

/* ---------- things on my desk ---------- */
const THINGS={
  plate:['A 20 kg plate. They go on in pairs.',dot(50,50,46,'#2457c5')+dot(50,50,39,'#2f66dc')+`<circle cx="50" cy="50" r="27" fill="none" stroke="#1d47a3" stroke-width="5"/>`+dot(50,50,13,'#d9dde6')+dot(50,50,7,'#70747f')+shape('M18 32A38 38 0 0 1 40 13l3 8a30 30 0 0 0-17 15z','#7fa5f5')],
  phones:['Headphones, for most of the day.',line('M17 58V48a33 33 0 0 1 66 0v10','#2a2c33',8)+line('M21 46a29 29 0 0 1 50-19','#6b6f7c',2.5)+rect(7,52,22,36,'#e2472f',10)+rect(71,52,22,36,'#e2472f',10)+rect(22,55,9,30,'#2a2c33',4)+rect(69,55,9,30,'#2a2c33',4)+rect(11,57,4,20,'#ff8d76',2)],
  book:['A book with a bent spine.',shape('M14 20 70 10l16 66-56 12z','#1f6d4c')+shape('M30 88l56-12 2 7-55 12c-6 1-8-5-3-7z','#f4f0e2')+shape('M14 20l7-1 15 67-6 2z','#154f37')+line('M37 32l26-5M39 41l20-4','#dcebc6',3.5)],
  clapper:['Film night. I pick, you complain.',rect(12,40,76,48,'#2a2c33',4)+`<g transform="rotate(-11 14 38)">${rect(12,24,76,15,'#2a2c33',2)}${range(4).map(i=>shape(`M${20+i*19} 24h9l-7 15h-9z`,'#fff')).join('')}</g>`+line('M22 55h56M22 68h56M48 55v22','#70747f',2)],
  key:['The key that is always the same key.',rect(12,18,76,70,'#1c2aa3',12)+rect(12,12,76,68,'#2a3fe0',12)+rect(20,16,60,53,'#4a5cf0',9)+line('M62 31v14H37m8-9-9 9 9 9','#fff',5)],
  plane:['8,000 in-flight sessions, one summer at IndiGo.',shape('M8 52 90 16 66 84 46 62z','#f5f7fc')+shape('M90 16 46 62l20 22z','#cdd6ea')+shape('M90 16 37 57l2 24 10-16z','#98a7c8')],
  qr:['Scan it and a lab finds its own equipment.',rect(10,10,80,80,'#fff',5)+[[18,18],[60,18],[18,60]].map(([x,y])=>rect(x,y,22,22,'#191a1f')+rect(x+4,y+4,14,14,'#fff')+rect(x+8,y+8,6,6,'#191a1f')).join('')+[[46,18],[46,30],[52,42],[18,46],[30,48],[46,54],[60,46],[74,50],[58,62],[70,60],[62,74],[76,74],[46,70],[50,78]].map(([x,y])=>rect(x,y,6,6,'#191a1f')).join('')],
  card:['Tap it twice. You still pay once.',`<g transform="rotate(-9 50 50)">${rect(6,26,88,54,'#f0a92b',7)}${shape('M6 62 94 36v37a7 7 0 0 1-7 7H13a7 7 0 0 1-7-7z','#f7c04f')}${rect(16,42,15,12,'#fbe7b4',3)}${line('M16 67h30M54 67h10','#7c4f00',3.5)}</g>`],
  watch:['Exponential backoff, the handheld edition.',rect(44,4,12,12,'#70747f',2)+rect(75,17,9,9,'#70747f',2)+dot(50,55,37,'#2a2c33')+dot(50,55,30,'#fbfbf8')+shape('M50 55V29a26 26 0 0 1 22 13z','#e2472f')+line('M50 55 69 44','#2a2c33',3.5)+dot(50,55,4,'#2a2c33')+line('M50 29v3M76 55h-3M50 81v-3M24 55h3','#70747f',2.5)],
  floppy:['Boots a 32-bit OS. Eventually.',shape('M12 12h64l12 12v64H12z','#33363f')+rect(28,12,40,27,'#c9cdd6',2)+rect(54,16,9,19,'#33363f')+rect(22,50,56,38,'#fbfbf8',2)+line('M30 61h40M30 71h28','#2a3fe0',3)]};
{const SPOTS=[[17,22,-8],[14,76,7],[32,50,-5],[67,16,6],[69,82,-7],[84,48,9]],PHONE=[[16,12,-8],[50,7,5],[84,13,8],[16,88,7],[50,94,-5],[84,87,-9]],say=$('thing');let picked=[];
const deal=()=>{const spots=innerWidth<=720?PHONE:SPOTS,pool=Object.keys(THINGS),fresh=pool.filter(k=>!picked.includes(k)),rest=picked.slice();const draw=a=>a.splice(Math.random()*a.length|0,1)[0];
  picked=range(6).map(()=>draw(fresh.length?fresh:rest));
  $('desk').replaceChildren(...picked.map((k,i)=>{const [x,y,r]=spots[i],b=make('button',{type:'button',className:'thing out',innerHTML:svg(100,100,THINGS[k][1])});b.setAttribute('aria-label',THINGS[k][0]);b.style.cssText=`left:${x}%;top:${y}%;rotate:${r}deg;transition-delay:${i*45}ms`;
    setTimeout(()=>b.classList.remove('out'),30);setTimeout(()=>b.style.transitionDelay='',700);
    b.onpointerenter=b.onfocus=b.onclick=()=>say.textContent=THINGS[k][0];
    let s;b.onpointerdown=e=>{s=[e.clientX-(b.dx||0),e.clientY-(b.dy||0)];b.setPointerCapture(e.pointerId);b.classList.add('on')};
    b.onpointermove=e=>{if(s){b.dx=e.clientX-s[0];b.dy=e.clientY-s[1];b.style.translate=`${b.dx}px ${b.dy}px`}};
    b.onpointerup=b.onpointercancel=()=>{s=null;b.classList.remove('on')};return b}));say.textContent='pick something up'};
$('shuffle').onclick=async()=>{all('.thing').forEach(b=>b.classList.add('out'));if(!still)await wait(260);deal()};deal();
let small=innerWidth<=720;addEventListener('resize',()=>{if(small!==innerWidth<=720){small=!small;deal()}})}

/* ---------- drawings on the prints ---------- */
const text=(x,y,t,f,s=14,more='')=>`<text x="${x}" y="${y}" fill="${f}" font-size="${s}" ${more}>${t}</text>`,SANS='font-family="Sans,Helvetica,sans-serif"',VGA='font-family="VGA,monospace"';
const ART={
  opsdesk:()=>'<img src="opsdesk.webp" alt="OpsDesk ticket page with a booking issue, its check-in countdown and activity timeline" loading="lazy">',
  pawsh:()=>'<img src="pawsh.webp" alt="pawsh running commands in a terminal" loading="lazy">',
  payments:()=>{const box=(x,y,t,f,c='#fff')=>rect(x,y,106,38,f,19)+text(x+53,y+25,t,c,16,'text-anchor="middle" '+SANS);return svg(320,200,rect(0,0,320,200,'#f3f1fb')+line('M126 39h60M230 58v42M252 100V58M196 56l-66 46','#191a1f',2.5)+line('M179 33l8 6-8 6M224 93l6 8 6-8M246 66l6-8 6 8M134 92l-5 11 11-2','#191a1f',2.5)+box(20,20,'created','#191a1f')+box(187,20,'processing','#2a3fe0')+box(187,100,'retrying','#f0a92b','#2b1c00')+box(20,100,'captured','#1e6b4a')+line('M73 138v26','#1e6b4a',2.5)+text(20,184,'webhook sent, at least once','#191a1f',15,SANS))},
  infraqr:()=>{const r=seeded(77);let b='';const eye=(x,y)=>rect(x,y,49,49,'#191a1f')+rect(x+7,y+7,35,35,'#fff')+rect(x+14,y+14,21,21,'#191a1f');for(const i of range(21))for(const j of range(21)){if((i<8&&j<8)||(i>12&&j<8)||(i<8&&j>12))continue;if(r()>.52)b+=rect(87+i*7,27+j*7,7.2,7.2,'#191a1f')}return svg(320,200,rect(0,0,320,200,'#f6a623')+rect(74,14,172,172,'#fff',8)+b+eye(87,27)+eye(185,27)+eye(87,125)+rect(40,98,240,4,'#e2472f'))},
  os:()=>svg(320,200,rect(0,0,320,200,'#0000a8')+['Welcome to meechan++ kernel shell!','meechan++> help','Built-in commands:','  help - Show this help','  clear - Clear the screen','  echo &lt;text&gt; - Echo the text','  reboot - Reboot the system','meechan++> _'].map((t,i)=>text(12,27+i*21,t,i===0?'#ffff55':'#fff',19,VGA+' xml:space="preserve"')).join('')),
  elf:()=>{const on=[0,1,2,9,10,18,27,28,36,44];return svg(320,200,rect(0,0,320,200,'#1c2e29')+range(45).map(i=>{const x=20+i%9*32,y=21+(i/9|0)*33,hit=on.includes(i);return `<rect x="${x}" y="${y}" width="25" height="26" rx="2" fill="${hit?'#9be08a':'none'}" stroke="#9be08a" stroke-opacity="${hit?1:.35}" stroke-width="1.5"/>`}).join(''))},
  cuda:()=>{const scene=(c)=>c.map(([d,f])=>shape(d,f)).join(''),hill='M0 130 45 70l30 34 35-50 50 76v70H0z',hill2='M0 160c40-30 80 10 160-20v60H0z';return svg(320,200,rect(0,0,160,200,'#8fb7e8')+scene([[hill,'#48639a'],[hill2,'#2f7d4f']])+dot(118,38,17,'#ffe08a')+`<g transform="translate(160 0)">${rect(0,0,160,200,'#0c0d10')}${line('M0 130 45 70l30 34 35-50 50 76M0 160c40-30 80 10 160-20','#76e24a',2.5)}<circle cx="118" cy="38" r="17" fill="none" stroke="#76e24a" stroke-width="2.5"/></g>`+rect(159,0,2,200,'#fff'))},
  nudge:()=>svg(320,200,rect(0,0,320,200,'#eaf1fd')+rect(20,20,232,48,'#2a3fe0',20)+text(36,50,'call with Ansh next Fri, 11am','#fff',15.5,SANS)+line('M136 76v18m-7-7 7 8 7-8','#191a1f',2.5)+rect(20,104,280,78,'#fff',5)+rect(20,104,7,78,'#1e6b4a')+text(42,136,'Call with Ansh','#191a1f',20,SANS+' font-weight="600"')+text(42,162,'Friday, 11:00 am','#64656d',16,SANS)),
  grades:()=>svg(320,200,rect(0,0,320,200,'#fff8dc')+range(8).map(i=>line(`M0 ${24+i*25}h320`,'#cbd9ee',1.3)).join('')+line('M52 0v200','#e99aa8',1.5)+[['Quiz',62],['Midsem',118],['Project',176]].map(([t,w],i)=>text(64,45+i*50,t,'#191a1f',17,SANS)+rect(130,31+i*50,w*.9,17,'#2a3fe0',2)).join('')+`<rect x="130" y="177" width="166" height="17" rx="2" fill="none" stroke="#2a3fe0" stroke-width="2" stroke-dasharray="5 4"/>`+text(64,191,'Endsem','#191a1f',17,SANS)),
  collatz:()=>{const a=[27];while(a.at(-1)!==1){const n=a.at(-1);a.push(n%2?3*n+1:n/2)}const m=Math.max(...a);return svg(320,200,rect(0,0,320,200,'#fdeae4')+line('M18 12v170h288','#191a1f',1.5)+line(a.map((n,i)=>`${i?'L':'M'}${(20+i*2.54).toFixed(1)} ${(180-n/m*158).toFixed(1)}`).join(''),'#d23f22',2.2))}};
const artOf=k=>make('div',{className:'art',innerHTML:ART[k]()});

/* ---------- the workbench: drag, zoom, open ---------- */
const stage=$('stage'),world=$('world'),WW=2460,WH=1200,GROUPS={all:[0,0,WW,WH],backends:[10,0,960,WH],systems:[950,0,895,WH],tools:[1830,0,630,WH]};
all('article',world).forEach(a=>{a.prepend(artOf(a.dataset.art));const h=a.querySelector('h4'),b=make('button',{type:'button',textContent:h.textContent});h.replaceChildren(b)});
// Blue string joins projects that share a stack
{const pin=id=>{const s=$(id).style,g=k=>parseFloat(s.getPropertyValue(k));return [g('--x')+g('--w')/2+4,g('--y')]},s=make('div',{innerHTML:svg(WW,WH,[['opsdesk','payments'],['payments','infraqr'],['meechan-os','pawsh'],['pawsh','cuda'],['meechan-os','elf'],['nudge','grades'],['grades','collatz']].map(([a,b])=>{const [x,y]=pin(a),[u,v]=pin(b);return `<path d="M${x} ${y}Q${(x+u)/2} ${Math.max(y,v)*.6+Math.min(y,v)*.4+50} ${u} ${v}"/>`}).join(''))}).firstChild;s.setAttribute('class','strings');world.prepend(s)}
let cam={x:0,y:0,s:1},anim=0;
const fitScale=()=>Math.min(stage.clientWidth/WW,stage.clientHeight/WH),phone=()=>innerWidth<=720;
const put=()=>{const W=stage.clientWidth,H=stage.clientHeight,pad=60,w=WW*cam.s,h=WH*cam.s;cam.x=w<W?(W-w)/2:clamp(cam.x,W-w-pad,pad);cam.y=h<H?(H-h)/2:clamp(cam.y,H-h-pad,pad);world.style.transform=`translate(${cam.x}px,${cam.y}px) scale(${cam.s})`};
const go=(to,ms=750)=>{cancelAnimationFrame(anim);if(still||!ms){cam=to;put();return}const from={...cam},t0=performance.now(),step=t=>{const k=clamp((t-t0)/ms,0,1),e=k<.5?4*k**3:1-(-2*k+2)**3/2;const s=from.s*(to.s/from.s)**e,f=Math.abs(to.s-from.s)<1e-4?e:(s-from.s)/(to.s-from.s);cam={s,x:from.x+(to.x-from.x)*f,y:from.y+(to.y-from.y)*f};put();if(k<1)anim=requestAnimationFrame(step)};anim=requestAnimationFrame(step)};
const view=([x,y,w,h],tall)=>{const W=stage.clientWidth,H=stage.clientHeight,s=tall?H/h:w===WW?Math.min(W/w,H/h)*.98:Math.min(W/w,H/h*1.4);return {s,x:tall?-x*s:W/2-(x+w/2)*s,y:H<h*s?-y*s:H/2-(y+h/2)*s}};
const showGroup=(g,ms)=>{all('#tabs button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.g===g));go(view(GROUPS[g],phone()),ms)};
const zoomAt=(px,py,f,ms=0)=>{const s=clamp(cam.s*f,fitScale()*.98,1.8);f=s/cam.s;go({s,x:px-(px-cam.x)*f,y:py-(py-cam.y)*f},ms)};
all('#tabs button').forEach(b=>b.onclick=()=>showGroup(b.dataset.g));
$('zi').onclick=()=>zoomAt(stage.clientWidth/2,stage.clientHeight/2,1.5,300);$('zo').onclick=()=>zoomAt(stage.clientWidth/2,stage.clientHeight/2,1/1.5,300);$('zf').onclick=()=>{all('#tabs button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.g==='all'));go(view(GROUPS.all))};
{const ps=new Map();let moved=0,gap=0;
stage.addEventListener('pointerdown',e=>{if(e.target.closest('.zoom'))return;cancelAnimationFrame(anim);ps.set(e.pointerId,[e.clientX,e.clientY]);if(ps.size===1)moved=0;gap=0});
addEventListener('pointermove',e=>{const p=ps.get(e.pointerId);if(!p)return;const dx=e.clientX-p[0],dy=e.clientY-p[1];moved+=Math.abs(dx)+Math.abs(dy);ps.set(e.pointerId,[e.clientX,e.clientY]);
  if(ps.size===2){const [a,b]=[...ps.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]),r=stage.getBoundingClientRect();cam.x+=dx/2;cam.y+=dy/2;if(gap)zoomAt((a[0]+b[0])/2-r.left,(a[1]+b[1])/2-r.top,d/gap);gap=d}
  else if(moved>6){stage.classList.add('drag');cam.x+=dx;cam.y+=dy;put()}});
const up=e=>{ps.delete(e.pointerId);gap=0;if(!ps.size)stage.classList.remove('drag')};addEventListener('pointerup',up);addEventListener('pointercancel',up);
stage.addEventListener('dragstart',e=>e.preventDefault());
stage.addEventListener('click',e=>{const a=e.target.closest('article');if(a&&(e.detail===0||moved<=6))openProject(a.id)});
stage.addEventListener('wheel',e=>{if(!e.ctrlKey&&!e.metaKey)return;e.preventDefault();const r=stage.getBoundingClientRect();zoomAt(e.clientX-r.left,e.clientY-r.top,Math.exp(-e.deltaY*.01))},{passive:false});
// Keyboard focus brings a print into view
world.addEventListener('focusin',e=>{stage.scrollTo(0,0);if(!e.target.matches(':focus-visible'))return;const a=e.target.closest('article'),s=Math.max(cam.s,.6);go({s,x:stage.clientWidth/2-(a.offsetLeft+a.offsetWidth/2)*s,y:stage.clientHeight/2-(a.offsetTop+a.offsetHeight/2)*s},400)})}
let lastW=0;new ResizeObserver(()=>{if(stage.clientWidth!==lastW){lastW=stage.clientWidth;showGroup('all',0)}else put()}).observe(stage);

/* ---------- dialog ---------- */
const dlg=$('dlg'),openWith=(...kids)=>{$('dlgb').replaceChildren(...kids);if(!dlg.open)dlg.showModal();dlg.scrollTop=0};
$('shut').onclick=()=>dlg.close();dlg.onclick=e=>{if(e.target===dlg||e.target.closest('a[href^="#"]'))dlg.close()};
function openProject(id){const a=$(id),body=a.querySelector('.more').cloneNode(true);body.className='';const t=body.querySelector('[data-term]');if(t)terminal(t);
  openWith(artOf(a.dataset.art),make('div',{className:'in'},make('h3',{id:'dlgt',textContent:a.querySelector('h4').textContent}),make('p',{className:'stack',textContent:a.querySelector('.stack').textContent}),body))}
function terminal(box){const hi='Welcome to meechan++ kernel shell!\n',out=make('pre',{textContent:hi}),inp=make('input',{maxLength:127,spellcheck:false,autocapitalize:'off',autocomplete:'off',enterKeyHint:'go'}),form=make('form',{},make('span',{textContent:'meechan++>'}),inp);inp.setAttribute('aria-label','Shell command');box.append(out,form);
  box.onclick=()=>{if(!String(getSelection()))inp.focus({preventScroll:true})};
  form.onsubmit=e=>{e.preventDefault();const c=inp.value;inp.value='';let t=out.textContent+'meechan++> '+c+'\n';
    if(c==='help')t+='Built-in commands:\n  help - Show this help\n  clear - Clear the screen\n  echo <text> - Echo the text\n  reboot - Reboot the system\n';
    else if(c==='clear')t='';else if(c.startsWith('echo '))t+=c.slice(5)+'\n';else if(c==='reboot'){t+='Rebooting...\n';setTimeout(()=>out.textContent=hi,700)}else t+="Unknown command. Type 'help'.\n";
    out.textContent=t;box.scrollTop=1e6}}
// Links such as /#payments open that project
const fromHash=()=>{const a=location.hash&&$(location.hash.slice(1));if(a&&a.matches('article')){$('workbench').scrollIntoView();openProject(a.id)}};
addEventListener('hashchange',fromHash);fromHash();

/* ---------- career reel: scratch a negative to develop it ---------- */
const SCENES={
  jio:rect(0,0,300,200,'#ffb37a')+dot(214,92,34,'#fff0c4')+shape('M0 128 60 84l42 30 50-46 62 52 40-22 46 30v80H0z','#c0607a')+range(9).map(i=>rect(8+i*33,[112,92,124,80,104,118,86,110,98][i],25,100,i%2?'#3c3a6e':'#4b4a8c')+range(8).map(k=>rect(13+i*33+k%2*9,[118,98,130,86,110,124,92,116,104][i]+(k>>1)*13,5,7,'#ffd98a')).join('')).join('')+rect(0,176,300,24,'#23446e')+line('M243 104V34m-10 70 10-62 10 62M234 46h18M237 62h12','#2a2c33',3),
  salesforce:rect(0,0,300,200,'#8ccbf2')+shape('M52 74c-24 0-24-32 2-30 6-24 42-24 48-4 22-8 36 24 14 34z','#fff')+rect(58,60,210,124,'#fff',6)+rect(58,60,210,20,'#1f4fa8',6)+dot(70,70,3.5,'#fff')+dot(81,70,3.5,'#fff')+rect(70,92,56,80,'#e4ebf6',3)+rect(77,101,40,7,'#9db4d8',3)+rect(77,116,32,7,'#9db4d8',3)+rect(77,131,36,7,'#9db4d8',3)+`<rect x="138" y="92" width="118" height="34" rx="3" fill="none" stroke="#e2472f" stroke-width="2.5" stroke-dasharray="6 5"/>`+rect(138,136,118,36,'#d7efd9',3)+rect(216,146,30,16,'#1e8a55',8)+dot(238,154,6,'#fff')+rect(147,150,48,8,'#7bb88c',4),
  ninefold:rect(0,0,300,200,'#26304f')+rect(0,172,300,28,'#1a213a')+range(6).map(i=>{const x=22+i%3*90,y=22+(i/3|0)*78;return rect(x,y,76,68,'#dfe5f2',4)+range(3).map(k=>rect(x+7,y+8+k*19,62,14,'#52618e',2)+dot(x+15,y+15+k*19,3,k===i%3?'#ffc247':'#67e08f')+rect(x+32,y+13+k*19,30,4,'#a8b4d8',2)).join('')}).join(''),
  lab:(()=>{const r=seeded(1234),n=range(26).map(i=>[20+i%7*43+r()*18,24+(i/7|0)*46+r()*20]);let b='';n.forEach((p,i)=>n.forEach((q,j)=>{if(j>i&&Math.hypot(p[0]-q[0],p[1]-q[1])<62)b+=line(`M${p}L${q}`,'#9fc3b4',1.6)}));const path=[0,8,9,17,18,12,20];return rect(0,0,300,200,'#edf6ec')+b+line(path.map((i,k)=>(k?'L':'M')+n[i]).join(''),'#e2472f',5)+n.map((p,i)=>dot(...p,path.includes(i)?8:5.5,path.includes(i)?'#e2472f':'#1e6b4a')).join('')})(),
  infraqr:(()=>{const r=seeded(99);return rect(0,0,300,200,'#cfe9ee')+rect(0,158,300,42,'#b98956')+shape('M70 30h36v44l34 76a10 10 0 0 1-9 14H45a10 10 0 0 1-9-14l34-76z','#fff')+shape('M58 106h60l21 46a9 9 0 0 1-8 12H45a9 9 0 0 1-8-12z','#f0a92b')+dot(78,132,7,'#ffd98a')+dot(98,146,5,'#ffd98a')+rect(64,24,48,9,'#70747f',3)+rect(170,48,104,112,'#fff',4)+range(100).map(i=>r()>.5?rect(182+i%10*8,62+(i/10|0)*8,8.2,8.2,'#191a1f'):'').join('')+[[182,62],[238,62],[182,118]].map(([x,y])=>rect(x,y,24,24,'#191a1f')+rect(x+4,y+4,16,16,'#fff')+rect(x+8,y+8,8,8,'#191a1f')).join('')})(),
  indigo:rect(0,0,300,200,'#d9dee8')+`<rect x="30" y="22" width="98" height="140" rx="46" fill="#fff"/><rect x="41" y="33" width="76" height="118" rx="36" fill="#4f9be8"/>`+shape('M41 118c20-16 30-4 40-10s26-8 36 2v5a36 36 0 0 1-76 6z','#fff')+shape('M62 96 117 66v12L74 102z','#23358f')+rect(158,20,126,190,'#23358f',16)+rect(174,42,94,62,'#101522',5)+shape('M211 58v30l26-15z','#ffc247')+rect(184,96,74,3,'#52618e')+rect(184,96,38,3,'#e2472f')+rect(174,122,94,40,'#33469f',5),
  g4s:rect(0,0,300,200,'#f6dfc8')+rect(0,166,300,34,'#d9b48f')+[[30,'#e2472f'],[116,'#2a3fe0'],[202,'#1e6b4a']].map(([x,c])=>range(3).map(k=>shape(`M${x} ${142-k*36}v20a34 11 0 0 0 68 0v-20z`,c)+`<ellipse cx="${x+34}" cy="${142-k*36}" rx="34" ry="11" fill="#fff" fill-opacity=".45"/><ellipse cx="${x+34}" cy="${142-k*36}" rx="34" ry="11" fill="${c}" fill-opacity=".55"/>`).join('')).join('')+line('M98 110h18M184 110h18','#2a2c33',4)};
const develop=f=>f.classList.add('done');
all('.reel li').forEach(li=>{const src='data:image/svg+xml,'+encodeURIComponent(svg(300,200,SCENES[li.dataset.scene])),img=make('img',{src,alt:''}),cv=make('canvas',{width:600,height:400}),f=make('div',{className:'frame'},img,cv);li.prepend(make('div',{className:'neg'},f));const c=cv.getContext('2d',{willReadFrequently:true});c.fillStyle='#b0662a';c.fillRect(0,0,600,400);
  img.decode().catch(()=>{}).then(()=>{c.drawImage(img,0,0,600,400);const d=c.getImageData(0,0,600,400),p=d.data;for(let i=0;i<p.length;i+=4){const l=1-(p[i]*.3+p[i+1]*.55+p[i+2]*.15)/255;p[i]=40+l*205;p[i+1]=12+l*165;p[i+2]=4+l*52;p[i+3]=255}c.putImageData(d,0,0);c.globalCompositeOperation='destination-out';c.lineCap=c.lineJoin='round';c.lineWidth=74;
    let last,n=0;cv.onpointermove=e=>{const r=cv.getBoundingClientRect(),q=[(e.clientX-r.left)/r.width*600,(e.clientY-r.top)/r.height*400];if(last){c.beginPath();c.moveTo(...last);c.lineTo(...q);c.stroke()}last=q;
      if(++n%12===0){const a=c.getImageData(0,0,600,400).data;let clear=0,t=0;for(let i=3;i<a.length;i+=640){t++;if(!a[i])clear++}if(clear/t>.6)develop(f)}};
    cv.onpointerleave=()=>last=null;cv.onclick=()=>develop(f)})});
$('develop').onclick=async()=>{for(const f of all('.frame')){develop(f);if(!still)await wait(110)}};

/* ---------- the stack shelf ---------- */
const S=' Instrument,Georgia,serif',N=' Sans,Helvetica,sans-serif';
const BOOKS=[['Python','#f6c12f','#1c2f6b',66,300,'700 2.6rem/1'+N,['Payment orchestration, with FastAPI','The Nudge and Grade Predictor','Collatz visualizer, with Matplotlib','8,000+ in-flight entertainment sessions at IndiGo']],
['C','#191a1f','#9be08a',46,262,'400 3rem/1'+S,['Meechan OS, a 32-bit operating system','pawsh, a Unix shell','The ELF loader']],
['C++','#fbd3de','#a01242',52,284,'700 2.3rem/1'+N,['The parallel-for library on pthreads','The CUDA image pipeline']],
['x86 Assembly','#0000a8','#ffff55',50,318,'400 2.5rem/1 VGA,monospace',['The low-level half of Meechan OS']],
['PostgreSQL','#2f5f8f','#fff',74,330,'400 3.1rem/1'+S,['OpsDesk','Payment orchestration']],
['Redis','#d23f22','#fff3e0',54,272,'italic 400 3rem/1'+S,['OpsDesk','Payment orchestration']],
['Django','#0f4a37','#cdeecb',60,308,'700 2.5rem/1'+N,['OpsDesk, the travel support command center']],
['FastAPI','#cfeee5','#0b6655',50,266,'600 2.2rem/1'+N,['Payment orchestration']],
['Celery','#b9d65b','#2c3d00',44,246,'italic 400 2.5rem/1'+S,['Background work in OpsDesk']],
['Docker','#2a3fe0','#fff',70,296,'700 2.8rem/1'+N,['OpsDesk','Payment orchestration']],
['React','#22242b','#7fdcf5',52,280,'400 2.8rem/1'+S,['OpsDesk','The Nudge','Grade Predictor']],
['TypeScript','#e6ecfb','#2457c5',60,322,'600 2.3rem/1'+N,['OpsDesk','The Nudge']],
['CUDA','#76c22e','#12200a',56,290,'700 2.7rem/1'+N,['The image pipeline, including my own histogram equalization kernel']],
['MySQL','#f0a92b','#4a2500',48,256,'400 2.6rem/1'+S,['Grade Predictor']]];
{const row=$('books');let down=null,moved=0;
BOOKS.forEach(([t,c,k,w,h,f,uses])=>{const b=make('button',{type:'button',className:'book'},make('span',{className:'spine',textContent:t}),make('span',{className:'side',textContent:t}));b.setAttribute('aria-label',`${t}, see where I used it`);const look=`--c:${c};--t:${k};--w:${w}px;--h:${h}px;--f:${f}`;b.style.cssText=look;
  b.onclick=e=>{if(e.detail&&moved>6)return;const cover=make('div',{className:'cover',textContent:t});cover.style.cssText=look;cover.id='dlgt';openWith(cover,make('div',{className:'in'},make('p',{textContent:'Where I used it'}),make('ul',{},...uses.map(u=>make('li',{textContent:u})))))};row.append(b)});
row.onpointerdown=e=>{moved=0;if(e.pointerType==='mouse')down=[e.clientX,row.scrollLeft]};addEventListener('pointermove',e=>{if(down){moved=Math.max(moved,Math.abs(e.clientX-down[0]));row.scrollLeft=down[1]-(e.clientX-down[0])}});addEventListener('pointerup',()=>down=null);row.ondragstart=()=>false}

/* ---------- the trophy room ---------- */
{const v=$('view'),room=$('room'),[l,r]=all('.turn');let yaw=0,at=0,d=null;
const set=(y,ease)=>{yaw=clamp(y,-90,90);room.classList.toggle('ease',!!ease);room.style.setProperty('--yaw',yaw+'deg')},face=n=>{at=clamp(n,-1,1);l.disabled=at<0;r.disabled=at>0;set(at*90,true)};
l.onclick=()=>face(at-1);r.onclick=()=>face(at+1);
v.onpointerdown=e=>{if(!e.target.closest('button'))d=[e.clientX,yaw]};addEventListener('pointermove',e=>{if(d)set(d[1]-(e.clientX-d[0])*.13)});
const end=()=>{if(d){const moved=yaw-d[1];face(Math.abs(moved)<6?Math.round(d[1]/90):Math.round(d[1]/90+Math.sign(moved)*Math.max(1,Math.abs(moved)/90)*.6));d=null}};addEventListener('pointerup',end);addEventListener('pointercancel',end);
$('dots').innerHTML=range(240).map(i=>dot(4+i%30*6.6,4+(i/30|0)*7.2,1.9,i===47?'#2a3fe0':'#d5d6da')).join('');face(0)}

/* ---------- charge me twice ---------- */
{let n=0,key;const box=$('slips'),fresh=()=>{n=0;key=Math.random().toString(16).slice(2,8);box.replaceChildren();$('count').textContent='Go on, press it as many times as you like.'};fresh();
$('pay').onclick=()=>{n++;const W=box.parentElement.clientWidth,H=box.parentElement.clientHeight,ang=n*2.4,x=W/2+Math.cos(ang)*W*(.3+Math.random()*.15)-75,y=H/2+Math.sin(ang)*H*(.3+Math.random()*.13)-50,s=make('div',{className:'slip '+(n===1?'yes':'no')},make('b',{textContent:n===1?'₹100 paid':'₹100'}),n===1?`Key ${key}`:`Key ${key} seen before, ignored`);
  s.style.cssText=`left:${clamp(x,8,W-158)}px;top:${clamp(y,8,H-110)}px;rotate:${(Math.random()*24-12).toFixed(1)}deg;--dx:${W/2-x-75}px;--dy:${H/2-y-50}px`;box.append(s);if(box.children.length>40)box.children[1].remove();
  $('count').textContent=n===1?'Charged ₹100. Now try to do it again.':`You pressed it ${n} times. Charged once.`};
$('newkey').onclick=()=>{fresh();$('pay').focus({preventScroll:true})}}
