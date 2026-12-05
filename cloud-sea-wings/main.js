'use strict';
/* ============ data ============ */
const DIFF=['やさしい','ふつう','むずかしい'];
const STG=[{no:'第一面',name:'朝凪の群島',mus:'s1'},{no:'第二面',name:'夕映えの断崖',mus:'s2'},{no:'第三面',name:'月下の雲海',mus:'s3'}];
const TLS=[
'1 column .5;3 sweep L;5.5 sweep R;8 pincer;10.5 gun 1;13 fighters L;14.5 fighters R;17 column .25;17.5 column .75;20 spin .5;23 gun 2;26 sweep L;27 sweep R;29 fighters L;31 bomber .5;37 mid;40 column .3;41 column .7;43 fighters R;45 spin .3;46 spin .7;49 gun 2;52 sweep L;53.5 sweep R;55 bomber .35;58 fighters L;59 fighters R;62 pincer;66 boss',
'1 fighters L;2.5 fighters R;4 turrets 3;7 boats 2;9 column .7;11 gun 1;12 turrets 3;15 sweep R;16 fighters L;18 boats 3;20 spin .6;22 turrets 4;24 bomber .7;29 fighters R;30 fighters L;33 mid;36 turrets 4;37 boats 2;39 gun 2;42 sweep L;43 sweep R;45 bomber .3;47 turrets 3;50 spin .4;51 spin .8;54 fighters L;55 fighters R;57 boats 3;60 gun 2;65 boss',
'1 wall;3 darts 4;5 fighters L;6 fighters R;8 spin .5;10 darts 6;12 gun 2;14 wall;16 bomber .5;21 darts 6;23 fighters L;23.5 fighters R;26 mid;29 spin .3;29.5 spin .7;32 wall;33 darts 6;36 bomber .3;37 bomber .7;43 gun 2;45 darts 8;47 fighters L;48 fighters R;50 spin .5;52 wall;54 darts 8;59 boss'
].map(s=>s.split(';').map(x=>{const p=x.trim().split(' ');return{t:+p[0],w:p[1],a:p[2]};}));
const EXT=[300000,1000000,2500000];
const ET={drone:{hp:3,rx:14,ry:14,sc:100},fighter:{hp:6,rx:16,ry:14,sc:300},dart:{hp:4,rx:12,ry:12,sc:250},gun:{hp:46,rx:28,ry:22,sc:900},spin:{hp:34,rx:21,ry:21,sc:700},
  bomber:{hp:160,rx:48,ry:26,sc:4000,big:1},mid:{hp:1000,rx:60,ry:46,sc:30000,big:1},tur:{hp:18,rx:14,ry:14,sc:600,gr:1},boat:{hp:30,rx:12,ry:30,sc:800,gr:1}};
let opt={diff:1,mus:true,sfx:true};try{Object.assign(opt,JSON.parse(localStorage.getItem('csw2-opt')||'{}'));}catch(e){}
let rec=[];try{rec=JSON.parse(localStorage.getItem('csw2-rec')||'[]');}catch(e){}
function save(){try{localStorage.setItem('csw2-opt',JSON.stringify(opt));localStorage.setItem('csw2-rec',JSON.stringify(rec));}catch(e){}}
Snd.setMus(opt.mus);Snd.setSfx(opt.sfx);

/* ============ state ============ */
let state='title',menu=null,showRec=false,time=0,recorded=false;
let T=0,tli=0,stage=0,loop=0,score=0,lives=3,bombs=3,power=1,grazeN=0,stGraze=0,stMiss=0,extIdx=0,credits=0;
let bg=makeBG(0),fade=0,fadeDir=0,fadeCb=null;
const pl={x:VW/2,y:VH-90,px:VW/2,inv:0,dead:0,cd:0,bank:0};
let trail=[],focus=false,optK=0,shotN=0,pb=[],eb=[],en=[],it=[],fx=[],lasers=[],boss=null,warnT=0,bombT=0,bombX=0,bombY=0;
let hitStop=0,slowT=0,shake=0,flash=0,SP=1,DN=1,resT=0,res=null,endT=0,overT=0,toRes=0,touchUI=false;
const msg={text:'',t:0,d:1,sub:''},card={t:0};
const say=(text,d,sub)=>{msg.text=text;msg.t=msg.d=d;msg.sub=sub||'';};
const N=x=>Math.max(1,Math.round(x*DN));
const mult=()=>1+Math.min(grazeN,400)/100;
const aim=(x,y)=>Math.atan2(pl.y-y,pl.x-x);
const hiScore=()=>Math.max(rec.length?rec[0].s:0,score);
function shoot(x,y,a,sp,col,kind){const s=sp*SP;eb.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,a:a-Math.PI/2,col,kind,gz:0});}
function fan(x,y,a,n,spr,sp,col,kind){for(let i=0;i<n;i++)shoot(x,y,a+(n>1?(i/(n-1)-.5)*spr:0),sp,col,kind);}
function ring(x,y,n,off,sp,col,kind){for(let i=0;i<n;i++)shoot(x,y,off+i/n*TAU,sp,col,kind);}
function ev(o,i,iv){if(o.c[i]<=0){o.c[i]=iv;return true;}return false;}

/* ============ flow ============ */
function setFade(cb){if(fadeDir===1)return;fadeDir=1;fadeCb=cb;}
function clearWorld(){pb=[];eb=[];en=[];it=[];fx=[];lasers=[];trail=[];boss=null;warnT=0;bombT=0;toRes=0;}
function newGame(){Snd.sfx.sel();setFade(()=>{score=0;lives=opt.diff===0?5:3;bombs=3;power=1;grazeN=0;extIdx=0;credits=0;loop=0;stage=0;recorded=false;menu=null;startStage();});}
function startStage(){state='play';menu=null;bg=makeBG(stage);T=0;tli=0;stGraze=0;stMiss=0;clearWorld();
  Object.assign(pl,{x:VW/2,y:VH-90,px:VW/2,inv:2.5,dead:0,cd:0,bank:0});card.t=3.6;Snd.music(STG[stage].mus);}
function record(){if(recorded||!score)return;recorded=true;rec.push({s:score,st:stage,l:loop,d:opt.diff,c:credits});rec.sort((a,b)=>b.s-a.s);rec=rec.slice(0,5);save();}
function toTitle(){record();setFade(()=>{state='title';bg=makeBG(0);clearWorld();titleMenu();Snd.music('title');});}
function gameOver(){state='over';overT=0;menu=null;if(credits===0)record();Snd.music('over');}
function continueGame(){Snd.sfx.sel();credits++;recorded=false;lives=opt.diff===0?5:3;bombs=3;state='play';menu=null;Object.assign(pl,{x:VW/2,y:VH-90,px:VW/2,inv:3,dead:0});Snd.music(boss?'boss':STG[stage].mus);}
function beginResult(){state='result';resT=0;const b=[['撃破ボーナス',50000*(stage+1)*(loop+1)],['かすり  '+stGraze,stGraze*50],['残りボム  '+bombs,bombs*20000],['ノーミス',stMiss?0:100000]];
  const tot=b.reduce((s,r)=>s+r[1],0);res={rows:b,tot};score+=tot;Snd.music('clear');}
function nextStage(){if(resT<2)return;Snd.sfx.sel();setFade(()=>{if(stage<2){stage++;startStage();}else{state='ending';endT=0;menu=null;clearWorld();Snd.music('title');}});}
function second(){Snd.sfx.sel();setFade(()=>{loop++;stage=0;startStage();say(`${loop+1}周目`,2.4,'敵の攻撃が激しくなる');});}
function mkMenu(items,y,back){menu={items,i:0,y,back,rects:[]};}
function titleMenu(){mkMenu([{l:()=>'出撃',a:newGame},
  {l:()=>`難易度　${DIFF[opt.diff]}`,a:()=>chDiff(1),lr:chDiff},
  {l:()=>`音楽　${opt.mus?'入':'切'}`,a:togMus,lr:togMus},
  {l:()=>`効果音　${opt.sfx?'入':'切'}`,a:togSfx,lr:togSfx},
  {l:()=>'記録',a:()=>{showRec=true;Snd.sfx.sel();}}],VH*.56);}
function chDiff(d){opt.diff=(opt.diff+(d||1)+3)%3;save();Snd.sfx.tick();}
function togMus(){opt.mus=!opt.mus;Snd.setMus(opt.mus);save();Snd.sfx.tick();}
function togSfx(){opt.sfx=!opt.sfx;Snd.setSfx(opt.sfx);save();Snd.sfx.tick();}
function pauseMenu(){mkMenu([{l:()=>'再開',a:()=>{menu=null;}},{l:()=>'はじめから',a:()=>{record();newGame();}},{l:()=>`音楽　${opt.mus?'入':'切'}`,a:togMus,lr:togMus},{l:()=>'タイトルへ',a:toTitle}],VH*.5,()=>{menu=null;});}
function overMenu(){mkMenu([{l:()=>'コンティニュー',a:continueGame},{l:()=>'タイトルへ',a:toTitle}],VH*.6);}
function endMenu(){mkMenu([{l:()=>`${loop+2}周目へ`,a:second},{l:()=>'タイトルへ',a:toTitle}],VH*.72);}

/* ============ input ============ */
const keys={};
function menuKey(k){const m=menu;
  if(k==='ArrowUp'||k==='KeyW'){m.i=(m.i+m.items.length-1)%m.items.length;Snd.sfx.tick();}
  else if(k==='ArrowDown'||k==='KeyS'){m.i=(m.i+1)%m.items.length;Snd.sfx.tick();}
  else if(k==='ArrowLeft'||k==='ArrowRight'||k==='KeyA'||k==='KeyD'){const it=m.items[m.i];if(it.lr)it.lr(k==='ArrowLeft'||k==='KeyA'?-1:1);}
  else if(k==='Enter'||k==='KeyZ'||k==='Space')m.items[m.i].a();
  else if((k==='Escape'||k==='KeyP'||k==='KeyX')&&m.back)m.back();}
addEventListener('keydown',e=>{const k=e.code;if(/^Arrow|Space/.test(k))e.preventDefault();keys[k]=true;Snd.init();if(e.repeat&&!/^Arrow/.test(k))return;
  if(fadeDir)return;
  if(showRec){if(!e.repeat){showRec=false;Snd.sfx.tick();}return;}
  if(k==='KeyM'){const v=!(opt.mus||opt.sfx);opt.mus=opt.sfx=v;Snd.setMus(v);Snd.setSfx(v);save();return;}
  if(menu){if(!e.repeat||/^Arrow(Up|Down)/.test(k))menuKey(k);return;}
  if(e.repeat)return;
  const go=k==='KeyZ'||k==='Enter'||k==='Space';
  if(state==='play'){if(k==='KeyX')bomb();if(k==='KeyP'||k==='Escape'){pauseMenu();Snd.sfx.tick();}}
  else if(state==='result'&&go)nextStage();});
addEventListener('keyup',e=>{keys[e.code]=false;});
addEventListener('blur',()=>{for(const k in keys)keys[k]=false;if(state==='play'&&!menu)pauseMenu();});
let ptr=null;const BB={x:VW-52,y:VH-64,r:32},PB={x:VW-26,y:64,r:15};
cv.addEventListener('pointerdown',e=>{Snd.init();const r=cv.getBoundingClientRect(),x=(e.clientX-r.left)/S,y=(e.clientY-r.top)/S;if(e.pointerType!=='mouse')touchUI=true;
  if(fadeDir)return;
  if(showRec){showRec=false;return;}
  if(menu){const i=menu.rects.findIndex(q=>y>q[0]&&y<q[1]);if(i>=0){const same=menu.i===i;menu.i=i;const it=menu.items[i];if(it.lr&&same)it.lr(1);else if(!it.lr)it.a();else Snd.sfx.tick();}return;}
  if(state==='play'){if(touchUI&&Math.hypot(x-PB.x,y-PB.y)<PB.r+8){pauseMenu();return;}if(touchUI&&Math.hypot(x-BB.x,y-BB.y)<BB.r+10){bomb();return;}}
  if(state==='result')nextStage();
  ptr={id:e.pointerId,x:e.clientX,y:e.clientY};try{cv.setPointerCapture(e.pointerId);}catch(_){}});
cv.addEventListener('pointermove',e=>{if(!ptr||e.pointerId!==ptr.id)return;const dx=(e.clientX-ptr.x)/S,dy=(e.clientY-ptr.y)/S;ptr.x=e.clientX;ptr.y=e.clientY;
  if((state==='play'||state==='result')&&!menu&&pl.dead<=0){pl.x=clamp(pl.x+dx*1.25,10,VW-10);pl.y=clamp(pl.y+dy*1.25,24,VH-18);}});
const pup=e=>{if(ptr&&e.pointerId===ptr.id)ptr=null;};cv.addEventListener('pointerup',pup);cv.addEventListener('pointercancel',pup);

/* ============ effects ============ */
function explosion(x,y,s){
  fx.push({k:'flash',x,y,r:20*s,life:0,max:.2});fx.push({k:'ring',x,y,r:6*s,R:46*s,life:0,max:.5});
  for(let i=0;i<6*s;i++){const a=rnd(0,TAU),v=rnd(20,90)*s;fx.push({k:'puff',x:x+rnd(-6,6)*s,y:y+rnd(-6,6)*s,vx:Math.cos(a)*v,vy:Math.sin(a)*v+30,r:rnd(6,11)*Math.sqrt(s)*1.3,life:0,max:rnd(.55,.95)+s*.08});}
  for(let i=0;i<8*s;i++){const a=rnd(0,TAU),v=rnd(120,320)*Math.sqrt(s);fx.push({k:'spark',x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:0,max:rnd(.25,.5)});}
  for(let i=0;i<3*s;i++){const a=rnd(0,TAU),v=rnd(60,180);fx.push({k:'deb',x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,rot:rnd(0,TAU),vr:rnd(-10,10),r:rnd(2,4),life:0,max:rnd(.6,1.1)});}
  shake=Math.max(shake,s*3.5);}
function spark(x,y,n,col){for(let i=0;i<n;i++){const a=rnd(0,TAU),v=rnd(60,180);fx.push({k:'spark',x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:0,max:rnd(.12,.25),c:col});}}
function popText(x,y,t){fx.push({k:'text',x,y,t,life:0,max:1.1});}

/* ============ player ============ */
function opts(){return [-1,1].map(s=>({x:pl.x+s*lerp(30,15,optK),y:pl.y+lerp(8,-16,optK),s}));}
function fire(){const f=focus,add=(x,y,a,k,dmg)=>pb.push({x,y,vx:Math.sin(a)*980,vy:-Math.cos(a)*980,k,dmg});
  add(pl.x-5,pl.y-18,0,'shot',1);add(pl.x+5,pl.y-18,0,'shot',1);
  if(power>=2){const s=f?.03:.1;add(pl.x-10,pl.y-10,-s,'shot',.9);add(pl.x+10,pl.y-10,s,'shot',.9);}
  if(power>=4){const s=f?.06:.24;add(pl.x-14,pl.y-6,-s,'shot',.8);add(pl.x+14,pl.y-6,s,'shot',.8);}
  if(power>=3)for(const o of opts())add(o.x,o.y-8,f?0:o.s*.05,'oshot',.8);
  if(++shotN%3===0)Snd.sfx.shot();}
function playerUpdate(dt,noFire){
  if(pl.dead>0){trail.length=0;pl.dead-=dt;if(pl.dead<=0){if(lives<=0){gameOver();return;}Object.assign(pl,{x:VW/2,y:VH-80,px:VW/2,inv:3});}return;}
  focus=!!(keys.ShiftLeft||keys.ShiftRight);
  let mx=(keys.ArrowRight||keys.KeyD?1:0)-(keys.ArrowLeft||keys.KeyA?1:0),my=(keys.ArrowDown||keys.KeyS?1:0)-(keys.ArrowUp||keys.KeyW?1:0);
  if(mx&&my){mx*=.7071;my*=.7071;}
  const sp=focus?130:280;pl.x=clamp(pl.x+mx*sp*dt,10,VW-10);pl.y=clamp(pl.y+my*sp*dt,24,VH-18);
  pl.inv=Math.max(0,pl.inv-dt);
  const vx=(pl.x-pl.px)/Math.max(dt,1e-3);pl.px=pl.x;pl.bank=lerp(pl.bank,clamp(vx/260,-1,1),Math.min(1,dt*10));
  optK=lerp(optK,focus?1:0,Math.min(1,dt*10));
  for(const q of trail)q.y+=330*dt;trail.unshift({x:pl.x,y:pl.y,b:pl.bank});if(trail.length>24)trail.pop();
  if(!noFire){pl.cd-=dt;if(pl.cd<=0){pl.cd=.07;fire();}}}
function playerHit(){explosion(pl.x,pl.y,2.4);Snd.sfx.die();lives--;stMiss++;pl.dead=1.3;hitStop=.1;
  if(power>1)it.push({k:'P',x:pl.x,y:pl.y,vy:-200});
  power=Math.max(1,power-1);grazeN=Math.floor(grazeN/2);bombs=Math.max(bombs,3);clearBullets(false);lasers=[];shake=14;}
function clearBullets(gems){for(const b of eb){if(gems)it.push({k:'g',x:b.x,y:b.y,vy:0,auto:1,small:1});if(fx.length<700)fx.push({k:'fade',x:b.x,y:b.y,life:0,max:.25,c:b.col});}eb=[];}
function bomb(){if(state!=='play'||pl.dead>0||bombs<=0||bombT>0)return;bombs--;bombT=1.8;bombX=pl.x;bombY=pl.y;pl.inv=Math.max(pl.inv,2.4);clearBullets(true);lasers=[];shake=16;flash=.5;Snd.sfx.bomb();}

/* ============ enemies ============ */
function spawn(type,x,y,mv,o){const hp=ET[type].hp*(1+loop*.5)*[.85,1,1.15][opt.diff];
  en.push(Object.assign({type,x,y,x0:x,y0:y,mv,age:0,hp,mhp:hp,flash:0,rot:0,hd:0,cd:1,c:[0,0,0,0],fireT:1,shot:0,hold:0,amp:0,ph:0,sp:150,dir:1,vx:0,vy:0,ty:150,life:0},o));}
const MV={
  col(e,dt){e.y+=e.sp*dt;e.x=e.x0+Math.sin(e.age*2.2+e.ph)*e.amp;},
  sweep(e,dt){e.x+=e.dir*175*dt;const p=e.dir>0?e.x:VW-e.x;e.y=e.y0+Math.pow(Math.max(0,p-70),2)*.0011;},
  dive(e,dt){e.x+=e.vx*dt;e.y+=e.vy*dt;},
  hold(e,dt){const a=e.age;if(a<1.6)e.y=lerp(e.y0,e.ty,easeOut(a/1.6));else if(a<1.6+e.hold)e.x=e.x0+Math.sin((a-1.6)*.8)*e.amp;else e.y+=Math.min(260,(a-1.6-e.hold)*160+40)*dt;},
  swoop(e){if(e.age<0)return;e.x=e.x0+e.dir*e.age*170;e.y=-40+440*Math.sin(clamp(e.age/3,0,1)*Math.PI);},
  slow(e,dt){e.y+=e.vy*dt;},
  midmv(e,dt){if(e.age<2)e.y=lerp(e.y0,e.ty,easeOut(e.age/2));else if(e.age<e.life){e.x=VW/2+Math.sin((e.age-2)*.6)*110;e.y=e.ty+Math.sin((e.age-2)*1.1)*14;}else e.y-=90*dt;},
  ground(e,dt){e.y+=bg.speed*dt;},
  boat(e,dt){e.y+=(bg.speed+38)*dt;},
  dart(e,dt){const a=e.age;if(a<1){e.y=lerp(e.y0,e.ty,easeOut(a));e.hd=aim(e.x,e.y)-Math.PI/2;}else if(a<1.5)e.hd=aim(e.x,e.y)-Math.PI/2;
    else{if(!e.vx&&!e.vy){const an=e.hd+Math.PI/2;e.vx=Math.cos(an)*420*SP;e.vy=Math.sin(an)*420*SP;}e.x+=e.vx*dt;e.y+=e.vy*dt;}}};
const FIRE={
  drone(e){if(!e.shot&&e.age>e.fireT){e.shot=1;if(Math.random()<.5+loop*.25+T*.005)fan(e.x,e.y,aim(e.x,e.y),loop+1,.22,160+T*.6,'amber','o');}},
  fighter(e){if(!e.shot&&e.age>1.2){e.shot=1;fan(e.x,e.y,aim(e.x,e.y),N(3),.3,200,'amber','r');}},
  dart(e){if(!e.shot&&e.age>1.45&&loop+opt.diff>=2){e.shot=1;fan(e.x,e.y,aim(e.x,e.y),N(3),.5,150,'violet','o');}},
  gun(e,dt){if(e.age>1.6&&e.age<1.6+e.hold){e.cd-=dt;if(e.cd<=0){e.cd=1.05;fan(e.x,e.y+22,aim(e.x,e.y+22),N(5)+(T>35?2:0),.95,175,'rose','r');}}},
  spin(e,dt){if(e.age>1.6&&e.age<1.6+e.hold){e.cd-=dt;if(e.cd<=0){e.cd=.44;ring(e.x,e.y,N(12),e.rot,118,'violet','o');}}},
  bomber(e,dt){e.cd-=dt;if(e.cd<=0){e.cd=1.4;for(const y of [-12,8])fan(e.x,e.y+y,aim(e.x,e.y+y),N(3),.25,185,'violet','r');}e.c[0]-=dt;if(e.c[0]<=0){e.c[0]=3;ring(e.x,e.y,N(14),rnd(0,TAU),105,'sky','o');}},
  mid(e,dt){if(e.age<2||e.age>e.life)return;for(let i=0;i<4;i++)e.c[i]-=dt;
    if(e.hp>e.mhp*.5){if(ev(e,0,1.6))for(let k=0;k<3;k++)fan(e.x,e.y+46,aim(e.x,e.y+46),N(7),.55,150+k*35,'sky','o');if(ev(e,1,2.6))ring(e.x,e.y,N(18),rnd(0,TAU),95,'amber','O');}
    else{if(ev(e,0,.09/Math.sqrt(DN))){e.ph+=.37;for(let k=0;k<4;k++)shoot(e.x,e.y,e.ph+k*TAU/4,135,'rose','o');}if(ev(e,1,1.2))fan(e.x,e.y+46,aim(e.x,e.y+46),N(3),.2,240,'amber','r');}},
  tur(e,dt){e.hd=aim(e.x,e.y);e.cd-=dt;if(e.cd<=0&&e.y>20){e.cd=2.2/Math.sqrt(DN);fan(e.x,e.y,e.hd,loop+1,.2,165,'amber','o');}},
  boat(e,dt){e.cd-=dt;if(e.cd<=0&&e.y>0){e.cd=2.4;fan(e.x,e.y+20,aim(e.x,e.y+20),N(5),.8,140,'rose','o');}}};
function wave(w,a){const x=a?parseFloat(a)*VW:VW/2,L=a==='L';
  if(w==='column'){const c=N(5);for(let i=0;i<c;i++)spawn('drone',x,-20-i*38,'col',{sp:150,amp:rnd(20,50),ph:i*.5,fireT:rnd(.8,1.8)});}
  else if(w==='sweep'){const c=N(6),y0=rnd(60,150);for(let i=0;i<c;i++)spawn('drone',L?-20-i*34:VW+20+i*34,y0,'sweep',{dir:L?1:-1,fireT:rnd(1.6,2.8)});}
  else if(w==='pincer'){const c=N(4);for(const s of [-1,1])for(let i=0;i<c;i++)spawn('drone',s<0?-20-i*26:VW+20+i*26,-20-i*30,'dive',{vx:s<0?115:-115,vy:150,fireT:rnd(1,2)});}
  else if(w==='gun'){for(const xx of (a==='2'?[.28,.72]:[.5]))spawn('gun',xx*VW,-40,'hold',{ty:rnd(110,170),hold:4.5,amp:28,cd:.7});}
  else if(w==='spin')spawn('spin',x,-30,'hold',{ty:rnd(140,200),hold:4.2,cd:.5});
  else if(w==='fighters'){for(let i=0;i<4;i++)spawn('fighter',L?-20:VW+20,-40,'swoop',{dir:L?1:-1,age:-i*.28,x0:L?-20+i*8:VW+20-i*8});}
  else if(w==='bomber')spawn('bomber',x,-60,'slow',{vy:38,cd:1.5,c:[2,0,0,0]});
  else if(w==='mid'){spawn('mid',VW/2,-90,'midmv',{ty:150,life:26,c:[1,2,0,0]});say('中型機 接近',1.8);}
  else if(w==='turrets'&&bg.coast){const n=+a;for(let i=0;i<n;i++){const sy=-30-i*70,cx=bg.coast(sy);if(cx<70)continue;spawn('tur',rnd(28,cx-30),sy,'ground',{cd:rnd(1,2.4)});}}
  else if(w==='boats'&&bg.coast){const n=+a;for(let i=0;i<n;i++){const sy=-60-i*80,cx=bg.coast(sy);spawn('boat',rnd(Math.min(VW-40,cx+50),VW-30),sy,'boat',{cd:rnd(1,2)});}}
  else if(w==='wall'){const c=N(7);for(let i=0;i<c;i++)spawn('drone',40+i*(VW-80)/Math.max(1,c-1),-20,'col',{sp:110,amp:0,fireT:rnd(.6,2.4)});}
  else if(w==='darts'){const n=N(+a);for(let i=0;i<n;i++)spawn('dart',rnd(40,VW-40),-20-i*25,'dart',{ty:rnd(70,170)});}}
function killEnemy(e){const t=e.type,big=ET[t].big;explosion(e.x,e.y,t==='mid'?3.4:big?2.8:(t==='drone'||t==='dart')?1:2.2);Snd.sfx.pop();const sc=ET[t].sc*(loop+1);score+=sc;
  if(ET[t].gr&&bg.decal)bg.decal(e.x,e.y);
  if(big){hitStop=.06;for(let i=0;i<12;i++)it.push({k:'g',x:e.x+rnd(-30,30),y:e.y+rnd(-20,20),vy:rnd(-220,-100)});it.push({k:'P',x:e.x,y:e.y,vy:-160});if(t==='mid')it.push({k:'B',x:e.x+20,y:e.y,vy:-180});popText(e.x,e.y,String(sc));}
  else if(t==='drone'||t==='dart'||t==='fighter'){if(Math.random()<.08)it.push({k:'P',x:e.x,y:e.y,vy:-140});else it.push({k:'g',x:e.x,y:e.y,vy:-120});}
  else{it.push({k:'P',x:e.x,y:e.y,vy:-160});for(let i=0;i<5;i++)it.push({k:'g',x:e.x+rnd(-20,20),y:e.y+rnd(-14,14),vy:rnd(-200,-100)});popText(e.x,e.y,String(sc));}}
function hitEnemy(e,d){if(e.hp<=0)return;e.hp-=d;e.flash=.06;if(e.hp<=0)killEnemy(e);}

/* ============ bosses ============ */
function drawParts(b){for(const p of b.parts){const rot=p.spr==='pod'?time:p.a-Math.PI/2;
  if(p.hp>0){blit(SPR[p.spr],p.x,p.y,rot);if(p.flash>0)blit(SPR[p.spr+'W'],p.x,p.y,rot,1,.45);}else if(SPR[p.spr+'D'])blit(SPR[p.spr+'D'],p.x,p.y,rot,1,.85);}}
function bossFires(b,pts){if(b.hp<b.max*.4&&!b.dying)for(const [ox,oy] of pts){const f=.8+.2*Math.sin(time*30+ox);blit(SPR.fire,b.x+ox,b.y+oy,0,.65*f,.9);}}
const BOSS=[
 {title:'大型飛行艇',name:'鉄鯨',hp:1700,w:110,h:80,
  parts:()=>[{dx:-100,dy:12,r:16,hp:180,spr:'turret'},{dx:100,dy:12,r:16,hp:180,spr:'turret'}],
  enter(b,k){b.x=VW/2;b.y=lerp(-150,150,easeOut(k));},
  move(b,t){b.x=VW/2+Math.sin(t*.45)*80;b.y=150+Math.sin(t*.9)*12;},
  hit(b,x,y){const dx=x-b.x,dy=y-b.y;return dx*dx/2116+dy*dy/7744<1||(Math.abs(dx)<122&&dy>-26&&dy<28);},
  fire(b){const nx=b.x,ny=b.y+84,tur=b.parts.filter(p=>p.hp>0);
    if(b.ph===0){if(ev(b,0,.11/DN)){b.ang+=.31;for(let k=0;k<3;k++)shoot(nx,ny,b.ang+k*TAU/3,140,'rose','o');}if(ev(b,1,1.5))for(const t of tur)fan(t.x,t.y+10,t.a,N(3),.3,220,'amber','r');}
    else if(b.ph===1){if(ev(b,0,1.15)){const o=rnd(0,TAU);ring(nx,ny-40,N(22),o,115,'sky','o');ring(nx,ny-40,N(22),o+.07,82,'sky','o');}if(ev(b,1,.9))for(const t of tur)fan(t.x,t.y+10,t.a,N(5),.7,190,'violet','r');}
    else{if(ev(b,0,.085/Math.sqrt(DN))){b.ang+=.23;shoot(nx,ny-30,b.ang,150,'rose','o');shoot(nx,ny-30,b.ang+Math.PI,150,'rose','o');shoot(nx,ny-30,-b.ang*1.27+1,128,'violet','o');}
      if(ev(b,1,1.6))for(const t of tur)fan(t.x,t.y+10,t.a,3,.12,300,'amber','r');if(ev(b,2,3.2))ring(nx,ny-30,N(12),aim(nx,ny-30),90,'amber','O');}},
  draw(b){blit(SPR.boss1,b.x,b.y);ctx.fillStyle='rgba(225,220,210,.3)';for(const ox of [-100,-62,62,100]){ctx.beginPath();ctx.ellipse(b.x+ox,b.y+23,11,2.4,0,0,TAU);ctx.fill();}
    drawParts(b);blit(SPR.turret,b.x,b.y+80,b.age>3?aim(b.x,b.y+80)-Math.PI/2:0,.85);bossFires(b,[[-22,-30],[18,22],[-90,6]]);if(b.flash>0)blit(SPR.boss1W,b.x,b.y,0,1,.22);}},
 {title:'戦艦',name:'黒潮',hp:2300,w:70,h:180,sea:1,
  parts:()=>[-140,-96,106,150].map(dy=>({dx:0,dy,r:18,hp:240,spr:'mturret'})),
  enter(b,k){b.x=VW/2;b.y=lerp(-260,230,easeOut(k));},
  move(b,t){b.x=VW/2+Math.sin(t*.3)*36;b.y=230+Math.sin(t*.5)*14;},
  hit(b,x,y){const dx=(x-b.x)/74,dy=(y-b.y)/196;return dx*dx+dy*dy<1;},
  fire(b){const tur=b.parts.filter(p=>p.hp>0);
    if(b.ph===0){tur.forEach((t,i)=>{if(ev(b,i,1.7+i*.07))fan(t.x,t.y,t.a,N(3),.22,200,'amber','r');});
      if(ev(b,4,.3/Math.sqrt(DN))){b.side=-(b.side||1);for(const y of [-60,0,90]){const sx=b.x+b.side*62,sy=b.y+y;shoot(sx,sy,aim(sx,sy)+rnd(-.12,.12),170,'sky','o');}}}
    else if(b.ph===1){if(ev(b,0,1.4)){b.ang+=.2;ring(b.x,b.y-10,N(16),b.ang,110,'rose','O');}tur.forEach((t,i)=>{if(ev(b,1+i,1.4+i*.1))fan(t.x,t.y,t.a,N(5),.6,180,'amber','r');});}
    else{if(ev(b,0,.07/Math.sqrt(DN))){b.ang+=.17;for(let k=0;k<3;k++)shoot(b.x,b.y-190,b.ang+k*TAU/3,165,'violet','o');}if(ev(b,1,1.25))fan(b.x,b.y+195,aim(b.x,b.y+195),N(9),1.2,160,'amber','r');
      tur.forEach((t,i)=>{if(ev(b,2+i,2+i*.2))shoot(t.x,t.y,t.a,260,'rose','r');});}},
  draw(b){const sy=b.y+190;ctx.save();const wg=ctx.createLinearGradient(0,sy,0,VH+40);wg.addColorStop(0,'rgba(250,255,252,.6)');wg.addColorStop(1,'rgba(250,255,252,0)');
    ctx.globalAlpha=.4;ctx.fillStyle=wg;ctx.beginPath();ctx.moveTo(b.x-40,sy-20);ctx.quadraticCurveTo(b.x-80,sy+120,b.x-180,VH+40);ctx.lineTo(b.x+180,VH+40);ctx.quadraticCurveTo(b.x+80,sy+120,b.x+40,sy-20);ctx.closePath();ctx.fill();ctx.globalAlpha=1;
    ctx.strokeStyle=wg;ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(b.x-50,b.y-170);ctx.quadraticCurveTo(b.x-130,b.y+90,b.x-230,VH+40);ctx.moveTo(b.x+50,b.y-170);ctx.quadraticCurveTo(b.x+130,b.y+90,b.x+230,VH+40);ctx.stroke();
    ctx.fillStyle='rgba(255,255,255,.55)';for(let i=0;i<14;i++){const yy=sy+((time*70+i*47)%(VH-sy+60)),xx=b.x+Math.sin(i*2.3)*(yy-sy)*.35;ctx.fillRect(xx-4,yy,8,1.6);}
    ctx.beginPath();ctx.ellipse(b.x,b.y-198,16,6,0,0,TAU);ctx.fill();ctx.restore();
    blit(SPR.shipSh,b.x+8,b.y+10,0,1,.3);blit(SPR.ship,b.x,b.y);drawParts(b);bossFires(b,[[-30,-40],[24,20],[-20,120]]);if(b.flash>0)blit(SPR.shipW,b.x,b.y,0,1,.2);}},
 {title:'空中要塞',name:'天守',hp:2700,w:100,h:100,
  parts:()=>Array.from({length:6},(_,i)=>({i,dx:0,dy:0,r:16,hp:150,spr:'pod'})),
  enter(b,k){b.x=VW/2;b.y=lerp(-200,190,easeOut(k));for(const p of b.parts){const a=p.i/6*TAU;p.dx=Math.cos(a)*128;p.dy=Math.sin(a)*102;}},
  move(b,t){b.x=VW/2+Math.sin(t*.35)*60;b.y=190+Math.sin(t*.7)*16;for(const p of b.parts){const a=t*.5+p.i/6*TAU;p.dx=Math.cos(a)*128;p.dy=Math.sin(a)*102;}},
  hit(b,x,y){return Math.hypot(x-b.x,y-b.y)<72;},
  fire(b){const pods=b.parts.filter(p=>p.hp>0);
    if(b.ph===0){pods.forEach((p,i)=>{if(ev(b,i,1.5+i*.1))ring(p.x,p.y,N(8),b.age*.7+i,100,'sky','o');});if(ev(b,6,1.7))fan(b.x,b.y,aim(b.x,b.y),N(3),.35,150,'amber','O');}
    else if(b.ph===1){if(ev(b,0,6.6)){b.ld=-(b.ld||1);for(let k=0;k<3;k++)lasers.push({src:b,a:Math.PI/2+(k-1)*.95,va:b.ld*.28*SP,t:0,warn:1.1,dur:4.2,w:11,gz:0});Snd.sfx.charge();}
      if(ev(b,1,.22/DN))shoot(b.x+rnd(-60,60),b.y+rnd(-20,20),Math.PI/2+rnd(-.5,.5),rnd(90,140),'violet','o');
      pods.forEach((p,i)=>{if(ev(b,2+i,2.2+i*.15))fan(p.x,p.y,p.a,N(3),.25,170,'sky','r');});}
    else{if(ev(b,0,.09/Math.sqrt(DN))){b.ang+=.2;for(let k=0;k<3;k++){shoot(b.x,b.y,b.ang+k*TAU/3,140,'rose','o');shoot(b.x,b.y,-b.ang*1.1+k*TAU/3,115,'violet','o');}}
      if(ev(b,1,2.2))ring(b.x,b.y,N(14),aim(b.x,b.y),95,'amber','O');}},
  draw(b){blit(SPR.fortSh,b.x+bg.shOff[0]*1.4,b.y+bg.shOff[1]*1.4,0,.95,.3);
    ctx.strokeStyle='rgba(210,190,150,.35)';ctx.lineWidth=1.2;ctx.beginPath();for(const p of b.parts)if(p.hp>0){ctx.moveTo(b.x,b.y);ctx.lineTo(p.x,p.y);}ctx.stroke();
    blit(SPR.fort,b.x,b.y);const q=.75+.25*Math.sin(time*3);ctx.fillStyle=rg(ctx,b.x,b.y,0,30,[`rgba(255,226,170,${.9*q})`,'rgba(255,170,90,0)']);ctx.beginPath();ctx.arc(b.x,b.y,30,0,TAU);ctx.fill();
    drawParts(b);bossFires(b,[[-50,-40],[44,30],[-20,60]]);if(b.flash>0)blit(SPR.fortW,b.x,b.y,0,1,.2);}}];
function spawnBoss(){const D=BOSS[stage],hp=D.hp*(1+loop*.6)*[.8,1,1.2][opt.diff];
  boss={k:stage,x:VW/2,y:-300,hp,max:hp,age:0,ang:0,ph:0,flash:0,dying:0,c:new Array(12).fill(1),parts:D.parts()};
  for(const p of boss.parts){p.x=boss.x+p.dx;p.y=boss.y+p.dy;p.a=Math.PI/2;p.hp*=(1+loop*.5);}Snd.music('boss');}
function bossUpdate(dt){const b=boss,D=BOSS[b.k];b.age+=dt;b.flash=Math.max(0,b.flash-dt);for(const p of b.parts)p.flash=Math.max(0,(p.flash||0)-dt);
  if(b.dying>0){b.dying-=dt;b.y+=14*dt;for(const p of b.parts){p.x=b.x+p.dx;p.y=b.y+p.dy;}
    if(Math.random()<dt*14){explosion(b.x+rnd(-D.w,D.w),b.y+rnd(-D.h,D.h),rnd(.8,1.7));Snd.sfx.pop();}
    if(b.dying<=0){explosion(b.x,b.y,5.5);explosion(b.x-50,b.y+20,3);explosion(b.x+50,b.y-20,3);Snd.sfx.big();flash=.9;shake=20;
      for(let i=0;i<40;i++)it.push({k:'g',x:b.x+rnd(-D.w,D.w),y:b.y+rnd(-D.h*.7,D.h*.7),vy:rnd(-260,-80),auto:1});boss=null;toRes=2.6;}return;}
  if(b.age<3){D.enter(b,b.age/3);for(const p of b.parts){p.x=b.x+p.dx;p.y=b.y+p.dy;}return;}
  D.move(b,b.age-3);for(const p of b.parts){p.x=b.x+p.dx;p.y=b.y+p.dy;p.a=aim(p.x,p.y);}
  if(b.hp<b.max*.5&&Math.random()<dt*6)fx.push({k:'smoke',x:b.x+rnd(-D.w*.5,D.w*.5),y:b.y+rnd(-D.h*.6,D.h*.4),vx:rnd(-10,10),vy:60,r:rnd(7,13),life:0,max:1.3});
  if(b.hp<=0){b.dying=2.8;slowT=1.4;hitStop=.14;clearBullets(true);lasers=[];Snd.sfx.big();say(`${D.name} 撃破`,2.6);return;}
  const r=b.hp/b.max,ph=r>.66?0:r>.33?1:2;
  if(ph!==b.ph){b.ph=ph;clearBullets(true);lasers=[];explosion(b.x+rnd(-40,40),b.y+rnd(-30,30),2.6);Snd.sfx.part();b.c.fill(1.3);flash=.3;hitStop=.08;}
  if(state!=='play')return;for(let i=0;i<b.c.length;i++)b.c[i]-=dt;D.fire(b);}
function director(dt){if(boss||warnT>0||toRes>0)return;if(en.some(e=>e.type==='mid'))return;T+=dt;const tl=TLS[stage];
  while(tli<tl.length&&tl[tli].t<=T){const e=tl[tli++];if(e.w==='boss'){warnT=3.4;Snd.sfx.warn();Snd.music(null);}else wave(e.w,e.a);}}

/* ============ world update ============ */
function update(dt){
  time+=dt;
  if(fadeDir===1){fade=Math.min(1,fade+dt*2.4);if(fade>=1){fadeDir=-1;const f=fadeCb;fadeCb=null;if(f)f();}}else if(fadeDir===-1){fade=Math.max(0,fade-dt*1.8);if(fade<=0)fadeDir=0;}
  if(state==='play'&&menu)return;
  if(hitStop>0){hitStop-=dt;return;}
  if(slowT>0){slowT-=dt;dt*=.35;}
  DN=[.65,1,1.35][opt.diff]*(1+loop*.35);SP=[.85,1,1.12][opt.diff]*(1+loop*.08);
  bg.update(dt);
  if(state==='play'||state==='result'){if(state==='play'){if(card.t>0)card.t-=dt;director(dt);if(warnT>0){warnT-=dt;if(warnT<=0)spawnBoss();}}playerUpdate(dt,state!=='play');}
  if(state==='result')resT+=dt;
  if(state==='ending'){endT+=dt;if(endT>5&&!menu)endMenu();}
  if(state==='over'){overT+=dt;if(overT>1.2&&!menu)overMenu();}
  if(toRes>0){toRes-=dt;if(toRes<=0)beginResult();}
  if(boss)bossUpdate(dt);
  world(dt);
  if(msg.t>0)msg.t-=dt;shake*=Math.pow(.004,dt);flash=Math.max(0,flash-dt*1.4);
  while(extIdx<EXT.length&&score>=EXT[extIdx]){extIdx++;lives++;Snd.sfx.ext();popText(pl.x,pl.y-40,'1UP');}}
function world(dt){
  const play=state==='play',alive=(play||state==='result')&&pl.dead<=0,vuln=play&&pl.dead<=0&&pl.inv<=0&&bombT<=0;
  for(const b of pb){b.x+=b.vx*dt;b.y+=b.vy*dt;
    for(const e of en){const t=ET[e.type];if(e.hp>0&&e.y>-10&&Math.abs(b.x-e.x)<t.rx&&Math.abs(b.y-e.y)<t.ry){hitEnemy(e,b.dmg);b.dead=1;spark(b.x,b.y,1);break;}}
    if(!b.dead&&boss&&boss.age>3&&!boss.dying){for(const p of boss.parts)if(p.hp>0&&Math.hypot(b.x-p.x,b.y-p.y)<p.r+4){p.hp-=b.dmg;p.flash=.05;b.dead=1;score+=10;
        if(p.hp<=0){explosion(p.x,p.y,2.2);Snd.sfx.part();score+=10000*(loop+1);popText(p.x,p.y,String(10000*(loop+1)));hitStop=.05;for(let i=0;i<5;i++)it.push({k:'g',x:p.x,y:p.y,vy:rnd(-200,-80)});}break;}
      if(!b.dead&&BOSS[boss.k].hit(boss,b.x,b.y)){boss.hp-=b.dmg;boss.flash=.05;b.dead=1;score+=10;if(Math.random()<.4)spark(b.x,b.y,1);}}}
  pb=pb.filter(b=>!b.dead&&b.y>-30&&b.x>-30&&b.x<VW+30);
  for(const e of en){const ox=e.x,oy=e.y;e.age+=dt;e.flash=Math.max(0,e.flash-dt);if(e.type==='spin')e.rot+=dt*2;MV[e.mv](e,dt);
    if(e.type==='fighter'&&(e.x!==ox||e.y!==oy))e.hd=Math.atan2(e.y-oy,e.x-ox)-Math.PI/2;
    if(play&&e.y>0&&e.y<VH*.72&&e.age>0)FIRE[e.type](e,dt);
    if(e.hp<e.mhp*.5&&(ET[e.type].big||e.type==='gun'||e.type==='spin')&&Math.random()<dt*10)fx.push({k:'smoke',x:e.x+rnd(-8,8),y:e.y+rnd(-8,8),vx:rnd(-8,8),vy:-20,r:rnd(5,9),life:0,max:1});
    if(vuln&&e.hp>0&&!ET[e.type].gr&&Math.abs(e.x-pl.x)<ET[e.type].rx*.7&&Math.abs(e.y-pl.y)<ET[e.type].ry*.7)playerHit();}
  en=en.filter(e=>e.hp>0&&!(e.age>2&&(e.y>VH+70||e.y<-170||e.x<-240||e.x>VW+240)));
  if(vuln&&pl.dead<=0&&boss&&!boss.dying&&boss.age>3&&!BOSS[boss.k].sea&&BOSS[boss.k].hit(boss,pl.x,pl.y))playerHit();
  if(bombT>0){bombT-=dt;if(eb.length)clearBullets(true);lasers=[];for(const e of en)if(e.y>-10)hitEnemy(e,55*dt);if(boss&&boss.age>3&&!boss.dying){boss.hp-=70*dt;for(const p of boss.parts)if(p.hp>0)p.hp=Math.max(1,p.hp-40*dt);}}
  for(const b of eb){b.x+=b.vx*dt;b.y+=b.vy*dt;
    if(play&&pl.dead<=0){const dx=b.x-pl.x,dy=b.y-pl.y,d2=dx*dx+dy*dy,hr=(b.kind==='r'?3:b.kind==='O'?8.5:4.5)+2.5;
      if(d2<hr*hr){if(pl.inv<=0&&bombT<=0){playerHit();break;}}
      else if(!b.gz&&d2<(hr+16)*(hr+16)){b.gz=1;grazeN++;stGraze++;score+=20;spark(b.x,b.y,2,[255,255,240]);Snd.sfx.graze();}}}
  eb=eb.filter(b=>b.x>-30&&b.x<VW+30&&b.y>-60&&b.y<VH+30);
  for(const l of lasers){l.t+=dt;if(l.t>l.warn)l.a+=l.va*dt;const on=l.t>l.warn+.1&&l.t<l.warn+l.dur-.1;
    if(on&&play&&pl.dead<=0){const dx=pl.x-l.src.x,dy=pl.y-l.src.y,c=Math.cos(l.a),s=Math.sin(l.a),al=dx*c+dy*s,pp=Math.abs(-dx*s+dy*c);
      if(al>0&&pp<l.w*.5+2){if(pl.inv<=0&&bombT<=0)playerHit();}else if(al>0&&pp<l.w*.5+20){l.gz-=dt;if(l.gz<=0){l.gz=.08;grazeN++;stGraze++;score+=20;Snd.sfx.graze();}}}}
  lasers=lasers.filter(l=>l.t<l.warn+l.dur&&boss&&!boss.dying);
  for(const o of it){const dx=pl.x-o.x,dy=pl.y-o.y,d=Math.hypot(dx,dy)||1;
    if(alive&&(o.auto||state==='result'||pl.y<VH*.28||d<70)&&(o.vy>-40||o.auto)){const v=Math.max(520,d*4);o.x+=dx/d*v*dt;o.y+=dy/d*v*dt;}else{o.vy=Math.min(o.vy+300*dt,110);o.y+=o.vy*dt;}
    if(alive&&d<20){o.got=1;if(o.k==='P'){if(power<4){power++;Snd.sfx.power();popText(pl.x,pl.y-30,power===4?'MAX':'POWER UP');}else score+=2000;}
      else if(o.k==='B'){bombs=Math.min(6,bombs+1);Snd.sfx.power();popText(pl.x,pl.y-30,'BOMB');}else{score+=Math.round((o.small?10:100)*mult());Snd.sfx.item();}}}
  it=it.filter(o=>!o.got&&o.y<VH+20);
  for(const q of fx){q.life+=dt;if(q.vx!==undefined){const dmp=q.k==='spark'?Math.pow(.08,dt):Math.pow(.15,dt);q.vx*=dmp;q.vy*=dmp;q.x+=q.vx*dt;q.y+=(q.vy+(q.k==='puff'||q.k==='smoke'?40:0))*dt;}
    if(q.rot!==undefined)q.rot+=q.vr*dt;if(q.k==='text')q.y-=30*dt;}
  fx=fx.filter(q=>q.life<q.max);if(fx.length>900)fx.splice(0,fx.length-900);}

/* ============ drawing ============ */
function drawPlane(x,y,bank){ctx.save();ctx.translate(x,y);ctx.scale(1-Math.abs(bank)*.28,1);ctx.drawImage(SPR.player,-25,-25,50,50);
  ctx.fillStyle='rgba(230,230,225,.3)';ctx.beginPath();ctx.ellipse(0,-19.5,11,2.2,0,0,TAU);ctx.fill();
  const pa=time*42;ctx.strokeStyle='rgba(40,35,30,.55)';ctx.lineWidth=1.4;ctx.beginPath();ctx.moveTo(Math.cos(pa)*11,-19.5);ctx.lineTo(-Math.cos(pa)*11,-19.5);ctx.stroke();ctx.restore();}
const ROT=e=>e.type==='spin'?e.rot:(e.type==='fighter'||e.type==='dart')?e.hd:0;
function drawShadows(){const [sx,sy]=bg.shOff,a=bg.shA;
  for(const e of en)if(!ET[e.type].gr&&SPR[e.type+'Sh'])blit(SPR[e.type+'Sh'],e.x+sx,e.y+sy,ROT(e),ET[e.type].big?.72:.62,a);
  if(boss&&boss.k===0)blit(SPR.boss1Sh,boss.x+sx*1.4,boss.y+sy*1.4,0,.75,a);
  if((state==='play'||state==='result')&&pl.dead<=0)blit(SPR.playerSh,pl.x+sx,pl.y+sy,0,.6,a);
  if(state==='title'||state==='ending')blit(SPR.playerSh,tx()+sx,ty()+sy,0,.6,a);}
const tx=()=>VW/2+Math.sin(time*.8)*30,ty=()=>(state==='ending'?VH*.5:VH*.8)+Math.sin(time*1.3)*6;
function drawEnemy(e){const t=e.type,rot=ROT(e);
  if(t==='tur'){blit(SPR.gbase,e.x,e.y);blit(SPR.gtop,e.x,e.y,e.hd-Math.PI/2);if(e.flash>0)blit(SPR.gbaseW,e.x,e.y,0,1,.7);return;}
  if(t==='boat'){wake(e.x,e.y-28,Math.PI/2,90,26,.55);blit(SPR.pboat,e.x,e.y);if(e.flash>0)blit(SPR.pboatW,e.x,e.y,0,1,.7);return;}
  blit(SPR[t],e.x,e.y,rot);
  if(t==='drone'){ctx.strokeStyle='rgba(30,32,38,.5)';ctx.lineWidth=1.2;ctx.beginPath();const a=time*30;for(const [ox,oy] of [[-11,-11],[11,-11],[-11,11],[11,11]]){const c=Math.cos(a)*6,s=Math.sin(a)*6;ctx.moveTo(e.x+ox-c,e.y+oy-s);ctx.lineTo(e.x+ox+c,e.y+oy+s);}ctx.stroke();}
  else if(t==='gun'){const f=.7+.3*Math.sin(time*40);ctx.fillStyle='rgba(255,190,110,.75)';for(const ox of [-15,15]){ctx.beginPath();ctx.ellipse(e.x+ox,e.y-22-4*f,2.6,5*f,0,0,TAU);ctx.fill();}}
  else if(t==='fighter'){ctx.save();ctx.translate(e.x,e.y);ctx.rotate(rot);ctx.fillStyle='rgba(220,220,215,.3)';ctx.beginPath();ctx.ellipse(0,16,8,1.8,0,0,TAU);ctx.fill();ctx.restore();}
  else if(t==='bomber'){ctx.fillStyle='rgba(220,220,215,.3)';for(const ox of [-34,-18,18,34]){ctx.beginPath();ctx.ellipse(e.x+ox,e.y+16,7,1.7,0,0,TAU);ctx.fill();}}
  else if(t==='mid'){ctx.strokeStyle='rgba(30,34,30,.55)';ctx.lineWidth=2;for(const ox of [-56,56]){const a=time*18*(ox<0?1:-1);ctx.beginPath();for(let k=0;k<3;k++){const an=a+k*TAU/3;ctx.moveTo(e.x+ox,e.y);ctx.lineTo(e.x+ox+Math.cos(an)*19,e.y+Math.sin(an)*19);}ctx.stroke();}}
  if(e.flash>0)blit(SPR[t+'W'],e.x,e.y,rot,1,ET[t].big?.28:.75);}
function drawFx(){for(const q of fx){const t=q.life/q.max;
  if(q.k==='puff'){const r=q.r*(.7+t*1.2),fa=clamp(1-t/.38,0,1),sa=t<.12?0:.8*(1-t);if(sa>0)blit(SPR.smoke,q.x,q.y,0,r/13,sa);if(fa>0)blit(SPR.fire,q.x,q.y,0,r/12*(1-.3*t),fa);}
  else if(q.k==='smoke')blit(SPR.smoke,q.x,q.y,0,q.r*(.6+t)/13,.55*(1-t));
  else if(q.k==='spark'){const c=q.c||[255,222,160];ctx.strokeStyle=`rgba(${c[0]},${c[1]},${c[2]},${1-t})`;ctx.lineWidth=1.8;ctx.beginPath();ctx.moveTo(q.x,q.y);ctx.lineTo(q.x-q.vx*.035,q.y-q.vy*.035);ctx.stroke();}
  else if(q.k==='flash'){const R=q.r*(1+t);ctx.fillStyle=rg(ctx,q.x,q.y,0,R,[`rgba(255,252,235,${1-t})`,'rgba(255,210,140,0)']);ctx.beginPath();ctx.arc(q.x,q.y,R,0,TAU);ctx.fill();}
  else if(q.k==='ring'){ctx.strokeStyle=`rgba(255,240,210,${.7*(1-t)})`;ctx.lineWidth=3*(1-t)+.5;ctx.beginPath();ctx.arc(q.x,q.y,lerp(q.r,q.R,easeOut(t)),0,TAU);ctx.stroke();}
  else if(q.k==='deb'){ctx.save();ctx.translate(q.x,q.y);ctx.rotate(q.rot);ctx.fillStyle=`rgba(40,34,32,${1-t})`;ctx.fillRect(-q.r,-q.r*.6,q.r*2,q.r*1.2);ctx.restore();}
  else if(q.k==='fade')blit(SPR['o_'+q.c],q.x,q.y,0,1+t,1-t);
  else if(q.k==='text'){ctx.globalAlpha=1-t;ctx.font=`600 15px ${HUDF}`;ctx.textAlign='center';ctx.fillStyle='#fbf1da';ctx.fillText(q.t,q.x,q.y);ctx.globalAlpha=1;}}}
function drawLasers(){for(const l of lasers){ctx.save();ctx.translate(l.src.x,l.src.y);ctx.rotate(l.a);
  if(l.t<l.warn){const k=l.t/l.warn;ctx.strokeStyle=`rgba(255,226,200,${.25+.4*k})`;ctx.lineWidth=1+k;ctx.setLineDash([10,8]);ctx.lineDashOffset=-time*80;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(1000,0);ctx.stroke();ctx.setLineDash([]);
    ctx.fillStyle=`rgba(255,230,210,${.5*k})`;ctx.beginPath();ctx.arc(0,0,6+k*8,0,TAU);ctx.fill();}
  else{const k=Math.min(1,(l.t-l.warn)/.15)*Math.min(1,(l.warn+l.dur-l.t)/.25),w=l.w*k*(1+.08*Math.sin(time*50));
    ctx.fillStyle='rgba(214,80,104,.32)';ctx.fillRect(0,-w,1000,w*2);ctx.fillStyle='rgba(255,196,180,.85)';ctx.fillRect(0,-w*.5,1000,w);ctx.fillStyle='#fffaf2';ctx.fillRect(0,-w*.18,1000,w*.36);
    ctx.fillStyle='rgba(255,236,220,.9)';ctx.beginPath();ctx.arc(0,0,w*1.3,0,TAU);ctx.fill();}
  ctx.restore();}}
function drawBomb(){if(bombT<=0)return;const k=1-bombT/1.8;ctx.fillStyle=`rgba(255,240,214,${.22*(1-k)})`;ctx.fillRect(0,0,VW,VH);
  for(let i=0;i<3;i++){const kk=clamp(k*1.4-i*.18,0,1);if(kk<=0)continue;const R=easeOut(kk)*760;
    ctx.strokeStyle=`rgba(255,246,226,${.8*(1-kk)})`;ctx.lineWidth=14*(1-kk)+1;ctx.beginPath();ctx.arc(bombX,bombY,R,0,TAU);ctx.stroke();
    ctx.strokeStyle=`rgba(232,160,90,${.5*(1-kk)})`;ctx.lineWidth=4*(1-kk);ctx.beginPath();ctx.arc(bombX,bombY,R*.94,0,TAU);ctx.stroke();}}
function txt(s,x,y,font,col,al){ctx.font=font;ctx.fillStyle=col;if(al!==undefined)ctx.globalAlpha=Math.max(0,al);ctx.fillText(s,x,y);ctx.globalAlpha=1;}
function center(lines){ctx.textAlign='center';ctx.textBaseline='middle';ctx.shadowColor='rgba(4,14,22,.6)';ctx.shadowBlur=16;for(const [s,y,f,c,a] of lines)if(s)txt(s,VW/2,y,f,c,a);ctx.shadowBlur=0;ctx.textBaseline='alphabetic';}
function band(y0,h,a){const g=ctx.createLinearGradient(0,y0,0,y0+h);g.addColorStop(0,'rgba(6,14,22,0)');g.addColorStop(.5,`rgba(6,14,22,${a})`);g.addColorStop(1,'rgba(6,14,22,0)');ctx.fillStyle=g;ctx.fillRect(0,y0,VW,h);}
function ornament(y,w,a){ctx.fillStyle=`rgba(232,214,176,${.7*a})`;ctx.fillRect(VW/2-w,y,w-10,1);ctx.fillRect(VW/2+10,y,w-10,1);ctx.save();ctx.translate(VW/2,y+.5);ctx.rotate(Math.PI/4);ctx.fillRect(-3,-3,6,6);ctx.restore();}
function drawHUD(){
  const g=ctx.createLinearGradient(0,0,0,62);g.addColorStop(0,'rgba(6,16,24,.6)');g.addColorStop(1,'rgba(6,16,24,0)');ctx.fillStyle=g;ctx.fillRect(0,0,VW,62);
  ctx.textBaseline='alphabetic';ctx.textAlign='left';
  txt('SCORE',14,18,`500 12px ${HUDF}`,'rgba(240,230,205,.7)');txt(score.toLocaleString('en-US'),14,42,`600 25px ${HUDF}`,'#f8efd8');
  txt(`×${mult().toFixed(2)}   GRAZE ${grazeN}`,14,58,`500 13px ${HUDF}`,'rgba(150,224,196,.95)');
  ctx.textAlign='right';txt('HI',VW-14,18,`500 12px ${HUDF}`,'rgba(240,230,205,.7)');txt(hiScore().toLocaleString('en-US'),VW-14,42,`600 20px ${HUDF}`,'rgba(248,239,216,.85)');
  ctx.textAlign='center';txt(`${STG[stage].no}${loop?'・'+(loop+1)+'周目':''}`,VW/2,22,`700 13px ${JPF}`,'rgba(240,230,205,.65)');
  if(credits)txt(`コンティニュー ${credits}`,VW/2,40,`600 11px ${JPF}`,'rgba(240,230,205,.45)');
  const bg2=ctx.createLinearGradient(0,VH-62,0,VH);bg2.addColorStop(0,'rgba(6,16,24,0)');bg2.addColorStop(1,'rgba(6,16,24,.55)');ctx.fillStyle=bg2;ctx.fillRect(0,VH-62,VW,62);
  for(let i=0;i<Math.min(lives,8);i++)ctx.drawImage(SPR.player,10+i*24,VH-52,22,22);
  for(let i=0;i<bombs;i++){const x=22+i*20,y=VH-16;ctx.fillStyle='#3a2a20';ctx.beginPath();ctx.arc(x,y,7,0,TAU);ctx.fill();ctx.fillStyle='#e8a24a';ctx.beginPath();ctx.arc(x,y,5,0,TAU);ctx.fill();ctx.fillStyle='#fff2d6';ctx.beginPath();ctx.arc(x-1.5,y-1.5,1.6,0,TAU);ctx.fill();}
  ctx.textAlign='center';txt('POWER',VW/2,VH-30,`500 12px ${HUDF}`,'rgba(240,230,205,.7)');
  for(let i=0;i<4;i++){ctx.fillStyle=i<power?'#d65a44':'rgba(240,230,205,.18)';ctx.beginPath();ctx.roundRect(VW/2-46+i*24,VH-22,20,7,3.5);ctx.fill();}
  if(touchUI&&state==='play'){ctx.fillStyle='rgba(20,30,34,.45)';ctx.beginPath();ctx.arc(BB.x,BB.y,BB.r,0,TAU);ctx.fill();ctx.strokeStyle='rgba(240,230,205,.5)';ctx.lineWidth=1.5;ctx.stroke();
    txt('ボム',BB.x,BB.y+2,`700 14px ${JPF}`,bombs?'#f6ead0':'rgba(246,234,208,.35)');txt(String(bombs),BB.x,BB.y+18,`600 12px ${HUDF}`,'rgba(246,234,208,.7)');
    ctx.fillStyle='rgba(20,30,34,.45)';ctx.beginPath();ctx.arc(PB.x,PB.y,PB.r,0,TAU);ctx.fill();ctx.fillStyle='rgba(246,234,208,.8)';ctx.fillRect(PB.x-5,PB.y-6,3.5,12);ctx.fillRect(PB.x+1.5,PB.y-6,3.5,12);}
  if(boss&&!boss.dying&&boss.age>1){const w=VW-80,r=clamp(boss.hp/boss.max,0,1),k=clamp((boss.age-1)/1.5,0,1);
    ctx.fillStyle='rgba(6,16,20,.55)';ctx.fillRect(40,88,w,6);ctx.fillStyle=lg(ctx,40,0,40+w,0,['#e8d6b0','#d65a44']);ctx.fillRect(40,88,w*r*k,6);
    ctx.fillStyle='rgba(6,16,20,.8)';ctx.fillRect(40+w/3,87,1.5,8);ctx.fillRect(40+w*2/3,87,1.5,8);
    ctx.textAlign='left';txt(`${BOSS[boss.k].title}「${BOSS[boss.k].name}」`,40,82,`700 12px ${JPF}`,'rgba(248,239,216,.9)');}}
function drawMenu(){const m=menu;if(!m)return;m.rects=[];ctx.textAlign='center';ctx.textBaseline='middle';
  m.items.forEach((it,i)=>{const y=m.y+i*40,sel=i===m.i;m.rects.push([y-18,y+18]);
    if(sel){ctx.fillStyle='rgba(232,214,176,.14)';ctx.fillRect(VW/2-130,y-16,260,32);ctx.fillStyle='#e8d6b0';for(const s of [-1,1]){ctx.save();ctx.translate(VW/2+s*118,y);ctx.rotate(Math.PI/4);ctx.fillRect(-3,-3,6,6);ctx.restore();}}
    ctx.shadowColor='rgba(4,14,22,.6)';ctx.shadowBlur=10;txt(it.l(),VW/2,y+1,`700 ${sel?20:18}px ${JPF}`,sel?'#fbf3e0':'rgba(248,239,216,.6)');ctx.shadowBlur=0;});
  ctx.textBaseline='alphabetic';}
function drawOverlay(){
  if(state==='play'&&card.t>0){const a=Math.min(1,(3.6-card.t)/.6,card.t/.8);band(VH*.27,VH*.2,.45*a);ornament(VH*.3,120,a);ornament(VH*.44,120,a);
    center([[STG[stage].no,VH*.33,`700 16px ${JPF}`,'rgba(248,239,216,.85)',a],[STG[stage].name,VH*.385,`700 38px ${JPF}`,'#fbf3e0',a]]);}
  if(msg.t>0&&(state==='play'||state==='result')){const a=Math.min(1,(msg.d-msg.t)/.3,msg.t/.5);band(VH*.56,90,.4*a);center([[msg.text,VH*.6,`700 28px ${JPF}`,'#fbf3e0',a],[msg.sub,VH*.6+30,`600 14px ${JPF}`,'rgba(248,239,216,.85)',a]]);}
  if(warnT>0){const a=Math.min(1,(3.4-warnT)/.3,warnT/.4),D=BOSS[stage];
    for(const y of [VH*.34,VH*.53]){ctx.save();ctx.globalAlpha=a*.92;ctx.beginPath();ctx.rect(0,y,VW,14);ctx.clip();ctx.fillStyle='#24160f';ctx.fillRect(0,y,VW,14);ctx.fillStyle='#d9a24a';
      for(let x=-40+(time*60%28);x<VW+40;x+=28){ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+14,y);ctx.lineTo(x,y+14);ctx.lineTo(x-14,y+14);ctx.closePath();ctx.fill();}ctx.restore();}
    band(VH*.36,VH*.17,.5*a);center([['警告',VH*.415,`700 46px ${JPF}`,'#fbf3e0',a*(.75+.25*Math.sin(time*10))],[`${D.title}「${D.name}」接近`,VH*.48,`700 16px ${JPF}`,'rgba(248,239,216,.9)',a]]);}
  if(state==='title'){band(VH*.12,VH*.32,.5);center([['雲海の翼',VH*.245,`700 66px ${JPF}`,'#fbf3e0',1],['Wings over the Cloud Sea',VH*.245+52,`italic 500 17px Georgia,serif`,'rgba(248,239,216,.75)',1]]);
    ornament(VH*.245+76,90,1);band(VH*.5,VH*.3,.38);drawMenu();
    center([['移動 矢印キー / ドラッグ　 低速 Shift　 ボム X',VH*.92,`600 13px ${JPF}`,'rgba(248,239,216,.7)',1],[rec.length?`最高記録  ${rec[0].s.toLocaleString('en-US')}`:'',VH*.95,`500 14px ${HUDF}`,'rgba(248,239,216,.6)',1]]);}
  if(state==='result'&&res){band(VH*.2,VH*.56,.55);const a=clamp(resT/.5,0,1);center([[`${STG[stage].no} 突破`,VH*.27,`700 34px ${JPF}`,'#fbf3e0',a]]);ornament(VH*.31,130,a);
    res.rows.forEach((r,i)=>{const k=clamp((resT-.6-i*.35)/.3,0,1),y=VH*.37+i*34;ctx.textAlign='left';txt(r[0],VW/2-140,y,`600 17px ${JPF}`,'rgba(248,239,216,.85)',k);ctx.textAlign='right';txt(r[1].toLocaleString('en-US'),VW/2+140,y,`600 21px ${HUDF}`,'#f8efd8',k);});
    const k=clamp((resT-2)/.4,0,1);ornament(VH*.37+4*34-10,130,k);ctx.textAlign='left';txt('合計',VW/2-140,VH*.37+4*34+22,`700 19px ${JPF}`,'#fbf3e0',k);ctx.textAlign='right';txt(res.tot.toLocaleString('en-US'),VW/2+140,VH*.37+4*34+22,`600 26px ${HUDF}`,'#ffe2b0',k);
    if(resT>2.2)center([['Z / Enter / タップで次へ',VH*.7,`700 16px ${JPF}`,'#fbf3e0',.6+.4*Math.sin(time*3)]]);}
  if(state==='ending'){const L=['雲海の向こうに、朝が来る。','三つの空域を越え、鉄の艦隊は去った。','翼は、まだ空を覚えている。'];band(VH*.16,VH*.66,.5);
    center([...L.map((s,i)=>[s,VH*.24+i*36,`700 18px ${JPF}`,'#fbf3e0',clamp((endT-.5-i*1.1)/.8,0,1)]),[`得点  ${score.toLocaleString('en-US')}`,VH*.42,`600 24px ${HUDF}`,'#ffe2b0',clamp((endT-4)/.6,0,1)]]);
    ornament(VH*.47,120,clamp((endT-4)/.6,0,1));drawMenu();}
  if(state==='over'){const a=clamp(overT/.8,0,1);ctx.fillStyle=`rgba(6,12,20,${.5*a})`;ctx.fillRect(0,0,VW,VH);
    center([['撃墜',VH*.34,`700 62px ${JPF}`,'#fbf3e0',a],[`得点  ${score.toLocaleString('en-US')}`,VH*.45,`600 22px ${HUDF}`,'#f8efd8',a],[`${STG[stage].no}「${STG[stage].name}」にて`,VH*.45+30,`600 14px ${JPF}`,'rgba(248,239,216,.75)',a]]);
    ornament(VH*.53,110,a);drawMenu();}
  if(state==='play'&&menu){ctx.fillStyle='rgba(6,12,20,.55)';ctx.fillRect(0,0,VW,VH);center([['一時停止',VH*.38,`700 36px ${JPF}`,'#fbf3e0',1]]);ornament(VH*.43,100,1);drawMenu();}
  if(showRec){ctx.fillStyle='rgba(6,12,20,.78)';ctx.fillRect(0,0,VW,VH);center([['記録',VH*.2,`700 34px ${JPF}`,'#fbf3e0',1]]);ornament(VH*.25,110,1);
    if(!rec.length)center([['まだ記録がありません',VH*.4,`600 16px ${JPF}`,'rgba(248,239,216,.7)',1]]);
    rec.forEach((r,i)=>{const y=VH*.33+i*46;ctx.textAlign='left';txt(String(i+1),VW/2-170,y,`600 22px ${HUDF}`,'#e8d6b0');txt(r.s.toLocaleString('en-US'),VW/2-140,y,`600 24px ${HUDF}`,'#f8efd8');
      ctx.textAlign='right';txt(`${r.l?r.l+1+'周 ':''}${STG[r.st].no}　${DIFF[r.d]}${r.c?'　C'+r.c:''}`,VW/2+170,y,`600 13px ${JPF}`,'rgba(248,239,216,.7)');});
    center([['いずれかのキー / タップで戻る',VH*.85,`600 14px ${JPF}`,'rgba(248,239,216,.6)',1]]);}}
function draw(){ctx.setTransform(S*DPR,0,0,S*DPR,0,0);ctx.save();if(shake>.3)ctx.translate(rnd(-shake,shake),rnd(-shake,shake));
  bg.under();
  for(const e of en)if(ET[e.type].gr)drawEnemy(e);
  if(boss&&BOSS[boss.k].sea)BOSS[boss.k].draw(boss);
  drawShadows();
  for(const o of it)blit(SPR[o.k==='g'?'gem':o.k],o.x,o.y,0,o.small?.6:1);
  if(boss&&!BOSS[boss.k].sea)BOSS[boss.k].draw(boss);
  for(const e of en)if(!ET[e.type].gr)drawEnemy(e);
  for(const b of pb){const s=SPR[b.k];ctx.drawImage(s,b.x-s.w/2,b.y-s.h/2,s.w,s.h);}
  const showPl=(state==='play'||state==='result')&&pl.dead<=0;
  if(showPl){if(pl.inv>0&&Math.floor(time*20)%2)ctx.globalAlpha=.45;
    ctx.lineCap='round';for(const sd of [-1,1])for(let i=1;i<trail.length;i++){const a=trail[i-1],b=trail[i],k=1-i/trail.length;ctx.strokeStyle=`rgba(255,255,255,${.4*k})`;ctx.lineWidth=2.4*k+.4;
      ctx.beginPath();ctx.moveTo(a.x+sd*20*(1-Math.abs(a.b)*.28),a.y-2);ctx.lineTo(b.x+sd*20*(1-Math.abs(b.b)*.28),b.y-2);ctx.stroke();}
    if(power>=3)for(const o of opts())blit(SPR.opt,o.x,o.y,time*3);drawPlane(pl.x,pl.y,pl.bank);ctx.globalAlpha=1;
    if(state==='play'&&pl.cd>.045){ctx.fillStyle='rgba(255,236,190,.85)';for(const ox of [-5,5]){ctx.beginPath();ctx.ellipse(pl.x+ox,pl.y-26,2.2,4.6,0,0,TAU);ctx.fill();}}
    if(focus&&state==='play'){ctx.strokeStyle='rgba(248,239,216,.55)';ctx.lineWidth=1;ctx.setLineDash([4,4]);ctx.lineDashOffset=-time*20;ctx.beginPath();ctx.arc(pl.x,pl.y,18,0,TAU);ctx.stroke();ctx.setLineDash([]);
      ctx.fillStyle='#2a1a14';ctx.beginPath();ctx.arc(pl.x,pl.y,4,0,TAU);ctx.fill();ctx.fillStyle='#fffaf0';ctx.beginPath();ctx.arc(pl.x,pl.y,2.6,0,TAU);ctx.fill();}}
  if(state==='title'||state==='ending')drawPlane(tx(),ty(),Math.cos(time*.8)*.4);
  drawLasers();
  if(eb.length){ctx.fillStyle='rgba(4,20,30,.26)';ctx.beginPath();for(const b of eb){ctx.moveTo(b.x+10,b.y+6);ctx.arc(b.x+4,b.y+6,6,0,TAU);}ctx.fill();}
  for(const b of eb){const s=SPR[b.kind+'_'+b.col];if(b.kind==='r')blit(s,b.x,b.y,b.a);else ctx.drawImage(s,b.x-s.w/2,b.y-s.h/2,s.w,s.h);}
  drawFx();bg.over();drawBomb();ctx.restore();
  ctx.drawImage(vign,0,0,VW,VH);
  if(flash>0){ctx.fillStyle=`rgba(255,246,228,${flash*.6})`;ctx.fillRect(0,0,VW,VH);}
  if(state!=='title'&&state!=='ending')drawHUD();drawOverlay();
  if(fade>0){ctx.fillStyle=`rgba(4,8,14,${fade})`;ctx.fillRect(0,0,VW,VH);}}

titleMenu();Snd.music('title');
window.__dbg={hurt:r=>{if(boss)boss.hp=boss.max*r;},skip:t=>{T=t;const tl=TLS[stage];tli=tl.findIndex(e=>e.t>=t);if(tli<0)tli=tl.length;en=[];eb=[];pl.inv=999;},stage:n=>{stage=n;startStage();pl.inv=999;},get s(){return{state,T,stage,en:en.length,eb:eb.length,boss:!!boss};}};
let last=performance.now();
function frame(now){const dt=Math.min(.033,(now-last)/1000);last=now;Snd.frame();update(dt);draw();requestAnimationFrame(frame);}
requestAnimationFrame(frame);
