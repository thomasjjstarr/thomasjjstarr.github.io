/* Math Arcade — shared visual effects.
   Include with <script src="arcade-fx.js" defer></script> (after arcade-art.js).
   Visual only: it watches the page and adds motion, colour and feedback.
   It never changes scores, timers or questions, and it reads and stores no student data.
   Respects "reduce motion" settings and pauses when the tab is hidden. */
(function(){
  'use strict';
  var doc=document, root=doc.documentElement;
  var RM=!!(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches);
  var DPR=Math.min(window.devicePixelRatio||1,1.5); // cap for low-end Chromebooks

  /* ── colour helpers ── */
  function hexRgb(h){
    h=(h||'').replace('#','').trim();
    if(h.length===3)h=h.split('').map(function(c){return c+c;}).join('');
    if(!/^[0-9a-f]{6}$/i.test(h))return[57,255,20];
    return[0,2,4].map(function(i){return parseInt(h.substr(i,2),16);});
  }
  var ACC=(getComputedStyle(root).getPropertyValue('--accent')||'#39ff14').trim();
  var A=hexRgb(ACC);
  root.style.setProperty('--fx-a',A.join(','));

  function pageKind(){
    if(doc.getElementById('problem-zone'))return'drill';
    if(doc.getElementById('game-canvas'))return'blaster';
    if(doc.querySelector('.game-grid'))return'hub';
    return'other';
  }
  var KIND=pageKind();
  doc.body.classList.add('fx','fx-'+KIND);
  if(RM)doc.body.classList.add('fx-rm');

  /* ══════════ STYLES ══════════ */
  var css=[
  /* background glow, shared */
  'body.fx{background:radial-gradient(ellipse 80% 55% at 50% -10%,rgba(var(--fx-a),.20),transparent 70%),radial-gradient(ellipse 60% 50% at 100% 100%,rgba(90,60,255,.16),transparent 70%),radial-gradient(ellipse 60% 50% at 0% 85%,rgba(0,200,255,.10),transparent 70%),#0a0a1a;background-attachment:fixed}',
  '#fx-bg{position:fixed;inset:0;width:100%;height:100%;z-index:0;pointer-events:none}',
  '#fx-layer{position:fixed;inset:0;width:100%;height:100%;z-index:9000;pointer-events:none}',
  '.fx #app{position:relative;z-index:1}',
  '.fx-flash{position:fixed;inset:0;z-index:8990;pointer-events:none;opacity:0}',
  '.fx-flash.go{animation:fxFlash .45s ease-out}',
  '@keyframes fxFlash{0%{opacity:1}100%{opacity:0}}',

  /* bouncy title letters */
  '.fx-letter{display:inline-block;animation:fxWave 2.4s ease-in-out infinite;animation-delay:calc(var(--i)*.08s)}',
  '@keyframes fxWave{0%,100%{transform:translateY(0)}50%{transform:translateY(-5px)}}',

  /* chunky arcade buttons */
  '.fx .btn-start,.fx .btn-again{position:relative;overflow:hidden;border-bottom:4px solid rgba(0,0,0,.35);transition:transform .08s,filter .12s}',
  '.fx .btn-start:not(:disabled)::after,.fx .btn-again::after{content:"";position:absolute;top:0;left:-60%;width:40%;height:100%;background:linear-gradient(100deg,transparent,rgba(255,255,255,.55),transparent);transform:skewX(-20deg);animation:fxShine 2.6s ease-in-out infinite}',
  '@keyframes fxShine{0%,55%{left:-60%}100%{left:130%}}',
  '.fx .btn-start:not(:disabled):hover,.fx .btn-again:hover{filter:brightness(1.12)}',
  '.fx .btn-start:not(:disabled):active,.fx .btn-again:active{transform:translateY(3px);border-bottom-width:1px}',
  '.fx .btn-home{transition:border-color .12s,color .12s}.fx .btn-home:hover{border-color:var(--accent);color:var(--accent)}',

  /* cards on the setup screens */
  '.fx .mode-card,.fx .op-card{background:linear-gradient(180deg,rgba(255,255,255,.05),rgba(255,255,255,0) 60%),var(--navy2);transition:transform .12s,border-color .12s,box-shadow .12s}',
  '.fx .mode-card:hover,.fx .op-card:hover{transform:translateY(-2px)}',
  '.fx .mode-card.selected,.fx .op-card.selected{transform:translateY(-2px);background:linear-gradient(180deg,rgba(var(--fx-a),.22),rgba(var(--fx-a),.05)),var(--navy2);box-shadow:0 0 0 1px var(--accent),0 0 18px rgba(var(--fx-a),.45)}',
  '.fx .mode-card.selected .mode-icon img,.fx .op-card.selected .oc-sym img{animation:fxBob 1.2s ease-in-out infinite}',
  '@keyframes fxBob{0%,100%{transform:translateY(0)}50%{transform:translateY(-4px)}}',
  '.fx .hs-chip,.fx .level-bar-wrap,.fx .xp-earned,.fx .mastery-result,.fx .rs{background:linear-gradient(180deg,rgba(255,255,255,.05),rgba(255,255,255,0) 70%),var(--navy2)}',
  '.fx .xp-fill{background:linear-gradient(90deg,#f0c040,#ffe58a,#f0c040);background-size:200% 100%;animation:fxSlide 2s linear infinite}',
  '@keyframes fxSlide{to{background-position:-200% 0}}',

  /* fact chips */
  '.fx .fact-chip{transition:transform .12s,border-color .12s,box-shadow .12s}',
  '.fx .fact-chip:hover{transform:translateY(-2px)}',
  '.fx .fact-chip[data-mastery="mastered"]{box-shadow:inset 0 0 10px rgba(57,255,20,.18)}',
  '.fx .fact-chip[data-mastery="selected"]{box-shadow:0 0 14px rgba(var(--fx-a),.6)}',
  '.fx .fact-chip.fx-tap{animation:fxPop .3s ease-out}',
  '@keyframes fxPop{0%{transform:scale(.8)}60%{transform:scale(1.15)}100%{transform:scale(1)}}',

  /* quiz screen */
  '.fx .problem-zone{background:radial-gradient(ellipse 70% 60% at 50% 45%,rgba(var(--fx-a),.10),transparent 75%)}',
  '.fx .problem-eq{padding:10px 18px;border-radius:10px;background:rgba(10,10,26,.55);border:2px solid rgba(var(--fx-a),.35);box-shadow:0 0 22px rgba(var(--fx-a),.18),inset 0 0 18px rgba(var(--fx-a),.08)}',
  '.fx .problem-eq.fx-new{animation:fxIn .28s cubic-bezier(.2,1.6,.4,1)}',
  '@keyframes fxIn{0%{transform:scale(.6);opacity:0}100%{transform:scale(1);opacity:1}}',
  '.fx .problem-eq.fx-good{border-color:#39ff14;box-shadow:0 0 30px rgba(57,255,20,.55),inset 0 0 18px rgba(57,255,20,.2)}',
  '.fx .problem-eq.fx-bad{border-color:#ff4444;box-shadow:0 0 26px rgba(255,68,68,.5),inset 0 0 18px rgba(255,68,68,.18)}',
  '.fx .answer-display{transition:color .1s}',
  '.fx .answer-display.fx-key{animation:fxKey .14s ease-out}',
  '@keyframes fxKey{0%{transform:scale(1.25)}100%{transform:scale(1)}}',
  '.fx .fb-msg{font-size:11px;padding:8px 18px;border-radius:6px;transform:translateY(6px) scale(.9)}',
  '.fx .fb-msg.show{transform:translateY(0) scale(1)}',
  '.fx .fb-msg.ok{background:rgba(57,255,20,.18);box-shadow:0 0 14px rgba(57,255,20,.35)}',
  '.fx .fb-msg.no{background:rgba(255,68,68,.16);box-shadow:0 0 14px rgba(255,68,68,.3);color:#ff8080}',
  '.fx .quiz-hud,.fx .game-hud{background:linear-gradient(180deg,rgba(var(--fx-a),.16),rgba(15,21,48,.95));box-shadow:0 4px 14px rgba(0,0,0,.35)}',
  '.fx .hud-val.fx-bump,.fx .gh-item.fx-bump{animation:fxBump .3s ease-out}',
  '@keyframes fxBump{0%{transform:scale(1)}40%{transform:scale(1.35);color:#fff;text-shadow:0 0 12px var(--accent)}100%{transform:scale(1)}}',
  '.fx #timer-bar{background:linear-gradient(90deg,rgba(255,255,255,.0),rgba(255,255,255,.35),rgba(255,255,255,0)) 0 0/60px 100% repeat-x,var(--accent);animation:fxStripe .8s linear infinite}',
  '@keyframes fxStripe{to{background-position:-60px 0,0 0}}',
  '.fx #timer-bar.warn{background:linear-gradient(90deg,rgba(255,255,255,0),rgba(255,255,255,.35),rgba(255,255,255,0)) 0 0/60px 100% repeat-x,#ff4444}',
  '.fx .hud-stat.fx-hurry .hud-val{color:#ff6b6b;text-shadow:0 0 10px rgba(255,68,68,.7)}',
  '.fx .hud-stat.fx-tick .hud-val{animation:fxBump .35s ease-out}',
  '.fx .streak-txt.show{padding:4px 10px;border-radius:12px;background:rgba(240,192,64,.12)}',

  /* numpad: chunky 3D keys + ripple */
  '.fx .np{position:relative;overflow:hidden;min-height:50px;display:flex;align-items:center;justify-content:center;border-bottom:4px solid rgba(0,0,0,.45);background:linear-gradient(180deg,rgba(255,255,255,.07),rgba(255,255,255,0) 55%),var(--navy3);transition:transform .06s,border-bottom-width .06s,background-color .08s}',
  '.fx .np:active{transform:translateY(3px);border-bottom-width:1px}',
  '.fx .np.clr{background:linear-gradient(180deg,rgba(255,255,255,.05),rgba(255,255,255,0) 55%),rgba(255,68,68,.14)}',
  '.fx .np.ent{background:linear-gradient(180deg,rgba(255,255,255,.28),rgba(255,255,255,0) 60%),var(--accent)}',
  '.fx-ripple{position:absolute;width:12px;height:12px;margin:-6px 0 0 -6px;border-radius:50%;background:rgba(255,255,255,.55);pointer-events:none;animation:fxRipple .4s ease-out forwards}',
  '@keyframes fxRipple{to{transform:scale(9);opacity:0}}',
  '@media (max-height:640px){.fx .np{min-height:42px;padding:10px 6px}}',
  '.fx-blaster .np{min-height:40px;padding:10px 4px}@media (max-height:640px){.fx-blaster .np{min-height:36px;padding:8px 4px}}',

  /* popups */
  '.fx-pop{position:fixed;z-index:9001;pointer-events:none;font-family:"Press Start 2P",monospace;white-space:nowrap;transform:translate(-50%,-50%);animation:fxRise .9s ease-out forwards;text-shadow:0 2px 0 rgba(0,0,0,.6),0 0 12px currentColor}',
  '@keyframes fxRise{0%{opacity:0;transform:translate(-50%,-30%) scale(.6)}15%{opacity:1;transform:translate(-50%,-60%) scale(1.15)}100%{opacity:0;transform:translate(-50%,-260%) scale(1)}}',
  '.fx-callout{position:fixed;left:50%;top:38%;z-index:9002;pointer-events:none;font-family:"Press Start 2P",monospace;font-size:clamp(18px,6vw,30px);text-align:center;line-height:1.5;color:#fff;white-space:nowrap;transform:translate(-50%,-50%);animation:fxCall 1.3s ease-out forwards;text-shadow:0 3px 0 rgba(0,0,0,.6),0 0 18px var(--fx-c,#f0c040),0 0 36px var(--fx-c,#f0c040)}',
  '@keyframes fxCall{0%{opacity:0;transform:translate(-50%,-50%) scale(.3) rotate(-8deg)}18%{opacity:1;transform:translate(-50%,-50%) scale(1.15) rotate(2deg)}30%{transform:translate(-50%,-50%) scale(1) rotate(0)}80%{opacity:1}100%{opacity:0;transform:translate(-50%,-70%) scale(1)}}',

  /* results */
  '.fx-stars{display:flex;gap:10px;justify-content:center;margin-top:4px}',
  '.fx-star{width:clamp(30px,9vw,42px);height:clamp(30px,9vw,42px);opacity:.22;filter:grayscale(1)}',
  '.fx-star.on{opacity:1;filter:drop-shadow(0 0 10px #f0c040);animation:fxStar .45s cubic-bezier(.2,1.8,.4,1) both;animation-delay:calc(var(--i)*.22s + .2s)}',
  '@keyframes fxStar{0%{transform:scale(0) rotate(-90deg)}100%{transform:scale(1) rotate(0)}}',
  '.fx .screen.active .result-emoji,.fx .screen.active .over-title{animation:fxIn .45s cubic-bezier(.2,1.6,.4,1) both}',
  '.fx .screen.active .rs{animation:fxUp .35s ease-out both}',
  '.fx .screen.active .rs:nth-child(2){animation-delay:.07s}.fx .screen.active .rs:nth-child(3){animation-delay:.14s}.fx .screen.active .rs:nth-child(4){animation-delay:.21s}',
  '.fx .screen.active .xp-earned{animation:fxUp .35s .28s ease-out both}',
  '.fx .screen.active .mastery-result{animation:fxUp .35s .36s ease-out both}',
  '@keyframes fxUp{0%{opacity:0;transform:translateY(14px)}100%{opacity:1;transform:translateY(0)}}',
  '.fx #screen-results .result-title{animation:fxIn .45s .1s cubic-bezier(.2,1.6,.4,1) both}',

  /* hub game pages (Practice / Challenge) */
  '.fx-hub .game-card{animation:fxUp .45s ease-out backwards;animation-delay:calc(var(--i,0)*.09s + .1s)}',
  '.fx-hub .game-card::after{content:"";position:absolute;top:0;left:-70%;width:45%;height:100%;background:linear-gradient(100deg,transparent,rgba(255,255,255,.14),transparent);transform:skewX(-20deg);pointer-events:none;transition:left .6s ease-out}',
  '.fx-hub .game-card:hover::after{left:130%}',
  '.fx-hub .game-card{background:radial-gradient(ellipse 90% 70% at 50% 0%,color-mix(in srgb,var(--card-color,#f0c040) 22%,transparent),transparent 70%),var(--navy2)}',
  '.fx-hub .card-symbol{animation:fxBob 1.8s ease-in-out infinite;animation-delay:calc(var(--i,0)*-.4s)}',
  '.fx-hub .card-play{position:relative;overflow:hidden;border-radius:4px;border-bottom:3px solid rgba(0,0,0,.35);animation:fxGlow 1.6s ease-in-out infinite alternate}',
  '@keyframes fxGlow{from{box-shadow:0 0 0 rgba(255,255,255,0)}to{box-shadow:0 0 16px var(--card-color,#f0c040)}}',
  '.fx-hub .mode-icon-big img{animation:fxBob 1.6s ease-in-out infinite}',
  '.fx-shoot{position:fixed;z-index:1;top:0;left:0;width:110px;height:2px;border-radius:2px;pointer-events:none;background:linear-gradient(90deg,rgba(255,255,255,0),#fff);animation:fxShoot 1.1s ease-in forwards}',
  '@keyframes fxShoot{0%{opacity:0;transform:translate(var(--sx),var(--sy)) rotate(25deg)}15%{opacity:1}100%{opacity:0;transform:translate(calc(var(--sx) + 420px),calc(var(--sy) + 196px)) rotate(25deg)}}',

  /* reduce motion: keep colours, drop movement */
  '@media (prefers-reduced-motion:reduce){.fx *,.fx *::before,.fx *::after{animation-duration:.01ms!important;animation-iteration-count:1!important;transition-duration:.01ms!important}.fx-letter{animation:none!important}}'
  ].join('\n');
  var st=doc.createElement('style');st.id='fx-style';st.textContent=css;doc.head.appendChild(st);

  /* ══════════ PARTICLE LAYER (only runs while something is moving) ══════════ */
  var layer=null,lctx=null,parts=[],lRaf=0,lLast=0;
  function ensureLayer(){
    if(layer)return;
    layer=doc.createElement('canvas');layer.id='fx-layer';doc.body.appendChild(layer);
    lctx=layer.getContext('2d');sizeLayer();
    window.addEventListener('resize',sizeLayer);
  }
  function sizeLayer(){if(!layer)return;layer.width=Math.round(innerWidth*DPR);layer.height=Math.round(innerHeight*DPR);if(lctx)lctx.setTransform(DPR,0,0,DPR,0,0);}
  var MAXP=110;
  function burst(x,y,opts){
    if(RM)return;
    ensureLayer();if(!lctx)return;
    opts=opts||{};
    var n=opts.n||16,cols=opts.colors||[ACC,'#ffffff','#f0c040'];
    for(var i=0;i<n&&parts.length<MAXP;i++){
      var a=Math.random()*6.283,sp=(opts.speed||220)*(0.4+Math.random()*0.8);
      parts.push({x:x,y:y,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp-(opts.lift||60),g:opts.gravity==null?420:opts.gravity,
        life:opts.life||0.75,max:opts.life||0.75,s:(opts.size||5)*(0.6+Math.random()*0.8),c:cols[i%cols.length],
        rot:Math.random()*6.283,vr:(Math.random()-.5)*10,conf:!!opts.confetti});
    }
    if(!lRaf){lLast=performance.now();lRaf=requestAnimationFrame(tick);}
  }
  function confetti(n){
    if(RM)return;
    ensureLayer();if(!lctx)return;
    var cols=['#ff4fa3','#39ff14','#f0c040','#00e5ff','#b44fff','#ffffff'];
    for(var i=0;i<n&&parts.length<MAXP;i++){
      parts.push({x:Math.random()*innerWidth,y:-10-Math.random()*innerHeight*0.4,vx:(Math.random()-.5)*60,vy:60+Math.random()*90,g:30,
        life:3.2,max:3.2,s:5+Math.random()*4,c:cols[i%cols.length],rot:Math.random()*6.283,vr:(Math.random()-.5)*8,conf:true,sway:Math.random()*6.283});
    }
    if(!lRaf){lLast=performance.now();lRaf=requestAnimationFrame(tick);}
  }
  function tick(t){
    var dt=Math.min(0.05,(t-lLast)/1000);lLast=t;
    lctx.clearRect(0,0,innerWidth,innerHeight);
    for(var i=parts.length-1;i>=0;i--){
      var p=parts[i];
      p.life-=dt;if(p.life<=0||p.y>innerHeight+20){parts.splice(i,1);continue;}
      p.vy+=p.g*dt;
      if(p.conf&&p.sway!=null){p.sway+=dt*3;p.x+=Math.sin(p.sway)*40*dt;}
      p.x+=p.vx*dt;p.y+=p.vy*dt;p.rot+=p.vr*dt;
      lctx.globalAlpha=Math.min(1,p.life/p.max*1.6);
      lctx.fillStyle=p.c;
      if(p.conf){
        lctx.save();lctx.translate(p.x,p.y);lctx.rotate(p.rot);
        lctx.fillRect(-p.s/2,-p.s/4,p.s,p.s/2*(0.4+Math.abs(Math.sin(p.rot))));lctx.restore();
      }else{
        var s=p.s*(p.life/p.max);lctx.fillRect(p.x-s/2,p.y-s/2,s,s);
      }
    }
    lctx.globalAlpha=1;
    if(parts.length){lRaf=requestAnimationFrame(tick);}else{lRaf=0;lctx.clearRect(0,0,innerWidth,innerHeight);}
  }

  /* ══════════ SMALL HELPERS ══════════ */
  var flashEl=null;
  function flash(color){
    if(!flashEl){flashEl=doc.createElement('div');flashEl.className='fx-flash';doc.body.appendChild(flashEl);}
    flashEl.style.background='radial-gradient(ellipse at center,transparent 35%,'+color+' 100%)';
    flashEl.style.opacity='';
    if(RM){return;}
    flashEl.classList.remove('go');void flashEl.offsetWidth;flashEl.classList.add('go');
  }
  function popText(x,y,txt,color,size){
    var el=doc.createElement('div');el.className='fx-pop';el.textContent=txt;
    el.style.left=x+'px';el.style.top=y+'px';el.style.color=color||'#fff';el.style.fontSize=(size||14)+'px';
    if(RM)el.style.animation='none';
    doc.body.appendChild(el);setTimeout(function(){el.remove();},RM?600:950);
  }
  function callout(txt,color){
    var el=doc.createElement('div');el.className='fx-callout';el.textContent=txt;
    if(color)el.style.setProperty('--fx-c',color);
    if(RM)el.style.animation='none';
    doc.body.appendChild(el);setTimeout(function(){el.remove();},RM?900:1350);
  }
  function restart(el,cls){if(!el)return;el.classList.remove(cls);void el.offsetWidth;el.classList.add(cls);}
  function center(el){var r=el.getBoundingClientRect();return{x:r.left+r.width/2,y:r.top+r.height/2};}
  function letters(el){
    if(!el||el.dataset.fxLetters)return;
    el.dataset.fxLetters='1';
    el.setAttribute('aria-label',el.textContent.replace(/\s+/g,' ').trim());
    var i=0,out=[];
    el.childNodes.forEach(function(n){
      if(n.nodeType===3){
        n.textContent.split('').forEach(function(ch){
          if(ch===' '){out.push(doc.createTextNode(' '));return;}
          var s=doc.createElement('span');s.className='fx-letter';s.style.setProperty('--i',i++);s.textContent=ch;out.push(s);
        });
      }else out.push(n.cloneNode(true));
    });
    el.textContent='';out.forEach(function(n){if(n.nodeType===1&&n.classList.contains('fx-letter'))n.setAttribute('aria-hidden','true');el.appendChild(n);});
  }
  function countUp(el,ms){
    var raw=el.textContent.trim(),m=raw.match(/^([+]?)(\d+)(.*)$/);
    if(!m||RM)return;
    var end=parseInt(m[2],10);if(end<=0)return;
    var t0=performance.now();
    (function step(t){
      var k=Math.min(1,(t-t0)/ms),e=1-Math.pow(1-k,3);
      el.textContent=m[1]+Math.round(end*e)+m[3];
      if(k<1)requestAnimationFrame(step);else el.textContent=raw;
    })(t0);
  }
  var STAR_SVG='<svg viewBox="0 0 16 16" class="fx-star" aria-hidden="true" shape-rendering="crispEdges"><path fill="#f0c040" d="M7 1h2v3h2v1h4v2h-1v1h-1v1h-1v2h1v3h-2v-1h-2v-1H7v1H5v1H3v-3h1V9H3V8H2V7H1V5h4V4h2z"/><path fill="#fff6c8" d="M7 4h1v3H7z"/></svg>';
  function starsRow(n){
    var row=doc.createElement('div');row.className='fx-stars';row.setAttribute('role','img');row.setAttribute('aria-label',n+' of 3 stars');
    for(var i=0;i<3;i++){row.insertAdjacentHTML('beforeend',STAR_SVG);var s=row.lastChild;s.style.setProperty('--i',i);if(i<n)s.classList.add('on');}
    return row;
  }

  /* numpad ripple (all games) */
  doc.addEventListener('pointerdown',function(e){
    var k=e.target.closest&&e.target.closest('.np');if(!k||RM)return;
    var r=k.getBoundingClientRect(),rp=doc.createElement('span');rp.className='fx-ripple';
    rp.style.left=(e.clientX-r.left)+'px';rp.style.top=(e.clientY-r.top)+'px';
    k.appendChild(rp);setTimeout(function(){rp.remove();},420);
  },{passive:true});

  /* ══════════ STARFIELD BACKGROUND (drill + blaster menus) ══════════ */
  function starfield(pauseWhen){
    var cv=doc.createElement('canvas');cv.id='fx-bg';doc.body.insertBefore(cv,doc.body.firstChild);
    var g=cv.getContext('2d');if(!g)return;
    var W=0,H=0,stars=[],raf=0,last=0;
    function size(){W=innerWidth;H=innerHeight;cv.width=Math.round(W*DPR);cv.height=Math.round(H*DPR);g.setTransform(DPR,0,0,DPR,0,0);
      var n=Math.min(90,Math.round(W*H/9000));stars=[];
      for(var i=0;i<n;i++){var z=Math.random();stars.push({x:Math.random()*W,y:Math.random()*H,z:z,tw:Math.random()*6.283,
        c:i%9===0?'rgba('+A.join(',')+',':(i%7===0?'rgba(140,200,255,':'rgba(255,255,255,')});}
      draw(0);}
    function draw(dt){
      g.clearRect(0,0,W,H);
      for(var i=0;i<stars.length;i++){var s=stars[i];
        s.y+=(6+s.z*26)*dt;if(s.y>H){s.y-=H;s.x=Math.random()*W;}
        s.tw+=dt*(1+s.z*2);
        var a=0.25+0.55*s.z*(0.6+0.4*Math.sin(s.tw)),sz=s.z>0.82?2:1;
        g.fillStyle=s.c+a.toFixed(2)+')';g.fillRect(Math.round(s.x),Math.round(s.y),sz,sz);}
    }
    function loop(t){
      raf=0;
      if(doc.hidden||(pauseWhen&&pauseWhen()))return; // restarted by the poll below
      var dt=Math.min(0.1,(t-last)/1000);
      if(dt>=1/30){last=t;draw(dt);} // 30 fps is plenty for a background
      raf=requestAnimationFrame(loop);
    }
    function start(){if(RM||raf)return;last=performance.now();raf=requestAnimationFrame(loop);}
    size();window.addEventListener('resize',size);
    doc.addEventListener('visibilitychange',start);
    setInterval(function(){if(!raf&&!doc.hidden&&!(pauseWhen&&pauseWhen()))start();},700);
    start();
  }

  /* ══════════ DRILL GAMES ══════════ */
  var PRAISE=['NICE!','GREAT!','AWESOME!','SUPER!','YES!','BOOM!','WOW!','COOL!','STELLAR!','BRILLIANT!'];
  function initDrill(){
    starfield();
    letters(doc.querySelector('.game-title'));

    var fb=doc.getElementById('feedback'),eq=doc.querySelector('.problem-eq'),ans=doc.getElementById('ans-display');
    var score=doc.getElementById('hud-score'),streakEl=doc.getElementById('streak-txt'),zone=doc.getElementById('problem-zone');
    var lastStreakShown=0;

    /* right / wrong */
    var lastFb='';
    new MutationObserver(function(){
      var c=fb.className;if(c===lastFb)return;lastFb=c;
      if(!/\bshow\b/.test(c)){eq.classList.remove('fx-good','fx-bad');return;}
      var p=center(ans.getBoundingClientRect().width?ans:eq);
      if(/\bok\b/.test(c)){
        var m=fb.textContent.match(/\+(\d+)/),pts=m?parseInt(m[1],10):1;
        eq.classList.remove('fx-bad');eq.classList.add('fx-good');
        burst(p.x,p.y,{n:pts>1?22:14,speed:pts>1?280:220});
        popText(p.x,p.y-10,'+'+pts+' '+PRAISE[Math.floor(Math.random()*PRAISE.length)],pts>1?'#f0c040':'#7dff5a',pts>2?16:13);
        flash('rgba(57,255,20,.28)');
        restart(score,'fx-bump');
      }else{
        var num=fb.textContent.replace(/[^\d]/g,'');
        if(num)fb.textContent='OOPS! IT’S '+num;
        eq.classList.remove('fx-good');eq.classList.add('fx-bad');
        flash('rgba(255,68,68,.30)');
      }
    }).observe(fb,{attributes:true,attributeFilter:['class']});

    /* new question pops in */
    var qa=doc.getElementById('q-a'),qb=doc.getElementById('q-b'),qKey='';
    new MutationObserver(function(){
      var k=qa.textContent+'|'+qb.textContent+'|'+Date.now();
      if(k===qKey)return;qKey=k;
      eq.classList.remove('fx-good','fx-bad');restart(eq,'fx-new');
    }).observe(qa,{childList:true,characterData:true,subtree:true});

    /* typed digits pop */
    new MutationObserver(function(){if(!ans.classList.contains('ph'))restart(ans,'fx-key');})
      .observe(ans,{childList:true,characterData:true,subtree:true});

    /* streak milestones */
    new MutationObserver(function(){
      var m=streakEl.textContent.match(/x(\d+)/),n=m?parseInt(m[1],10):0;
      if(!/\bshow\b/.test(streakEl.className))n=0;
      if(n>lastStreakShown&&n>=5&&n%5===0){
        callout(n+' IN A ROW!',n>=10?'#ff6b00':'#f0c040');
        var p=center(zone);burst(p.x,p.y,{n:30,speed:340,colors:['#f0c040','#ff6b00','#ffffff',ACC]});
      }
      lastStreakShown=n;
    }).observe(streakEl,{childList:true,characterData:true,subtree:true,attributes:true});

    /* timer hurry-up */
    var tEl=doc.getElementById('hud-timer'),tStat=doc.getElementById('hud-timer-stat');
    if(tEl&&tStat)new MutationObserver(function(){
      var v=parseInt(tEl.textContent,10);
      tStat.classList.toggle('fx-hurry',v<=10&&v>0);
      if(v<=5&&v>0)restart(tStat,'fx-tick');else tStat.classList.remove('fx-tick');
    }).observe(tEl,{childList:true,characterData:true,subtree:true});

    /* fact chip tap pop (grid is rebuilt on every tap, so find the new chip by its label) */
    var grid=doc.getElementById('fact-grid');
    if(grid)grid.addEventListener('click',function(e){
      var chip=e.target.closest('.fact-chip');if(!chip)return;
      var lbl=(chip.querySelector('.fc-label')||{}).textContent;
      grid.querySelectorAll('.fact-chip').forEach(function(c){
        var l=c.querySelector('.fc-label');if(l&&l.textContent===lbl)c.classList.add('fx-tap');
      });
    });

    watchScreens({
      quiz:function(){lastStreakShown=0;callout('GO!',ACC);},
      results:function(){
        var pctEl=doc.getElementById('r-pct'),pct=parseInt(pctEl&&pctEl.textContent,10)||0;
        var tried=parseInt((doc.getElementById('r-total')||{}).textContent,10)||0;
        var n=tried===0?0:pct>=90?3:pct>=70?2:pct>=40?1:0;
        var title=doc.getElementById('r-title'),old=doc.querySelector('#screen-results .fx-stars');
        if(old)old.remove();
        if(title)title.parentNode.insertBefore(starsRow(n),title.nextSibling);
        doc.querySelectorAll('#screen-results .rs-val, #xp-earned').forEach(function(el){countUp(el,800);});
        if(n>=2)setTimeout(function(){confetti(n===3?90:50);},250);
        var nh=doc.getElementById('new-hs');if(nh&&nh.style.display!=='none')setTimeout(function(){confetti(40);},700);
      }
    });
  }

  /* screen change watcher (drill + blaster) */
  function watchScreens(handlers){
    var current='';
    function check(){
      var act=doc.querySelector('.screen.active');if(!act)return;
      var id=act.id.replace('screen-','');
      if(id===current)return;current=id;
      if(handlers[id])setTimeout(handlers[id],30);
    }
    doc.querySelectorAll('.screen').forEach(function(s){new MutationObserver(check).observe(s,{attributes:true,attributeFilter:['class']});});
    check();
  }

  /* ══════════ LASER BLASTER (menus + results; the game canvas has its own effects) ══════════ */
  function initBlaster(){
    starfield(function(){var g=doc.getElementById('screen-game');return g&&g.classList.contains('active');});
    letters(doc.querySelector('.game-title'));
    watchScreens({
      over:function(){
        doc.querySelectorAll('#screen-over .rs-val, #o-xp').forEach(function(el){countUp(el,900);});
        var nh=doc.getElementById('new-hs');if(nh&&nh.style.display!=='none'){confetti(80);callout('NEW HIGH SCORE!','#f0c040');}
      }
    });
    /* bump HUD numbers when they change */
    ['g-score','g-wave','g-lives'].forEach(function(id){
      var el=doc.getElementById(id);if(!el)return;var box=el.parentNode,prev=el.textContent;
      new MutationObserver(function(){if(el.textContent!==prev){prev=el.textContent;restart(box,'fx-bump');}})
        .observe(el,{childList:true,characterData:true,subtree:true});
    });
  }

  /* ══════════ HUB GAME PAGES (Practice / Challenge) ══════════ */
  function initHub(){
    letters(doc.querySelector('.mode-title-big'));
    doc.querySelectorAll('.game-card').forEach(function(c,i){c.style.setProperty('--i',i);});
    if(RM)return;
    /* an occasional shooting star */
    setInterval(function(){
      if(doc.hidden)return;
      var s=doc.createElement('div');s.className='fx-shoot';
      s.style.setProperty('--sx',(Math.random()*innerWidth*0.7)+'px');
      s.style.setProperty('--sy',(Math.random()*innerHeight*0.35)+'px');
      doc.body.appendChild(s);setTimeout(function(){s.remove();},1200);
    },4200);
  }

  function init(){
    if(KIND==='drill')initDrill();
    else if(KIND==='blaster')initBlaster();
    else if(KIND==='hub')initHub();
  }
  if(doc.readyState==='loading')doc.addEventListener('DOMContentLoaded',init);else init();
  window.ARCADEFX={burst:burst,confetti:confetti,popText:popText,callout:callout,flash:flash,reducedMotion:RM};
})();
