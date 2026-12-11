/* ══════════════════════════════════════════
   MATH QUEST: CASTLE — HIDDEN PASSAGEWAYS
   Three secret ways into short math mini games. Nothing on screen
   announces them: students stumble on them, or catch one on a lucky day.

   1. ZORBO'S ECHO VAULT (Castle): one wall in the Giant Rat's room is
      hollow. Walk right into it three times in a row and it gives way.
      Mini game: memory match, problems with their answers.
   2. FIREFLY HOLLOW (Courtyard): sometimes a firefly visits one tree in
      the orchard. Walk into that tree while it's there and follow it in.
      Mini game: tap the firefly carrying the answer.
   3. THE UNDER-RIVER (both areas): now and then, right after a math door
      or gate opens, a trapdoor shows up nearby for a short while.
      Step on it to drop in. Mini game: skip count across stepping stones.

   Teacher test mode: add ?zl=starrlight7 to the page address. A small
   panel then jumps to each spot, forces every trigger and plays each
   game directly.

   Loaded after the main game script and the story script; it wraps a
   few game functions, like arcade-castle-story.js does. Progress is kept
   only in this browser's localStorage. No student data leaves the device.
══════════════════════════════════════════ */
(function(){
'use strict';

/* ── Storage (this browser only) ── */
const STORE='mqcPassages';
function st(){try{return JSON.parse(localStorage.getItem(STORE)||'{}')||{};}catch(e){return {};}}
function put(s){try{localStorage.setItem(STORE,JSON.stringify(s));}catch(e){}}
function foundCount(){const f=st().found||{};return ORDER.filter(id=>f[id]).length;}

const TEST=!!window.MQP_TEST||/[?&]zl=starrlight7\b/.test(location.search);

const PASSAGES={
  vault:{name:'ZORBO’S ECHO VAULT',short:'ECHO VAULT',icon:'🃏',game:'match'},
  hollow:{name:'FIREFLY HOLLOW',short:'FIREFLY HOLLOW',icon:'✨',game:'fireflies'},
  river:{name:'THE UNDER-RIVER',short:'UNDER-RIVER',icon:'🪨',game:'stones'}
};
const ORDER=['vault','hollow','river'];

/* Where the secrets are (checked against the maps at load) */
const WALL={zone:'castle',r:30,c:10,dx:1,dy:0,bumps:3};   // right wall of the Giant Rat's room
const TREE={zone:'courtyard',r:15,c:17};                   // orchard tree beside the chest
const FIREFLY_CHANCE=0.3, FIREFLY_MS=22000;
const TRAP_CHANCE=0.2, TRAP_MS=30000;

function gridChar(zid,r,c){const g=ZONES[zid]&&ZONES[zid].grid;return (g&&g[r])?g[r][c]:undefined;}
const WALL_OK=gridChar('castle',WALL.r,WALL.c)==='#'&&gridChar('castle',WALL.r,WALL.c-WALL.dx)==='.';
const TREE_OK=gridChar('courtyard',TREE.r,TREE.c)==='T';

/* ── Sounds (original little beeps, made with the game's beep()) ── */
function sndHollow(){beep(96,0.09,'triangle',0.07);setTimeout(()=>beep(72,0.12,'triangle',0.06),70);}
function sndCrumble(){[220,180,150,120,95].forEach((f,i)=>setTimeout(()=>beep(f,0.09,'sawtooth',0.05),i*60));setTimeout(()=>sndDoor(),360);}
function sndFall(){[700,560,440,330,240].forEach((f,i)=>setTimeout(()=>beep(f,0.08,'triangle',0.06),i*70));}
function sndTwinkle(){[1320,1760,2100].forEach((f,i)=>setTimeout(()=>beep(f,0.05,'triangle',0.04),i*55));}
function sndPop(){beep(980,0.05,'square',0.05);setTimeout(()=>beep(1460,0.06,'triangle',0.05),40);}
function sndSplash(){beep(200,0.12,'sawtooth',0.05);setTimeout(()=>beep(130,0.16,'triangle',0.05),80);}

/* ── Styles ── */
const css=document.createElement('style');
css.textContent=`
#screen-passage{padding:12px 14px 16px;gap:10px;position:relative;overflow-y:auto;background:radial-gradient(ellipse at 50% 0%,#1d1640 0%,var(--navy) 70%)}
#screen-passage .mqp-tag{font-family:'Press Start 2P',monospace;font-size:7px;color:var(--gold);text-align:center;letter-spacing:.1em;text-shadow:0 0 8px rgba(240,192,64,.6)}
#screen-passage .mqp-title{font-family:'Press Start 2P',monospace;font-size:clamp(12px,3.6vw,16px);color:var(--white);text-align:center;line-height:1.6;text-shadow:0 0 14px rgba(180,140,255,.7)}
#screen-passage .mqp-text{font-family:'Press Start 2P',monospace;font-size:7px;color:var(--dim);text-align:center;line-height:2}
#screen-passage .mqp-icon{font-size:42px;text-align:center;filter:drop-shadow(0 0 12px rgba(255,224,102,.5))}
#screen-passage .mqp-status{font-family:'Press Start 2P',monospace;font-size:8px;color:var(--gold);text-align:center;min-height:14px;line-height:1.7}
#screen-passage .mqp-btn{font-family:'Press Start 2P',monospace;font-size:10px;padding:14px;border-radius:4px;border:2px solid var(--gold);background:linear-gradient(#3a2a10,#22180a);color:var(--gold);cursor:pointer;width:100%;max-width:320px;align-self:center;text-shadow:0 0 8px rgba(240,192,64,.5)}
#screen-passage .mqp-btn:active{transform:translateY(2px)}
#screen-passage .mqp-xp{font-family:'Press Start 2P',monospace;font-size:18px;color:var(--green);text-align:center;text-shadow:0 0 12px var(--green)}
/* memory match */
.mqp-cards{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;width:100%;max-width:400px;align-self:center}
.mqp-card{aspect-ratio:3/4;border-radius:6px;border:2px solid #6b4fc7;background:repeating-linear-gradient(45deg,#2a1d5c 0 6px,#231850 6px 12px);color:transparent;font-family:'Press Start 2P',monospace;font-size:clamp(9px,2.8vw,12px);cursor:pointer;display:flex;align-items:center;justify-content:center;padding:2px;position:relative;transition:transform .25s,background .25s,border-color .25s;touch-action:manipulation}
.mqp-card::after{content:'?';position:absolute;inset:0;display:flex;align-items:center;justify-content:center;color:#b892ff;font-size:16px;text-shadow:0 0 8px #7b3fe4}
.mqp-card.up{background:#f4ecd8;color:#2a1f3d;border-color:#f0c040;transform:rotateY(0) scale(1.02)}
.mqp-card.up::after,.mqp-card.done::after{content:''}
.mqp-card.ans.up{background:#fff6c8}
.mqp-card.done{background:#1f4d2c;color:#c8ffb0;border-color:#39ff14;box-shadow:0 0 10px rgba(57,255,20,.45);cursor:default}
.mqp-card.miss{animation:mqpShake .35s}
@keyframes mqpShake{0%,100%{transform:translateX(0)}25%{transform:translateX(-4px)}75%{transform:translateX(4px)}}
/* fireflies */
.mqp-q{font-family:'Press Start 2P',monospace;font-size:clamp(16px,5vw,22px);color:var(--white);text-align:center;text-shadow:0 0 10px rgba(255,255,255,.4)}
.mqp-bar{height:6px;border-radius:3px;background:rgba(255,255,255,.1);overflow:hidden;width:100%;max-width:400px;align-self:center}
.mqp-bar>div{height:100%;background:#c6ff5a;box-shadow:0 0 8px #c6ff5a;width:100%}
.mqp-glade{position:relative;width:100%;max-width:420px;height:min(300px,42vh);align-self:center;border-radius:8px;overflow:hidden;border:2px solid #2f5a2a;background:radial-gradient(ellipse at 50% 120%,#1f4a24 0%,#0c2012 55%,#060f0a 100%)}
.mqp-glade::before{content:'';position:absolute;left:0;right:0;bottom:0;height:34%;background:linear-gradient(transparent,rgba(0,0,0,.55)),repeating-radial-gradient(circle at 20% 130%,#0a1a0d 0 18px,transparent 18px 40px)}
.mqp-fly{position:absolute;left:0;top:0;width:56px;height:56px;margin:-28px 0 0 -28px;border-radius:50%;border:0;background:radial-gradient(circle,rgba(230,255,140,.95) 0 9px,rgba(200,255,90,.45) 10px,rgba(200,255,90,0) 27px);color:#16300c;font-family:'Press Start 2P',monospace;font-size:11px;cursor:pointer;display:flex;align-items:center;justify-content:center;touch-action:manipulation;padding:0;will-change:transform}
.mqp-fly span{background:rgba(255,255,220,.92);border-radius:8px;padding:3px 4px;box-shadow:0 0 8px rgba(230,255,140,.9)}
.mqp-fly.out{opacity:.25;pointer-events:none;filter:grayscale(1)}
.mqp-fly.got{animation:mqpBurst .45s forwards;pointer-events:none}
@keyframes mqpBurst{to{transform:var(--pos) scale(2.4);opacity:0}}
.mqp-jar{font-size:14px;letter-spacing:2px;text-align:center;min-height:18px}
/* stepping stones */
.mqp-seq{font-family:'Press Start 2P',monospace;font-size:9px;color:var(--white);text-align:center;line-height:1.8;min-height:18px}
.mqp-river{position:relative;width:100%;max-width:420px;align-self:center;border-radius:8px;overflow:hidden;border:2px solid #2a4f7a;padding:10px 46px;background:linear-gradient(90deg,#3a2c1a 0 40px,transparent 40px calc(100% - 40px),#3a2c1a calc(100% - 40px)),repeating-linear-gradient(170deg,#0f3a66 0 14px,#124474 14px 26px)}
.mqp-stones{display:grid;grid-template-columns:repeat(4,1fr);gap:10px}
.mqp-stone{aspect-ratio:1;border-radius:46% 54% 50% 50%;border:2px solid #5d6b78;background:radial-gradient(circle at 35% 30%,#a8b4be,#6c7883 60%,#4a545d);color:#141a20;font-family:'Press Start 2P',monospace;font-size:clamp(10px,3vw,13px);cursor:pointer;box-shadow:0 4px 0 rgba(0,0,0,.35);touch-action:manipulation;padding:0}
.mqp-stone.ok{background:radial-gradient(circle at 35% 30%,#fff1a8,#e0b84a 60%,#a67f22);border-color:#f0c040;color:#3a2a05}
.mqp-stone.sink{animation:mqpSink .7s}
@keyframes mqpSink{0%{transform:scale(1)}40%{transform:scale(.6);opacity:.3}100%{transform:scale(1);opacity:1}}
.mqp-hero{position:absolute;left:6px;top:50%;width:32px;height:32px;margin-top:-16px;transition:left .32s ease-out,top .32s ease-out;pointer-events:none;image-rendering:pixelated;filter:drop-shadow(0 3px 2px rgba(0,0,0,.5))}
.mqp-hearts{font-size:14px;text-align:center;letter-spacing:3px}
/* fade used when slipping into a passage */
.mqp-fade{position:absolute;inset:0;background:#000;opacity:0;pointer-events:none;transition:opacity .45s;z-index:30}
.mqp-fade.on{opacity:1}
/* teacher test panel */
#mqp-test{position:fixed;left:8px;bottom:8px;z-index:10000;font-family:'Press Start 2P',monospace}
#mqp-test>button{font:inherit;font-size:8px;padding:8px;border-radius:4px;border:1px solid #f0c040;background:#22180a;color:#f0c040;cursor:pointer}
#mqp-test .mqp-panel{display:none;flex-direction:column;gap:6px;margin-bottom:6px;background:rgba(10,10,26,.96);border:1px solid #f0c040;border-radius:6px;padding:8px;max-width:250px}
#mqp-test.open .mqp-panel{display:flex}
#mqp-test .mqp-panel button{font:inherit;font-size:7px;line-height:1.6;text-align:left;padding:7px;border-radius:3px;border:1px solid rgba(240,192,64,.4);background:#1a2448;color:#fff;cursor:pointer}
#mqp-test .mqp-panel p{font-size:6px;line-height:1.7;color:rgba(255,255,255,.6)}
@media (prefers-reduced-motion:reduce){.mqp-card,.mqp-hero{transition:none}.mqp-card.miss,.mqp-stone.sink{animation:none}}
`;
document.head.appendChild(css);

/* ── Passage screen ── */
const scr=document.createElement('div');
scr.id='screen-passage';scr.className='screen';
document.getElementById('app').appendChild(scr);
const fade=document.createElement('div');fade.className='mqp-fade';
const wrap=document.querySelector('#screen-explore .canvas-wrap');
if(wrap)wrap.appendChild(fade);

let busy=false;        // true while slipping into a passage (ignores movement)
let game=null;         // {id, stop()} while a mini game runs
let keyBuf='';

function el(tag,cls,html){const e=document.createElement(tag);if(cls)e.className=cls;if(html!=null)e.innerHTML=html;return e;}
function shuffle(a){for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
function ri(a,b){return a+Math.floor(Math.random()*(b-a+1));}
function zoneOps(){return (zone&&zone.speedOps)||['add','sub','mult'];}
function zoneMax(){return (zone&&zone.speedMax)||10;}
function award(xp){if(xp>0){const x=getXP();x.xp+=xp;saveXP(x);}}
function grantBadge(id){
  try{
    const b=JSON.parse(localStorage.getItem('ccaBadges')||'[]');
    if(!b.includes(id)){b.push(id);localStorage.setItem('ccaBadges',JSON.stringify(b));}
  }catch(e){}
}

function slipInto(id,how){
  if(busy)return;
  busy=true;
  exploring=false;
  if(how==='fall')sndFall();else if(how==='firefly')sndTwinkle();else sndCrumble();
  fade.classList.add('on');
  setTimeout(()=>{openPassage(id);fade.classList.remove('on');busy=false;},how==='crumble'?750:520);
}

function openPassage(id){
  const s=st();
  s.found=s.found||{};
  const first=!s.found[id];
  if(first){s.found[id]=Date.now();put(s);}
  grantBadge('secret_passage');
  if(foundCount()>=ORDER.length)grantBadge('all_passages');
  const P=PASSAGES[id];
  exploring=false;
  showScreen('passage');
  scr.innerHTML='';
  scr.appendChild(el('div','mqp-tag',first?'✦ YOU FOUND A HIDDEN PASSAGE ✦':'✦ HIDDEN PASSAGE ✦'));
  scr.appendChild(el('div','mqp-icon',P.icon));
  scr.appendChild(el('div','mqp-title',P.name));
  scr.appendChild(el('div','mqp-text',INTRO[id]()));
  const b=el('button','mqp-btn','START →');b.type='button';
  b.addEventListener('click',()=>startGame(id,first));
  scr.appendChild(b);
  setTimeout(()=>{try{b.focus();}catch(e){}},50);
}

const INTRO={
  vault:()=>'THE WALL CRUMBLES INTO A DUSTY VAULT.<br>ZORBO HID HIS FLASH CARDS HERE!<br><br>FLIP TWO CARDS AT A TIME.<br>MATCH EACH PROBLEM TO ITS ANSWER.',
  hollow:()=>'THE FIREFLY ZIPS INTO A HOLLOW TREE.<br>YOU SQUEEZE IN AFTER IT...<br>A GLADE FULL OF NUMBER FIREFLIES!<br><br>CATCH THE FIREFLY<br>THAT CARRIES THE ANSWER.',
  river:()=>'THE TRAPDOOR DROPS YOU INTO A TUNNEL<br>BESIDE AN UNDERGROUND RIVER.<br><br>HOP THE STONES IN ORDER<br>BY SKIP COUNTING TO CROSS!'
};

function startGame(id,first){
  stopGame();
  scr.innerHTML='';
  scr.appendChild(el('div','mqp-tag','✦ '+PASSAGES[id].short+' ✦'));
  const done=(xp,line)=>finishGame(id,first,xp,line);
  if(id==='vault')game=gameMatch(done);
  else if(id==='hollow')game=gameFireflies(done);
  else game=gameStones(done);
  game.id=id;
}
function stopGame(){if(game&&game.stop)game.stop();game=null;keyBuf='';}

function finishGame(id,first,xp,line){
  stopGame();
  const got=first?xp:Math.min(xp,Math.max(5,Math.round(xp/4)));
  award(got);
  scr.innerHTML='';
  scr.appendChild(el('div','mqp-tag','✦ '+PASSAGES[id].short+' ✦'));
  scr.appendChild(el('div','mqp-icon',PASSAGES[id].icon));
  scr.appendChild(el('div','mqp-title',line));
  scr.appendChild(el('div','mqp-xp','+'+got+' XP'));
  if(!first)scr.appendChild(el('div','mqp-text','REPLAYS EARN A LITTLE LESS XP.'));
  scr.appendChild(el('div','mqp-text','HIDDEN PASSAGES FOUND: '+foundCount()+'/'+ORDER.length+(foundCount()<ORDER.length?'<br>SOMEWHERE, MORE ARE WAITING...':'<br>YOU FOUND THEM ALL!')));
  const b=el('button','mqp-btn','CLIMB BACK OUT →');b.type='button';
  b.addEventListener('click',leavePassage);
  scr.appendChild(b);
  sndLoot();
  setTimeout(()=>{try{b.focus();}catch(e){}},50);
}
function leavePassage(){
  stopGame();
  if(trap&&trap.used)trap=null;
  showScreen('explore');
}

/* ══ MINI GAME 1: MEMORY MATCH ══ */
function gameMatch(done){
  const ops=zoneOps(), max=zoneMax();
  const pairs=[], seenAns=new Set(), seenQ=new Set();
  let guard=0;
  while(pairs.length<6&&guard++<400){
    const p=factProblem(ops[pairs.length%ops.length],max);
    const q=p.a+' '+p.sym.trim()+' '+p.b;
    if(seenAns.has(p.ans)||seenQ.has(q))continue;
    seenAns.add(p.ans);seenQ.add(q);
    pairs.push({q,a:String(p.ans)});
  }
  const cards=[];
  pairs.forEach((p,i)=>{cards.push({pair:i,text:p.q,ans:false});cards.push({pair:i,text:p.a,ans:true});});
  shuffle(cards);
  const status=el('div','mqp-status','FIND THE 6 MATCHING PAIRS');
  const grid=el('div','mqp-cards');
  scr.appendChild(status);scr.appendChild(grid);
  let open=[], matched=0, tries=0, lock=false, timer=null;
  cards.forEach((c,idx)=>{
    const b=el('button','mqp-card'+(c.ans?' ans':''),c.text);
    b.type='button';b.setAttribute('aria-label','Card '+(idx+1)+', face down');
    c.btn=b;
    b.addEventListener('click',()=>{
      if(lock||b.classList.contains('up')||b.classList.contains('done'))return;
      b.classList.add('up');b.setAttribute('aria-label',c.text);sndKey();
      open.push(c);
      if(open.length<2)return;
      tries++;
      const [x,y]=open;open=[];
      if(x.pair===y.pair&&x.ans!==y.ans){
        x.btn.classList.add('done');y.btn.classList.add('done');matched++;sndHit();
        status.textContent=matched<6?('MATCHED '+matched+'/6 · TRIES '+tries):'ALL MATCHED!';
        if(matched===6){
          lock=true;
          timer=setTimeout(()=>{
            const bonus=tries<=9?15:tries<=12?8:0;
            done(20+bonus,tries<=9?'SHARP MEMORY!<br>6 PAIRS IN '+tries+' TRIES':'VAULT CLEARED!<br>6 PAIRS IN '+tries+' TRIES');
          },700);
        }
      }else{
        lock=true;sndMiss();
        status.textContent='NOT A MATCH · TRIES '+tries;
        timer=setTimeout(()=>{
          [x,y].forEach(c2=>{c2.btn.classList.remove('up');c2.btn.classList.add('miss');c2.btn.setAttribute('aria-label','Card, face down');setTimeout(()=>c2.btn.classList.remove('miss'),360);});
          lock=false;
        },850);
      }
    });
    grid.appendChild(b);
  });
  return {stop(){clearTimeout(timer);}};
}

/* ══ MINI GAME 2: FIREFLY POP ══ */
function gameFireflies(done){
  const ROUNDS=8, ROUND_MS=9000;
  const reduce=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ops=zoneOps(), max=zoneMax();
  const status=el('div','mqp-status','ROUND 1/'+ROUNDS);
  const q=el('div','mqp-q','');
  const bar=el('div','mqp-bar','<div></div>');
  const glade=el('div','mqp-glade');
  const jar=el('div','mqp-jar','');
  scr.appendChild(status);scr.appendChild(q);scr.appendChild(bar);scr.appendChild(glade);scr.appendChild(jar);
  scr.appendChild(el('div','mqp-text','TAP A FIREFLY, OR TYPE ITS NUMBER AND PRESS ENTER'));
  let round=0, caught=0, flies=[], t0=0, raf=null, live=false, missed=false, ans=0, nextT=null, stopped=false;
  function choices(a){
    const set=new Set([a]);let g=0;
    while(set.size<4&&g++<200){const d=ri(1,Math.max(3,Math.round(a*0.3)+2))*(Math.random()<.5?-1:1);const v=a+d;if(v>=0)set.add(v);}
    while(set.size<4)set.add(a+set.size+1);
    return shuffle([...set]);
  }
  function newRound(){
    if(stopped)return;
    round++;missed=false;live=true;keyBuf='';
    status.textContent='ROUND '+round+'/'+ROUNDS;
    const p=factProblem(ops[Math.floor(Math.random()*ops.length)],max);
    ans=p.ans;
    q.textContent=p.a+' '+p.sym.trim()+' '+p.b+' = ?';
    glade.innerHTML='';flies=[];
    const W=glade.clientWidth||320,H=glade.clientHeight||260;
    choices(ans).forEach((v,i)=>{
      const b=el('button','mqp-fly','<span>'+v+'</span>');b.type='button';b.setAttribute('aria-label','Firefly '+v);
      const f={v,b,x:W*(0.15+0.7*Math.random()),y:H*(0.25+0.5*Math.random()),vx:(Math.random()-.5)*0.08,vy:(Math.random()-.5)*0.08,ph:Math.random()*6.28,out:false};
      b.addEventListener('click',()=>pick(f));
      glade.appendChild(b);flies.push(f);
    });
    t0=nowMs();
  }
  function pick(f){
    if(!live||f.out)return;
    if(f.v===ans){
      live=false;
      if(!missed){caught++;jar.textContent='✨'.repeat(caught);}
      sndPop();
      f.b.style.setProperty('--pos',f.b.style.transform||'none');f.b.classList.add('got');
      flies.forEach(o=>{if(o!==f)o.b.classList.add('out');});
      status.textContent=missed?'GOT IT! (NO POINT THIS TIME)':'CAUGHT ONE!';
      nextT=setTimeout(next,700);
    }else{
      missed=true;f.out=true;f.b.classList.add('out');sndMiss();
      status.textContent='NOT THAT ONE. TRY ANOTHER!';
    }
  }
  function timeout(){
    live=false;missed=true;sndWeak();
    status.textContent='THEY FLEW AWAY! IT WAS '+ans;
    flies.forEach(o=>{if(o.v!==ans)o.b.classList.add('out');});
    nextT=setTimeout(next,1300);
  }
  function next(){
    if(round>=ROUNDS){
      const perfect=caught===ROUNDS;
      done(caught*4+(perfect?10:0),perfect?'A PERFECT JAR!<br>'+caught+' OF '+ROUNDS+' FIREFLIES':'YOU CAUGHT<br>'+caught+' OF '+ROUNDS+' FIREFLIES');
      return;
    }
    newRound();
  }
  function tick(){
    if(stopped)return;
    const now=nowMs();
    const W=glade.clientWidth||320,H=glade.clientHeight||260;
    const sp=reduce?0.35:1;
    flies.forEach(f=>{
      f.vx+=(Math.random()-.5)*0.01*sp;f.vy+=(Math.random()-.5)*0.01*sp;
      f.vx=Math.max(-0.09,Math.min(0.09,f.vx));f.vy=Math.max(-0.09,Math.min(0.09,f.vy));
      f.x+=f.vx*16*sp;f.y+=f.vy*16*sp;
      if(f.x<30){f.x=30;f.vx=Math.abs(f.vx);} if(f.x>W-30){f.x=W-30;f.vx=-Math.abs(f.vx);}
      if(f.y<30){f.y=30;f.vy=Math.abs(f.vy);} if(f.y>H-30){f.y=H-30;f.vy=-Math.abs(f.vy);}
      if(!f.b.classList.contains('got')){
        const bobY=reduce?0:Math.sin(now/300+f.ph)*3;
        f.b.style.transform='translate('+f.x.toFixed(1)+'px,'+(f.y+bobY).toFixed(1)+'px)';
        f.b.style.opacity=f.out?'':(0.8+0.2*Math.sin(now/180+f.ph)).toFixed(2);
      }
    });
    if(live){
      const left=Math.max(0,1-(now-t0)/ROUND_MS);
      bar.firstChild.style.width=(left*100)+'%';
      if(left<=0)timeout();
    }
    raf=requestAnimationFrame(tick);
  }
  const api={onKey(k){
    if(!live)return false;
    if(/^[0-9]$/.test(k)){if(keyBuf.length<3)keyBuf+=k;status.textContent='YOU TYPED: '+keyBuf;return true;}
    if(k==='Backspace'){keyBuf=keyBuf.slice(0,-1);status.textContent=keyBuf?'YOU TYPED: '+keyBuf:'ROUND '+round+'/'+ROUNDS;return true;}
    if(k==='Enter'&&keyBuf!==''){const v=parseInt(keyBuf,10);keyBuf='';const f=flies.find(o=>o.v===v&&!o.out);if(f)pick(f);else{status.textContent='NO FIREFLY HAS '+v;}return true;}
    return false;
  }};
  requestAnimationFrame(()=>{newRound();tick();});
  api.stop=function(){stopped=true;cancelAnimationFrame(raf);clearTimeout(nextT);};
  return api;
}

/* ══ MINI GAME 3: STEPPING STONES (skip counting) ══ */
function gameStones(done){
  const STEPS=8;
  const choicesBy=(zone&&zone.id==='courtyard')?[3,4,6,7,8,9]:[2,3,4,5,10];
  const n=choicesBy[Math.floor(Math.random()*choicesBy.length)];
  const goal=[];for(let i=1;i<=STEPS;i++)goal.push(n*i);
  const decoys=new Set();let g=0;
  while(decoys.size<8&&g++<500){
    const base=goal[ri(0,STEPS-1)];
    const v=base+ri(-Math.max(2,Math.floor(n/2)+1),Math.max(2,Math.floor(n/2)+1));
    if(v>0&&v%n!==0)decoys.add(v);
  }
  let k=1;while(decoys.size<8){const v=n*STEPS+k;if(v%n!==0)decoys.add(v);k++;}
  const stones=shuffle([...goal.map(v=>({v,good:true})),...[...decoys].map(v=>({v,good:false}))]);
  const status=el('div','mqp-status','COUNT BY '+n+'s TO CROSS THE RIVER!');
  const hearts=el('div','mqp-hearts','❤️❤️❤️');
  const seq=el('div','mqp-seq','');
  const river=el('div','mqp-river');
  const grid=el('div','mqp-stones');
  const hero=document.createElement('canvas');hero.className='mqp-hero';hero.width=32;hero.height=32;
  try{drawHero(hero.getContext('2d'),32,save.gear);}catch(e){}
  river.appendChild(grid);river.appendChild(hero);
  scr.appendChild(status);scr.appendChild(hearts);scr.appendChild(river);scr.appendChild(seq);
  scr.appendChild(el('div','mqp-text','TAP THE STONES IN ORDER,<br>OR TYPE THE NEXT NUMBER AND PRESS ENTER'));
  let step=0, lives=3, splashes=0, over=false, timer=null;
  function drawSeq(){seq.textContent=goal.slice(0,step).join(' · ')+(step<STEPS?(step?' · ':'')+'?':'');}
  drawSeq();
  function moveHeroTo(b){
    const rr=river.getBoundingClientRect(), br=b.getBoundingClientRect();
    if(!rr.width)return;
    hero.style.left=(br.left-rr.left+br.width/2-16)+'px';
    hero.style.top=(br.top-rr.top+br.height/2)+'px';
  }
  function tap(s){
    if(over||s.b.classList.contains('ok'))return;
    if(s.v===goal[step]){
      step++;s.b.classList.add('ok');sndHit();moveHeroTo(s.b);drawSeq();
      if(step>=STEPS){
        over=true;status.textContent='YOU MADE IT ACROSS!';
        timer=setTimeout(()=>{
          hero.style.left='calc(100% - 38px)';hero.style.top='50%';sndVictory();
          timer=setTimeout(()=>done(STEPS*4+(splashes===0?10:0),splashes===0?'NOT ONE SPLASH!<br>YOU COUNTED BY '+n+'s TO '+(n*STEPS):'ACROSS THE RIVER!<br>YOU COUNTED BY '+n+'s TO '+(n*STEPS)),900);
        },380);
      }else status.textContent='NICE HOP! NEXT STONE?';
    }else{
      splashes++;lives--;sndSplash();
      s.b.classList.remove('sink');void s.b.offsetWidth;s.b.classList.add('sink');
      hearts.textContent='❤️'.repeat(Math.max(0,lives))+'🖤'.repeat(3-Math.max(0,lives));
      if(lives<=0){
        over=true;status.textContent='SPLASH! THE NEXT ONE WAS '+goal[step];
        timer=setTimeout(()=>done(step*4,'YOU SWAM BACK TO SHORE<br>AFTER '+step+' OF '+STEPS+' HOPS'),1400);
      }else status.textContent='SPLASH! '+s.v+' ISN’T NEXT. COUNT BY '+n+'s.';
    }
  }
  stones.forEach(s=>{
    const b=el('button','mqp-stone',String(s.v));b.type='button';b.setAttribute('aria-label','Stone '+s.v);
    s.b=b;b.addEventListener('click',()=>tap(s));grid.appendChild(b);
  });
  const api={onKey(kk){
    if(over)return false;
    if(/^[0-9]$/.test(kk)){if(keyBuf.length<3)keyBuf+=kk;status.textContent='YOU TYPED: '+keyBuf;return true;}
    if(kk==='Backspace'){keyBuf=keyBuf.slice(0,-1);status.textContent=keyBuf?'YOU TYPED: '+keyBuf:'COUNT BY '+n+'s';return true;}
    if(kk==='Enter'&&keyBuf!==''){const v=parseInt(keyBuf,10);keyBuf='';const s=stones.find(o=>o.v===v&&!o.b.classList.contains('ok'));if(s)tap(s);else status.textContent='NO STONE SAYS '+v;return true;}
    return false;
  },stop(){over=true;clearTimeout(timer);}};
  return api;
}

document.addEventListener('keydown',e=>{
  if(!scr.classList.contains('active')||!game||!game.onKey)return;
  if(e.target&&e.target.tagName==='BUTTON'&&e.key==='Enter'&&!keyBuf)return; // let Enter press a focused button
  if(game.onKey(e.key))e.preventDefault();
});

/* ══ SECRET 1: THE HOLLOW WALL ══ */
let bumpAt='', bumpN=0;
function bumpWall(){
  const here=save.py+'_'+save.px;
  if(bumpAt!==here){bumpAt=here;bumpN=0;}
  bumpN++;
  heroDir={dx:WALL.dx,dy:WALL.dy};
  if(WALL.dx)tween.facing=WALL.dx<0?-1:1;
  spawnDust(WALL.c-0.45,WALL.r-0.3);
  if(bumpN<WALL.bumps){sndHollow();return;}
  bumpN=0;
  const s=st();s.wallOpen=true;put(s);
  for(let i=0;i<4;i++)spawnDust(WALL.c-0.4+(Math.random()-.5)*0.6,WALL.r-0.5+Math.random()*0.5);
  slipInto('vault','crumble');
}
function wallOpen(){return !!st().wallOpen;}

/* ══ SECRET 2: THE FIREFLY TREE ══ */
const ff={here:false,until:0,t0:0,rolled:false,zip:0};
function updateFirefly(now){
  if(!TREE_OK||zone.id!==TREE.zone){ff.here=false;ff.rolled=false;return;}
  const d=Math.abs(save.py-TREE.r)+Math.abs(save.px-TREE.c);
  if(ff.here&&now>ff.until)ff.here=false;
  if(d>8)ff.rolled=false;
  if(d<=5&&!ff.rolled){
    ff.rolled=true;
    if(TEST||Math.random()<FIREFLY_CHANCE){ff.here=true;ff.t0=now;ff.until=now+FIREFLY_MS;}
  }
  if(TEST&&d<=5&&!ff.here){ff.here=true;ff.t0=now;ff.until=now+FIREFLY_MS;}
}

/* ══ SECRET 3: THE TRAPDOOR ══ */
let trap=null; // {zone,r,c,t0,until,used}
function trapAlive(){return !!trap&&!trap.used&&trap.zone===zone.id&&nowMs()<trap.until;}
function placeTrap(door,force){
  if(trapAlive())return false;
  const rows=new Set((zone.movers||[]).map(m=>m.row));
  const cand=[];
  for(let dr=-2;dr<=2;dr++)for(let dc=-2;dc<=2;dc++){
    const dist=Math.abs(dr)+Math.abs(dc);
    if(dist<1||dist>2)continue;
    const r=door[0]+dr,c=door[1]+dc;
    if(gridChar(zone.id,r,c)!=='.')continue;
    if(rows.has(r))continue;
    if(r===save.py&&c===save.px)continue;
    if(zone.id===WALL.zone&&r===WALL.r&&c===WALL.c-WALL.dx)continue;
    cand.push({r,c,side:dc!==0});
  }
  if(!cand.length)return false;
  const side=cand.filter(x=>x.side);
  const pick=(side.length?side:cand)[Math.floor(Math.random()*(side.length?side.length:cand.length))];
  const now=nowMs();
  trap={zone:zone.id,r:pick.r,c:pick.c,t0:now,until:now+TRAP_MS,used:false};
  return true;
}
function maybeTrap(door){
  if(!(TEST||Math.random()<TRAP_CHANCE))return;
  setTimeout(()=>{
    if(!exploring)return;
    if(placeTrap(door))spawnDust(trap.c,trap.r-0.2);
  },900);
}

/* ══ Hooks into the game ══ */
const _tryMove=window.tryMove;
window.tryMove=function(dx,dy){
  if(busy)return;
  if(!exploring||overlayOpen()||nowMs()<jumpUntil)return _tryMove(dx,dy);
  const nr=save.py+dy, nc=save.px+dx;
  // trapdoor: step on it and drop in
  if(trapAlive()&&trap.r===nr&&trap.c===nc){
    heroDir={dx,dy};if(dx)tween.facing=dx<0?-1:1;
    lastTile={r:save.py,c:save.px};
    save.px=nc;save.py=nr;saveSave(save);
    trap.used=true;
    bumpN=0;
    slipInto('river','fall');
    return;
  }
  // hollow wall
  if(WALL_OK&&zone.id===WALL.zone&&nr===WALL.r&&nc===WALL.c){
    if(wallOpen()){heroDir={dx,dy};slipInto('vault','crumble');return;}
    if(dx===WALL.dx&&dy===WALL.dy){bumpWall();return;}
  }
  // firefly tree (the firefly must have been visible for a moment)
  updateFirefly(nowMs());
  if(TREE_OK&&zone.id===TREE.zone&&nr===TREE.r&&nc===TREE.c&&ff.here&&nowMs()-ff.t0>600){
    heroDir={dx,dy};if(dx)tween.facing=dx<0?-1:1;
    ff.zip=nowMs();ff.here=false;
    slipInto('hollow','firefly');
    return;
  }
  bumpN=0;
  return _tryMove(dx,dy);
};

const _doorSubmit=window.doorSubmit;
window.doorSubmit=function(){
  const before=(save&&save.opened)?save.opened.length:0;
  const door=(typeof curDoorTile!=='undefined'&&curDoorTile)?curDoorTile.slice():null;
  _doorSubmit();
  if(door&&save&&save.opened&&save.opened.length>before)maybeTrap(door);
};

const _resetGame=window.resetGame;
window.resetGame=function(){
  const before=save;
  _resetGame();
  if(save!==before){try{localStorage.removeItem(STORE);}catch(e){} trap=null;}
};

/* Drawing: called from renderCastle, after rolling obstacles and before the hero and lighting */
window.mqpDraw=function(camX,camY,now){
  updateFirefly(now);
  // hollow wall: a faint seam; cracks after a bump; a dark opening once found
  if(WALL_OK&&zone.id===WALL.zone){
    const sx=Math.round(WALL.c*TILE-camX), sy=Math.round(WALL.r*TILE-camY);
    if(sx>-TILE&&sx<canvasW+TILE&&sy>-TILE&&sy<canvasH+TILE){
      ctx.save();
      if(wallOpen()){
        ctx.fillStyle='#07050f';
        ctx.beginPath();ctx.moveTo(sx+5,sy+TILE);ctx.lineTo(sx+5,sy+13);ctx.quadraticCurveTo(sx+TILE/2,sy+1,sx+TILE-5,sy+13);
        ctx.lineTo(sx+TILE-5,sy+TILE);ctx.closePath();ctx.fill();
        ctx.fillStyle='rgba(0,0,0,.35)';ctx.fillRect(sx+2,sy+TILE-4,TILE-4,4);
        ctx.fillStyle='rgba(120,100,160,.35)';ctx.fillRect(sx+6,sy+TILE-6,3,2);ctx.fillRect(sx+20,sy+TILE-5,4,2);
      }else{
        ctx.strokeStyle='rgba(0,0,0,.22)';ctx.lineWidth=1;
        ctx.beginPath();ctx.moveTo(sx+9.5,sy+5);ctx.lineTo(sx+9.5,sy+15);ctx.stroke();
        const n=(save.py===WALL.r&&save.px===WALL.c-WALL.dx)?bumpN:0;
        if(n>0){
          ctx.strokeStyle='rgba(15,10,25,'+(0.35+0.25*n)+')';ctx.lineWidth=1.5;
          ctx.beginPath();ctx.moveTo(sx+3,sy+16);ctx.lineTo(sx+9,sy+13);ctx.lineTo(sx+13,sy+18);
          if(n>1){ctx.lineTo(sx+19,sy+15);ctx.lineTo(sx+22,sy+21);ctx.moveTo(sx+9,sy+13);ctx.lineTo(sx+11,sy+7);}
          ctx.stroke();
        }
      }
      ctx.restore();
    }
  }
  // firefly near the orchard tree
  if(TREE_OK&&zone.id===TREE.zone){
    const zipK=(now-ff.zip)/600;
    if(ff.here||(zipK>=0&&zipK<1)){
      const cx=(TREE.c+0.5)*TILE-camX, cy=(TREE.r+0.25)*TILE-camY;
      let x=cx+Math.sin(now/760)*15+Math.sin(now/233)*3, y=cy+Math.cos(now/980)*10+Math.sin(now/190)*2;
      let a=0.55+0.45*Math.max(0,Math.sin(now/260));
      if(ff.here){
        const k=Math.min(1,(now-ff.t0)/900), out=Math.min(1,Math.max(0,(ff.until-now)/1200));
        a*=Math.min(k,out);
      }else{x=x+(cx-x)*zipK;y=y+(cy+6-y)*zipK;a*=1-zipK;}
      ctx.save();
      const g=ctx.createRadialGradient(x,y,0,x,y,11);
      g.addColorStop(0,'rgba(240,255,150,'+(0.9*a)+')');g.addColorStop(0.4,'rgba(200,255,90,'+(0.35*a)+')');g.addColorStop(1,'rgba(200,255,90,0)');
      ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,11,0,6.283);ctx.fill();
      ctx.fillStyle='rgba(255,255,220,'+a+')';ctx.fillRect(Math.round(x)-1,Math.round(y)-1,2,2);
      ctx.restore();
    }
  }
  // trapdoor near a door that just opened
  if(trap&&!trap.used&&trap.zone===zone.id){
    if(now>=trap.until){trap=null;return;}
    const sx=Math.round(trap.c*TILE-camX), sy=Math.round(trap.r*TILE-camY);
    const a=Math.min(1,(now-trap.t0)/1000,(trap.until-now)/2500);
    if(a>0){
      ctx.save();ctx.globalAlpha=a;
      ctx.fillStyle='#2b1a0c';ctx.fillRect(sx+5,sy+5,TILE-10,TILE-10);
      ctx.fillStyle='#6b4423';ctx.fillRect(sx+6,sy+6,TILE-12,TILE-12);
      ctx.fillStyle='#4e3018';
      for(let i=0;i<3;i++)ctx.fillRect(sx+6,sy+11+i*6,TILE-12,1);
      ctx.fillStyle='#8a8f99';ctx.fillRect(sx+TILE/2-3,sy+TILE/2-1,6,2);
      ctx.strokeStyle='#8a8f99';ctx.lineWidth=1.2;ctx.beginPath();ctx.arc(sx+TILE/2,sy+TILE/2+3,3,0,6.283);ctx.stroke();
      ctx.fillStyle='rgba(0,0,0,.3)';ctx.fillRect(sx+5,sy+TILE-6,TILE-10,1);
      if((now/1000)%2.6<0.18){ctx.fillStyle='rgba(255,240,170,.85)';ctx.fillRect(sx+TILE-10,sy+8,2,2);}
      ctx.restore();
    }
  }
};

/* ── Hero screen: passages appear only after the first is found ── */
function renderPassageList(){
  const scrC=document.getElementById('screen-character');
  if(!scrC)return;
  let box=document.getElementById('mqp-list');
  const f=st().found||{}, n=foundCount();
  if(!n){if(box)box.remove();return;}
  if(!box){
    box=el('div','');box.id='mqp-list';
    const after=document.getElementById('scroll-list');
    if(after&&after.parentNode)after.parentNode.insertBefore(box,after.nextSibling);else scrC.appendChild(box);
  }
  box.innerHTML='<p class="mastery-label" style="margin:12px 0 10px">HIDDEN PASSAGES '+n+'/'+ORDER.length+'</p>'+
    '<div class="equip-list">'+ORDER.map(id=>f[id]
      ?'<div class="scroll-entry"><div class="scroll-entry-title">'+PASSAGES[id].icon+' '+PASSAGES[id].name+'</div></div>'
      :'<div class="scroll-entry locked"><div class="scroll-entry-title">❔ ??? · STILL HIDDEN</div></div>').join('')+'</div>';
}
const _openChar=window.openCharacterScreen;
window.openCharacterScreen=function(returnTo){
  _openChar(returnTo);
  renderPassageList();
};

/* ── Teacher test mode (?zl=starrlight7) ── */
function teleport(zid,r,c,face){
  stopGame();
  save.zone=zid;save.py=r;save.px=c;
  setZone(zid);saveSave(save);
  lastTile=null;
  if(face)tween.facing=face;
  showScreen('explore');
}
if(TEST){
  const box=el('div','');box.id='mqp-test';
  box.innerHTML='<div class="mqp-panel">'+
    '<p>TEST MODE: every trapdoor and firefly shows up. Students never see this panel.</p>'+
    '<button type="button" data-a="wall">🧱 Go to the hollow wall (Castle). Walk right into it 3 times.</button>'+
    '<button type="button" data-a="tree">🌳 Go to the firefly tree (Courtyard). Walk right into it.</button>'+
    '<button type="button" data-a="trap">🚪 Drop a trapdoor next to me</button>'+
    '<button type="button" data-a="vault">▶ Play Echo Vault</button>'+
    '<button type="button" data-a="hollow">▶ Play Firefly Hollow</button>'+
    '<button type="button" data-a="river">▶ Play Under-River</button>'+
    '<button type="button" data-a="forget">↺ Forget found passages (keeps XP)</button>'+
    '</div><button type="button" data-a="toggle">🔦 PASSAGES</button>';
  box.addEventListener('click',e=>{
    const a=e.target&&e.target.getAttribute&&e.target.getAttribute('data-a');
    if(!a)return;
    if(a==='toggle'){box.classList.toggle('open');return;}
    box.classList.remove('open');
    if(a==='wall'){bumpN=0;teleport('castle',WALL.r,WALL.c-WALL.dx,1);setTimeout(()=>showMsg('TEST: WALK RIGHT INTO THE WALL 3 TIMES',2600),300);}
    else if(a==='tree'){ff.rolled=false;teleport('courtyard',TREE.r,TREE.c-1,1);setTimeout(()=>showMsg('TEST: THE FIREFLY IS HERE. WALK RIGHT INTO THE TREE',2600),300);}
    else if(a==='trap'){
      if(!document.getElementById('screen-explore').classList.contains('active')){loadSave();showScreen('explore');}
      setTimeout(()=>{trap=null;if(!placeTrap([save.py,save.px]))showMsg('TEST: NO OPEN FLOOR HERE. TRY ANOTHER SPOT',2200);},250);
    }
    else if(a==='forget'){const s=st();delete s.found;delete s.wallOpen;put(s);showMsg('TEST: PASSAGES FORGOTTEN',1800);}
    else if(PASSAGES[a]){loadSave();openPassage(a);}
  });
  document.body.appendChild(box);
}

window.mqpPassages={TEST,WALL,TREE,state:st,_ff:ff,_trap:()=>trap};
})();
