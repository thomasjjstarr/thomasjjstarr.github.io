/* ══════════════════════════════════════════
   MATH QUEST: CASTLE — STORY & CUT SCENES
   Story: Zorbo the Quizard stole the hero's Golden Pencil and put a
   Lock Spell on every door that makes people do math. He gave the four
   Elemental Keys to his guardian bosses to block the hero's path.

   Loaded after the main game script. It wraps a few game functions
   (start, boss battles, key screen, one secret room, doors) to play
   short, skippable cut scenes. Scenes play once; replay them from the
   hero screen. Only "seen" flags are kept, in this browser's
   localStorage. No student data is collected or sent anywhere.
══════════════════════════════════════════ */
(function(){
'use strict';

/* ── Seen flags ── */
const SEEN_KEY='mqcStorySeen';
function seenAll(){try{return JSON.parse(localStorage.getItem(SEEN_KEY)||'{}')||{};}catch(e){return {};}}
function isSeen(id){return !!seenAll()[id];}
function markSeen(id){const s=seenAll();s[id]=true;try{localStorage.setItem(SEEN_KEY,JSON.stringify(s));}catch(e){}}
function clearSeen(){try{localStorage.removeItem(SEEN_KEY);}catch(e){}}

/* ── Pixel art for new characters and props (original art) ── */
const PALETTE={
  p:'#3d1680',P:'#7b3fe4',Y:'#ffe066',S:'#f2c89b',K:'#1a1a2e',N:'#e8908a',W:'#f4f4f8',
  B:'#8b5a2b',k:'#2a1f3d',E:'#ff8fb1',G:'#c0c4d0',T:'#e8c690',L:'#b892ff',l:'#8a5fe0'
};
const ART={
  zorbo:[
"......pp........",
".....pPPp.......",
".....pPPp.......",
"....pPYPPp......",
"....pPPPPp......",
"...pPPPPYPp.....",
"...pPPPPPPp.....",
"..pPPYPPPPPp....",
".pppppppppppp...",
"...SSSSSSS......",
"...SKSSSKS......",
"...SSSNSSS......",
"...WWWWWWW....Y.",
"....WWWWW....YWY",
"..PPPWWWPPP..BY.",
".PPPPPWPPPPPSB..",
".PPYPPPPPPPP....",
".PPPPPPPPYPP....",
"..PPPPPPPPP.....",
"..PPPPYPPPP.....",
"..pPPPPPPPp.....",
"..kk.....kk....."
  ],
  pencil:[
"EESYYYYYYYYYTT..",
"EESYYYYYYYYYTTkk",
"EESYYYYYYYYYTT.."
  ],
  sock:[
"..LLLL..",
"..LYLL..",
"..LLLL..",
"..LLLY..",
"..LLLL..",
".lLLLL..",
"LLLYLLL.",
"LLLLLLL.",
".llll..."
  ]
};
function pixelCanvas(rows,scale){
  const w=Math.max(...rows.map(r=>r.length)), h=rows.length;
  const c=document.createElement('canvas');
  c.width=w*scale;c.height=h*scale;
  const x=c.getContext('2d');
  rows.forEach((row,ry)=>{for(let rx=0;rx<row.length;rx++){const col=PALETTE[row[rx]];if(col){x.fillStyle=col;x.fillRect(rx*scale,ry*scale,scale,scale);}}});
  return c;
}

/* ── Actors ── */
function spriteImg(key,filter){
  const im=document.createElement('img');
  im.src=(typeof SPRITE_DATA!=='undefined'&&SPRITE_DATA[key])||'';
  im.alt='';
  if(filter)im.style.filter=filter;
  return im;
}
const ACTORS={
  hero:()=>{const c=document.createElement('canvas');c.width=64;c.height=64;try{drawHero(c.getContext('2d'),64,(typeof save!=='undefined'&&save&&save.gear)||{});}catch(e){}return c;},
  zorbo:()=>pixelCanvas(ART.zorbo,4),
  dragon:()=>spriteImg('dragon'),
  gargoyle:()=>spriteImg('dragon','grayscale(1) brightness(1.15) contrast(1.15)'),
  frostbark:()=>spriteImg('orc','hue-rotate(170deg) saturate(1.4) brightness(1.2)'),
  serpent:()=>spriteImg('dragon','hue-rotate(185deg) saturate(1.6) brightness(1.1)'),
  goblin:()=>spriteImg('goblin'),
  door:()=>spriteImg('door')
};
const ITEMS={
  pencil:()=>pixelCanvas(ART.pencil,5),
  sock:()=>pixelCanvas(ART.sock,6),
  door:()=>spriteImg('door'),
  keys:()=>{const d=document.createElement('div');d.className='cs-keys';d.textContent='🔥🪨❄️⚡';return d;},
  homework:()=>{
    const d=document.createElement('div');d.className='cs-homework';
    d.innerHTML='<div class="cs-hw-title">ZORBO’S MATH HOMEWORK</div>'+
      '<div>2 + 2 = 5 <b>✗</b></div><div>7 × 8 = 65 <b>✗</b></div>'+
      '<div>10 − 3 = 11 <b>✗</b></div><div>12 ÷ 4 = banana <b>✗</b></div>'+
      '<div class="cs-hw-grade">F−  SEE ME!</div>';
    return d;
  }
};

/* ── Scenes ──
   Each panel: bg, l (left actor), r (right actor), c (center item),
   who (speaker; empty = narrator), say, fx, la/ra (actor animation),
   card {title, hint} for boss name cards. */
const SCENES={
  opening:{title:'THE GREAT PENCIL HEIST',panels:[
    {bg:'home',l:'hero',c:'pencil',cfx:'shine',who:'HERO',say:'Best pencil in the kingdom. Never breaks. Never runs out of eraser.'},
    {bg:'home',l:'hero',c:'pencil',cfx:'shine',fx:'flicker',who:'',say:'Suddenly, the lights flicker...'},
    {bg:'home',l:'hero',r:'zorbo',ra:'enter',fx:'poof',c:'pencil',who:'ZORBO',say:'A pencil that is never wrong? MINE!'},
    {bg:'home',l:'hero',la:'hit',r:'zorbo',who:'ZORBO',say:'I am Zorbo the Quizard! And by the power of long division...'},
    {bg:'home',l:'hero',r:'zorbo',fx:'glow',who:'ZORBO',say:'LOCK! Now every door in the kingdom makes you do MATH! Mwa-ha-ha!'},
    {bg:'home',l:'hero',r:'zorbo',ra:'exit',who:'ZORBO',say:'Catch me if you can, hero! I’ll be at the Haunted Castle!'},
    {bg:'home',l:'hero',c:'door',who:'DOOR',say:'Halt! To open me, answer this: what is 6 + 7?'},
    {bg:'home',l:'hero',c:'door',who:'HERO',say:'Ugh. 13.'},
    {bg:'home',l:'hero',c:'door',who:'DOOR',say:'Correct. I’m just a door. I didn’t ask for this.'},
    {bg:'castle',l:'hero',la:'cheer',who:'HERO',say:'Hang on, Golden Pencil. I’m coming!'}
  ]},
  bossDragon:{title:'THE DRAGON KING',panels:[
    {bg:'throne',l:'hero',r:'dragon',ra:'enter',fx:'shake',who:'DRAGON KING',say:'So YOU are the hero Zorbo warned me about.'},
    {bg:'throne',l:'hero',r:'dragon',who:'DRAGON KING',say:'He promised me this job would be easy.'},
    {bg:'throne',r:'dragon',card:{title:'THE DRAGON KING',hint:'Fire bounces right off him. Try something that takes away.'}}
  ]},
  afterCastle:{title:'THE OTHER CASTLE',panels:[
    {bg:'throne',l:'hero',r:'dragon',ra:'dizzy',who:'DRAGON KING',say:'Okay, okay! You win! Here, take the Fire Key.'},
    {bg:'throne',l:'hero',r:'dragon',who:'HERO',say:'Where is my Golden Pencil?'},
    {bg:'throne',l:'hero',r:'dragon',who:'DRAGON KING',say:'Sorry, hero. Your pencil isn’t here. Have you checked the other castle?'},
    {bg:'throne',l:'hero',la:'hit',r:'dragon',who:'HERO',say:'There’s ANOTHER castle?!'},
    {bg:'throne',l:'hero',r:'dragon',who:'DRAGON KING',say:'Well... it’s a courtyard. Close enough.'}
  ]},
  bossGargoyle:{title:'THE STONE GARGOYLE',panels:[
    {bg:'courtyard',l:'hero',r:'gargoyle',ra:'enter',who:'STONE GARGOYLE',say:'I have stood on this wall for 300 years.'},
    {bg:'courtyard',l:'hero',r:'gargoyle',who:'STONE GARGOYLE',say:'I can wait for you to get the answer.'},
    {bg:'courtyard',r:'gargoyle',card:{title:'THE STONE GARGOYLE',hint:'Stone cracks when you add up the damage.'}}
  ]},
  afterCourtyard:{title:'INTO THE WOODS',panels:[
    {bg:'courtyard',l:'hero',r:'gargoyle',ra:'dizzy',who:'STONE GARGOYLE',say:'Ow. Fine. He went into the Dark Forest.'},
    {bg:'courtyard',l:'hero',r:'gargoyle',who:'STONE GARGOYLE',say:'He’s scared of the dark, by the way.'},
    {bg:'courtyard',l:'hero',c:'sock',who:'',say:'One of Zorbo’s socks lies on the path. It has little stars on it.'},
    {bg:'courtyard',l:'hero',c:'sock',who:'HERO',say:'...Gross.'}
  ]},
  egg:{title:'A SECRET PAGE',panels:[
    {bg:'secret',l:'hero',c:'homework',who:'',say:'Under the treasure is a crumpled page. Every single answer is wrong.'},
    {bg:'secret',l:'hero',la:'hit',c:'homework',who:'HERO',say:'Ugh, MORE math?!'},
    {bg:'secret',l:'hero',la:'cheer',c:'homework',who:'HERO',say:'...at least it isn’t common core.'}
  ]},
  /* Ready for the areas still to come (Dark Forest, Storm Tower,
     Zorbo's Upside-Down Tower). They play once those areas exist. */
  bossFrostbark:{title:'FROSTBARK',panels:[
    {bg:'forest',l:'hero',r:'frostbark',ra:'enter',who:'FROSTBARK',say:'Everything in my forest is backwards, little hero.'},
    {bg:'forest',r:'frostbark',card:{title:'FROSTBARK, THE FROZEN TREE',hint:'Melt the ice. Division is just multiplying backwards.'}}
  ]},
  afterForest:{title:'THE STORM AHEAD',panels:[
    {bg:'forest',l:'hero',c:'homework',who:'',say:'Far away, Zorbo flaps toward the Storm Tower, dropping homework as he goes.'},
    {bg:'forest',l:'hero',who:'HERO',say:'Every answer on that page is wrong. He really does need help.'}
  ]},
  bossSerpent:{title:'THE STORM SERPENT',panels:[
    {bg:'storm',l:'hero',r:'serpent',ra:'enter',fx:'flash',who:'STORM SERPENT',say:'Quick! Quicker! QUICKEST!'},
    {bg:'storm',r:'serpent',card:{title:'THE STORM SERPENT',hint:'Keep a streak of right answers and the sky will help you.'}}
  ]},
  afterStorm:{title:'FOUR KEYS',panels:[
    {bg:'storm',l:'hero',c:'keys',cfx:'shine',who:'',say:'The four Elemental Keys float together and unlock the Upside-Down Tower.'},
    {bg:'tower',l:'hero',who:'HERO',say:'Who builds a tower from the top down?'},
    {bg:'tower',l:'hero',who:'SIGN',say:'Zorbo did. Planning ahead is for wizards who passed Wizard Math.'}
  ]},
  bossZorbo:{title:'ZORBO THE QUIZARD',panels:[
    {bg:'tower',l:'hero',r:'zorbo',ra:'enter',fx:'poof',who:'ZORBO',say:'Pop quiz! No talking! Eyes on your own paper!'},
    {bg:'tower',r:'zorbo',card:{title:'ZORBO THE QUIZARD',hint:'Watch his hat. Its glow shows his weakness.'}}
  ]},
  ending:{title:'THE GOLDEN PENCIL',panels:[
    {bg:'tower',l:'hero',r:'zorbo',ra:'dizzy',who:'ZORBO',say:'I just wanted to be good at math...'},
    {bg:'tower',l:'hero',r:'zorbo',who:'HERO',say:'Here’s a trick. To times by 9, times by 10, then take one group away.'},
    {bg:'tower',l:'hero',r:'zorbo',ra:'cheer',who:'ZORBO',say:'9 × 7... 70 take away 7... 63! I GOT ONE RIGHT!'},
    {bg:'tower',l:'hero',r:'zorbo',c:'pencil',cfx:'shine',fx:'glow',who:'ZORBO',say:'Spell lifted. And... here is your pencil back. Sorry.'},
    {bg:'castle',r:'zorbo',l:'goblin',who:'',say:'And that is how Zorbo became the kingdom’s (slightly nervous) math tutor. THE END!'}
  ]}
};
const BOSS_INTRO={'Dragon King':'bossDragon','Stone Gargoyle':'bossGargoyle','Frostbark':'bossFrostbark','Storm Serpent':'bossSerpent','Zorbo the Quizard':'bossZorbo'};
const AFTER_BOSS={castle:'afterCastle',courtyard:'afterCourtyard',forest:'afterForest',storm:'afterStorm',tower:'ending'};
const EGG_SECRET='courtyard:12_17';
const REPLAY_ORDER=['opening','bossDragon','afterCastle','bossGargoyle','afterCourtyard','egg','bossFrostbark','afterForest','bossSerpent','afterStorm','bossZorbo','ending'];

/* ── Styles ── */
const css=`
#cs-overlay{position:fixed;inset:0;z-index:9999;display:flex;align-items:center;justify-content:center;background:rgba(5,4,14,.92);-webkit-tap-highlight-color:transparent;user-select:none;-webkit-user-select:none;touch-action:manipulation;animation:csFade .25s ease}
@keyframes csFade{from{opacity:0}to{opacity:1}}
#cs-box{position:relative;width:min(480px,100vw);height:min(720px,100dvh);display:flex;flex-direction:column;overflow:hidden}
#cs-top{display:flex;justify-content:space-between;align-items:center;padding:12px 14px 6px;gap:8px}
#cs-title{font-family:'Press Start 2P',monospace;font-size:9px;color:#ffe066;letter-spacing:.08em;text-shadow:0 0 10px rgba(255,224,102,.6)}
#cs-skip{font-family:'Press Start 2P',monospace;font-size:9px;color:#fff;background:rgba(255,255,255,.08);border:2px solid rgba(255,255,255,.35);border-radius:8px;padding:10px 12px;min-height:40px;cursor:pointer}
#cs-skip:active{transform:scale(.95)}
#cs-stage{position:relative;flex:1;margin:4px 12px;border-radius:14px;overflow:hidden;border:3px solid rgba(255,255,255,.12);box-shadow:inset 0 -40px 60px rgba(0,0,0,.45)}
#cs-stage.bg-home{background:linear-gradient(180deg,#3a2a4a 0%,#5a3d3a 55%,#7a5236 56%,#5c3c26 100%)}
#cs-stage.bg-castle{background:linear-gradient(180deg,#1b1530 0%,#2c2450 55%,#3a3352 56%,#262038 100%)}
#cs-stage.bg-throne{background:radial-gradient(ellipse at 50% 30%,rgba(255,85,85,.25),transparent 60%),linear-gradient(180deg,#2a1020 0%,#4a1a2a 55%,#5a2a3a 56%,#3a1a28 100%)}
#cs-stage.bg-courtyard{background:linear-gradient(180deg,#6fc3ff 0%,#a8e0ff 50%,#4fa34a 51%,#2f7a34 100%)}
#cs-stage.bg-secret{background:radial-gradient(ellipse at 50% 40%,rgba(255,224,102,.3),transparent 55%),linear-gradient(180deg,#1a1a10 0%,#2c2a18 55%,#3a3420 56%,#24200f 100%)}
#cs-stage.bg-forest{background:linear-gradient(180deg,#0b1a14 0%,#123326 55%,#1b4a33 56%,#0f2a1d 100%)}
#cs-stage.bg-storm{background:linear-gradient(180deg,#1a1f3a 0%,#3a4470 55%,#4a4a5a 56%,#2a2a36 100%)}
#cs-stage.bg-tower{background:linear-gradient(0deg,#2a1450 0%,#4b1f9a 55%,#5e3aa8 56%,#2a1450 100%)}
.cs-stars{position:absolute;inset:0;pointer-events:none;background-image:radial-gradient(1px 1px at 20% 15%,#fff,transparent),radial-gradient(1px 1px at 70% 10%,#fff,transparent),radial-gradient(2px 2px at 85% 25%,#ffe066,transparent),radial-gradient(1px 1px at 40% 30%,#fff,transparent);opacity:.6}
.cs-actor{position:absolute;bottom:14%;width:38%;max-width:170px;display:flex;justify-content:center;align-items:flex-end}
.cs-actor.left{left:4%}.cs-actor.right{right:4%}
.cs-actor canvas,.cs-actor img{width:100%;height:auto;image-rendering:pixelated;filter:drop-shadow(0 6px 0 rgba(0,0,0,.35));animation:csBob 1.8s ease-in-out infinite}
.cs-actor.right img{transform:scaleX(1)}
@keyframes csBob{0%,100%{translate:0 0}50%{translate:0 -5px}}
.cs-actor.a-enter{animation:csEnter .5s cubic-bezier(.3,1.6,.5,1)}
@keyframes csEnter{from{transform:scale(.2);opacity:0}to{transform:scale(1);opacity:1}}
.cs-actor.a-exit{animation:csExit 1.1s ease-in forwards}
@keyframes csExit{0%{transform:translate(0,0) rotate(0)}100%{transform:translate(160%,-140%) rotate(25deg);opacity:0}}
.cs-actor.a-hit{animation:csHit .45s}
@keyframes csHit{0%,100%{transform:translateX(0)}20%{transform:translateX(-8px)}40%{transform:translateX(8px)}60%{transform:translateX(-5px)}80%{transform:translateX(5px)}}
.cs-actor.a-dizzy{animation:csDizzy 1.4s ease-in-out infinite}
@keyframes csDizzy{0%,100%{transform:rotate(-6deg)}50%{transform:rotate(6deg)}}
.cs-actor.a-cheer{animation:csCheer .6s ease-in-out 2}
@keyframes csCheer{0%,100%{transform:translateY(0)}50%{transform:translateY(-18px)}}
.cs-item{position:absolute;left:50%;top:34%;transform:translate(-50%,-50%);display:flex;align-items:center;justify-content:center}
.cs-item canvas,.cs-item img{image-rendering:pixelated;max-width:120px;height:auto}
.cs-item img{width:84px}
.cs-item.shine canvas,.cs-item.shine div{filter:drop-shadow(0 0 10px #ffe066) drop-shadow(0 0 20px rgba(255,224,102,.6));animation:csShine 1.6s ease-in-out infinite}
@keyframes csShine{0%,100%{transform:translateY(0) rotate(-4deg)}50%{transform:translateY(-6px) rotate(4deg)}}
.cs-keys{font-size:30px;letter-spacing:4px}
.cs-homework{background:#fffbea;color:#333;font-family:'Outfit',sans-serif;font-size:13px;line-height:1.5;padding:10px 14px;border-radius:4px;transform:rotate(-4deg);box-shadow:0 6px 0 rgba(0,0,0,.3);min-width:170px}
.cs-homework b{color:#e03030;margin-left:6px}
.cs-hw-title{font-weight:700;font-size:11px;border-bottom:1px solid #ccc;margin-bottom:4px}
.cs-hw-grade{color:#e03030;font-weight:700;text-align:right;transform:rotate(-6deg);margin-top:4px}
.cs-fx-poof::after{content:'';position:absolute;right:10%;bottom:20%;width:40%;height:50%;border-radius:50%;background:radial-gradient(circle,rgba(184,146,255,.95),rgba(123,63,228,.6) 45%,transparent 70%);animation:csPoof .7s ease-out forwards;pointer-events:none}
@keyframes csPoof{from{transform:scale(.3);opacity:1}to{transform:scale(1.8);opacity:0}}
.cs-fx-flicker{animation:csFlicker .9s steps(2) 2}
@keyframes csFlicker{0%{filter:brightness(1)}50%{filter:brightness(.25)}100%{filter:brightness(1)}}
.cs-fx-glow{animation:csGlow 1.2s ease-in-out 2}
@keyframes csGlow{0%,100%{box-shadow:inset 0 0 0 rgba(123,63,228,0)}50%{box-shadow:inset 0 0 80px rgba(150,90,255,.9)}}
.cs-fx-flash{animation:csFlash .5s}
@keyframes csFlash{0%{filter:brightness(3)}100%{filter:brightness(1)}}
.cs-fx-shake{animation:csShake .5s}
@keyframes csShake{0%,100%{transform:translate(0)}25%{transform:translate(-6px,3px)}50%{transform:translate(6px,-3px)}75%{transform:translate(-4px,2px)}}
.cs-card{position:absolute;left:6%;right:6%;top:12%;padding:16px 14px;text-align:center;background:rgba(10,8,24,.88);border:3px solid #ff5555;border-radius:12px;box-shadow:0 0 24px rgba(255,85,85,.5);animation:csEnter .45s cubic-bezier(.3,1.6,.5,1)}
.cs-card-title{font-family:'Press Start 2P',monospace;font-size:clamp(11px,3.4vw,15px);color:#ff5555;line-height:1.6;text-shadow:0 0 12px rgba(255,85,85,.6)}
.cs-card-hint{font-family:'Outfit',sans-serif;font-size:16px;color:#ffe066;margin-top:10px;line-height:1.35}
.cs-card-tag{font-family:'Press Start 2P',monospace;font-size:7px;color:#aaa;margin-bottom:8px;letter-spacing:.1em}
#cs-talk{margin:10px 12px 14px;min-height:118px;background:#0e0c22;border:3px solid #fff;border-radius:12px;padding:12px 14px 26px;position:relative;box-shadow:0 4px 0 rgba(0,0,0,.4)}
#cs-who{font-family:'Press Start 2P',monospace;font-size:9px;color:#ffe066;margin-bottom:8px;letter-spacing:.06em;min-height:9px}
#cs-who.zorbo{color:#c9a6ff}#cs-who.hero{color:#7ad9ff}
#cs-say{font-family:'Outfit',sans-serif;font-size:18px;line-height:1.4;color:#fff}
#cs-say.narrator{font-style:italic;color:#ddd}
#cs-next{position:absolute;right:12px;bottom:8px;font-family:'Press Start 2P',monospace;font-size:7px;color:#aaa;animation:csBlink 1s steps(2) infinite}
@keyframes csBlink{50%{opacity:0}}
#cs-dots{position:absolute;left:14px;bottom:10px;display:flex;gap:4px}
#cs-dots span{width:6px;height:6px;border-radius:50%;background:rgba(255,255,255,.25)}
#cs-dots span.on{background:#ffe066}
#cs-replay{margin:14px auto 6px;max-width:440px;padding:0 4px}
#cs-replay .mastery-label{text-align:center}
#cs-replay-list{display:flex;flex-wrap:wrap;gap:8px;justify-content:center}
#cs-replay-list button{font-family:'Press Start 2P',monospace;font-size:8px;color:#fff;background:rgba(123,63,228,.25);border:2px solid #7b3fe4;border-radius:8px;padding:10px;min-height:40px;cursor:pointer;line-height:1.5}
#cs-replay-empty{font-family:'Outfit',sans-serif;font-size:13px;color:#aaa;text-align:center}
@media (prefers-reduced-motion: reduce){#cs-overlay *{animation:none!important}}
`;
const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);

/* ── Player ── */
let playing=null;
function playScene(id,onDone){
  const sc=SCENES[id];
  if(!sc||playing){if(onDone)onDone();return;}
  const wasExploring=(typeof exploring!=='undefined')&&exploring;
  try{exploring=false;}catch(e){}
  const ov=document.createElement('div');
  ov.id='cs-overlay';
  ov.setAttribute('role','dialog');
  ov.setAttribute('aria-label','Story scene: '+sc.title);
  ov.innerHTML='<div id="cs-box"><div id="cs-top"><div id="cs-title"></div><button id="cs-skip" type="button" aria-label="Skip scene">SKIP ▶▶</button></div>'+
    '<div id="cs-stage"><div class="cs-stars"></div></div>'+
    '<div id="cs-talk"><div id="cs-who"></div><div id="cs-say" aria-live="polite"></div><div id="cs-dots"></div><div id="cs-next">TAP ▼</div></div></div>';
  document.body.appendChild(ov);
  ov.querySelector('#cs-title').textContent=sc.title;
  const stage=ov.querySelector('#cs-stage'), who=ov.querySelector('#cs-who'), say=ov.querySelector('#cs-say');
  const dots=ov.querySelector('#cs-dots');
  dots.innerHTML=sc.panels.map(()=>'<span></span>').join('');
  let i=-1, typing=null, full='', shown=0, readyAt=Date.now()+250, done=false;

  function finish(){
    if(done)return;done=true;
    clearInterval(typing);
    document.removeEventListener('keydown',onKey,true);
    ov.remove();
    playing=null;
    markSeen(id);
    if(onDone)onDone();
    else if(wasExploring){try{exploring=true;}catch(e){}}
  }
  function typeOut(){
    clearInterval(typing);
    shown=0;say.textContent='';
    typing=setInterval(()=>{
      shown+=1;
      say.textContent=full.slice(0,shown);
      if(shown%3===0&&typeof beep==='function')beep(who.className==='zorbo'?330:520,0.02,'square',0.012);
      if(shown>=full.length){clearInterval(typing);typing=null;}
    },24);
  }
  function show(n){
    i=n;
    const p=sc.panels[i];
    [...dots.children].forEach((d,k)=>d.classList.toggle('on',k<=i));
    stage.className='bg-'+(p.bg||'castle');
    stage.querySelectorAll('.cs-actor,.cs-item,.cs-card').forEach(e=>e.remove());
    if(p.fx){void stage.offsetWidth;stage.classList.add('cs-fx-'+p.fx);}
    if(p.fx==='poof'&&typeof beep==='function'){beep(200,0.25,'sawtooth',0.05);setTimeout(()=>beep(600,0.15,'triangle',0.05),120);}
    if(p.fx==='glow'&&typeof sndDoor==='function')sndDoor();
    [['l','left','la'],['r','right','ra']].forEach(([k,side,ak])=>{
      if(!p[k]||!ACTORS[p[k]])return;
      const a=document.createElement('div');
      a.className='cs-actor '+side+(p[ak]?' a-'+p[ak]:'');
      a.appendChild(ACTORS[p[k]]());
      stage.appendChild(a);
    });
    if(p.c&&ITEMS[p.c]){
      const it=document.createElement('div');
      it.className='cs-item'+(p.cfx?' '+p.cfx:'');
      it.appendChild(ITEMS[p.c]());
      stage.appendChild(it);
    }
    if(p.card){
      const c=document.createElement('div');c.className='cs-card';
      c.innerHTML='<div class="cs-card-tag">⚠ BOSS ⚠</div><div class="cs-card-title"></div><div class="cs-card-hint"></div>';
      c.querySelector('.cs-card-title').textContent=p.card.title;
      c.querySelector('.cs-card-hint').textContent='💡 '+p.card.hint;
      stage.appendChild(c);
      who.textContent='';who.className='';
      full='Get ready to fight!';say.className='narrator';
      if(typeof sndCrit==='function')sndCrit();
    }else{
      who.textContent=p.who||'';
      who.className=(p.who==='ZORBO'?'zorbo':p.who==='HERO'?'hero':'');
      say.className=p.who?'':'narrator';
      full=p.say||'';
    }
    typeOut();
  }
  function advance(){
    if(done||Date.now()<readyAt)return;
    if(typing){clearInterval(typing);typing=null;say.textContent=full;return;}
    if(i+1>=sc.panels.length){finish();return;}
    readyAt=Date.now()+150;
    show(i+1);
  }
  function onKey(e){
    if(e.key==='Escape'){e.preventDefault();e.stopPropagation();finish();return;}
    if(e.key===' '||e.key==='Enter'||e.key==='ArrowRight'){e.preventDefault();e.stopPropagation();advance();return;}
    if(e.key.startsWith('Arrow')||/^[wasd1-4]$/.test(e.key)){e.preventDefault();e.stopPropagation();}
  }
  ov.querySelector('#cs-skip').addEventListener('click',e=>{e.stopPropagation();finish();});
  ov.addEventListener('click',advance);
  document.addEventListener('keydown',onKey,true);
  playing=id;
  show(0);
}
window.mqcPlayScene=playScene;

/* ── Story text fixes in the existing game ── */
try{
  (ZONES.castle.secrets||[]).forEach(s=>{
    if(s.scroll&&s.scroll.title==='The Lost Keys'){
      s.scroll.text='Long ago, four Elemental Keys of Fire, Stone, Frost, and Lightning sealed the kingdom’s gates. When Zorbo the Quizard stole the Golden Pencil, he gave one key to each of his guardians to block your path. Find all four, and the road to Zorbo will open!';
    }
  });
  const sk=ZONES.castle.monsters['5'];
  if(sk&&sk.name==='Skeleton'&&!sk.flavor)sk.flavor='The Skeleton wants bone-us points!';
}catch(e){}

/* ── Hooks into the game ── */
const _begin=window.beginOrContinue;
window.beginOrContinue=function(){
  if(!isSeen('opening'))playScene('opening',()=>_begin());
  else _begin();
};

const _startBattle=window.startBattle;
window.startBattle=function(r,c,tierKey){
  const m=zone&&zone.monsters&&zone.monsters[tierKey];
  const sid=m&&m.boss&&BOSS_INTRO[m.name];
  if(sid&&!isSeen(sid)){
    exploring=false;
    playScene(sid,()=>_startBattle(r,c,tierKey));
    return;
  }
  _startBattle(r,c,tierKey);
};

const _showKeyScreen=window.showKeyScreen;
window.showKeyScreen=function(keyId,xpGain){
  const sid=AFTER_BOSS[zone&&zone.id];
  if(sid&&!isSeen(sid)){playScene(sid,()=>_showKeyScreen(keyId,xpGain));return;}
  _showKeyScreen(keyId,xpGain);
};

const _scrollContinue=window.scrollContinue;
window.scrollContinue=function(){
  const sec=(typeof curSecret!=='undefined')?curSecret:null;
  if(sec&&sec.key===EGG_SECRET&&!isSeen('egg')){playScene('egg',()=>_scrollContinue());return;}
  _scrollContinue();
};

const DOOR_LINES=[
  'DOOR: I’M JUST A DOOR. I DIDN’T ASK FOR THIS.',
  'DOOR: CORRECT. ZORBO MAKES ME SAY THAT.',
  'DOOR: FINE. YOU MAY PASS. *GRUMBLE*',
  'DOOR: SHOW YOUR WORK NEXT TIME!',
  'DOOR: NICE! THAT’S GOING ON THE FRIDGE.'
];
const _doorSubmit=window.doorSubmit;
window.doorSubmit=function(){
  const before=(save&&save.opened)?save.opened.length:0;
  _doorSubmit();
  if(save&&save.opened&&save.opened.length>before&&Math.random()<0.4){
    showMsg(DOOR_LINES[Math.floor(Math.random()*DOOR_LINES.length)],2200);
  }
};

const _resetGame=window.resetGame;
window.resetGame=function(){
  const before=save;
  _resetGame();
  if(save!==before)clearSeen();
};

/* ── Replay scenes from the hero screen ── */
function renderReplay(){
  const scr=document.getElementById('screen-character');
  if(!scr)return;
  let box=document.getElementById('cs-replay');
  if(!box){
    box=document.createElement('div');box.id='cs-replay';
    box.innerHTML='<p class="mastery-label" style="margin:4px 0 10px">STORY SCENES</p><div id="cs-replay-list"></div>';
    scr.appendChild(box);
  }
  const seen=seenAll();
  const list=box.querySelector('#cs-replay-list');
  const ids=REPLAY_ORDER.filter(id=>seen[id]);
  list.innerHTML=ids.length?'':'<div id="cs-replay-empty">Scenes you watch will show up here.</div>';
  ids.forEach(id=>{
    const b=document.createElement('button');b.type='button';
    b.textContent='▶ '+SCENES[id].title;
    b.addEventListener('click',()=>playScene(id));
    list.appendChild(b);
  });
}
const _openChar=window.openCharacterScreen;
window.openCharacterScreen=function(returnTo){
  _openChar(returnTo);
  renderReplay();
};
})();
