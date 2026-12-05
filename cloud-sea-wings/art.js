'use strict';
/* ============ core ============ */
const VW=480,VH=720,TAU=Math.PI*2;
const cv=document.getElementById('c'),ctx=cv.getContext('2d');
const rnd=(a,b)=>a+Math.random()*(b-a),clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t;
const easeOut=t=>1-Math.pow(1-clamp(t,0,1),3);
const HUDF='"Barlow Condensed","Arial Narrow",sans-serif',JPF='"Zen Old Mincho","Hiragino Mincho ProN","Yu Mincho",serif';
let S=1,DPR=1;
function resize(){DPR=Math.min(2,window.devicePixelRatio||1);const wide=innerWidth>980,pad=innerWidth<600?0:28;
  const aw=innerWidth-(wide?320:0)-pad*2,ah=innerHeight-pad*2;S=Math.max(.3,Math.min(aw/VW,ah/VH));
  cv.style.width=VW*S+'px';cv.style.height=VH*S+'px';cv.width=Math.round(VW*S*DPR);cv.height=Math.round(VH*S*DPR);}
addEventListener('resize',resize);resize();
const Q=Math.min(3,Math.max(2,Math.ceil(S*DPR))),TQ=Math.min(Q,2);
function seeded(n){let a=(Math.imul(n|0,2654435761)^0x9e3779b9)>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
function canvas(w,h,q){q=q||Q;const c=document.createElement('canvas');c.width=Math.ceil(w*q);c.height=Math.ceil(h*q);const g=c.getContext('2d');g.scale(q,q);c.w=w;c.h=h;return [c,g];}
function mk(w,h,f,ol,q){const [c,g]=canvas(w,h,q);g.translate(w/2,h/2);f(g,w,h);return ol?outline(c,ol):c;}
function sil(s,col){const c=document.createElement('canvas');c.width=s.width;c.height=s.height;const g=c.getContext('2d');g.drawImage(s,0,0);
  g.globalCompositeOperation='source-in';g.fillStyle=col;g.fillRect(0,0,c.width,c.height);c.w=s.w;c.h=s.h;return c;}
function outline(s,col){const d=sil(s,col),c=document.createElement('canvas');c.width=s.width;c.height=s.height;const g=c.getContext('2d'),o=Q*1.1,p=o*.7;
  for(const [x,y] of [[-o,0],[o,0],[0,-o],[0,o],[-p,-p],[p,-p],[-p,p],[p,p]])g.drawImage(d,x,y);g.drawImage(s,0,0);c.w=s.w;c.h=s.h;return c;}
function blit(s,x,y,a,sc,al){sc=sc||1;if(al!==undefined)ctx.globalAlpha=al;
  if(a){ctx.save();ctx.translate(x,y);ctx.rotate(a);ctx.drawImage(s,-s.w*sc/2,-s.h*sc/2,s.w*sc,s.h*sc);ctx.restore();}
  else ctx.drawImage(s,x-s.w*sc/2,y-s.h*sc/2,s.w*sc,s.h*sc);
  if(al!==undefined)ctx.globalAlpha=1;}
const lg=(g,x0,y0,x1,y1,st)=>{const r=g.createLinearGradient(x0,y0,x1,y1);st.forEach((c,i)=>r.addColorStop(i/(st.length-1),c));return r;};
function rg(g,x,y,r0,r,st,ox,oy){const q=g.createRadialGradient(x+(ox||0),y+(oy||0),r0,x,y,r);st.forEach((c,i)=>q.addColorStop(i/(st.length-1),c));return q;}
function tile(n,f){const c=document.createElement('canvas');c.width=c.height=n*TQ;const g=c.getContext('2d');g.scale(TQ,TQ);f(g);const p=ctx.createPattern(c,'repeat');
  try{p.setTransform(new DOMMatrix([1/TQ,0,0,1/TQ,0,0]));}catch(e){}return p;}
const OL='rgba(16,12,12,.55)';

/* ============ sprites ============ */
const SPR={};
SPR.player=mk(50,50,g=>{
  g.fillStyle=lg(g,0,2,0,10,['#c4b28c','#8c7c5e']);g.beginPath();g.roundRect(-20,1,40,8,4);g.fill();
  g.fillStyle=lg(g,-7,0,7,0,['#f27c60','#cc4630','#7a2214']);g.beginPath();g.moveTo(0,-19);g.bezierCurveTo(7.5,-17,7,6,3.5,20);g.lineTo(-3.5,20);g.bezierCurveTo(-7,6,-7.5,-17,0,-19);g.fill();
  g.fillStyle=lg(g,0,-10,0,2,['#fcf4e0','#d8c69e']);g.beginPath();g.roundRect(-23,-10,46,11,5);g.fill();
  g.strokeStyle='rgba(120,95,60,.25)';g.lineWidth=.7;for(let x=-19;x<=19;x+=4.2){if(Math.abs(x)<5)continue;g.beginPath();g.moveTo(x,-9.5);g.lineTo(x,.5);g.stroke();}
  g.fillStyle='rgba(255,255,255,.6)';g.fillRect(-21,-9.6,42,1.2);
  g.fillStyle='#b83c2a';g.beginPath();g.roundRect(-23,-10,6,11,[5,0,0,5]);g.roundRect(17,-10,6,11,[0,5,5,0]);g.fill();
  for(const x of [-13,13]){g.fillStyle='#22384a';g.beginPath();g.arc(x,-4.5,3.4,0,TAU);g.fill();g.fillStyle='#efe2c2';g.beginPath();g.arc(x,-4.5,2.2,0,TAU);g.fill();g.fillStyle='#22384a';g.beginPath();g.arc(x,-4.5,.9,0,TAU);g.fill();}
  g.strokeStyle='rgba(70,50,30,.6)';g.lineWidth=.9;g.beginPath();g.moveTo(-9,-1);g.lineTo(-9,3);g.moveTo(9,-1);g.lineTo(9,3);g.stroke();
  g.fillStyle=lg(g,-5,0,5,0,['#ee6e52','#b63a26']);g.beginPath();g.roundRect(-4.5,-11,9,13,3);g.fill();
  g.fillStyle='#1d2c38';g.beginPath();g.ellipse(0,4,3.2,4.4,0,0,TAU);g.fill();g.fillStyle='rgba(190,225,250,.7)';g.beginPath();g.ellipse(-1,2.6,1,1.8,0,0,TAU);g.fill();
  g.fillStyle='#efe2c2';g.fillRect(-3,10,6,1.6);
  g.fillStyle=lg(g,0,14,0,20,['#f6eace','#bca880']);g.beginPath();g.roundRect(-10,14.5,20,5.5,2.7);g.fill();
  g.fillStyle='#b83c2a';g.beginPath();g.roundRect(-1.3,12,2.6,10,1.3);g.fill();
  g.fillStyle=lg(g,-5,0,5,0,['#5e544c','#2a2422']);g.beginPath();g.ellipse(0,-16.5,5.2,3.2,0,0,TAU);g.fill();
  g.fillStyle='#8c7e70';for(const x of [-4.2,4.2])g.fillRect(x-.6,-14,1.2,3);
  g.fillStyle='#d9c09a';g.beginPath();g.arc(0,-18.6,1.3,0,TAU);g.fill();
},OL);
SPR.drone=mk(36,36,g=>{
  g.strokeStyle='#363a44';g.lineWidth=3;g.beginPath();g.moveTo(-11,-11);g.lineTo(11,11);g.moveTo(11,-11);g.lineTo(-11,11);g.stroke();
  for(const [x,y] of [[-11,-11],[11,-11],[-11,11],[11,11]]){g.fillStyle='rgba(70,74,86,.3)';g.beginPath();g.arc(x,y,6.5,0,TAU);g.fill();g.fillStyle='#2a2d34';g.beginPath();g.arc(x,y,1.8,0,TAU);g.fill();}
  g.fillStyle=rg(g,0,0,1,9,['#a2a8b5','#353943'],-3,-3);g.beginPath();g.arc(0,0,9,0,TAU);g.fill();
  g.strokeStyle='#b07a46';g.lineWidth=2;g.beginPath();g.arc(0,0,9,0,TAU);g.stroke();
  g.fillStyle='#d24a3c';g.beginPath();g.arc(0,2.5,3,0,TAU);g.fill();g.fillStyle='rgba(255,225,210,.85)';g.beginPath();g.arc(-1,1.5,1,0,TAU);g.fill();
},OL);
SPR.fighter=mk(38,38,g=>{
  g.fillStyle=lg(g,0,-4,0,6,['#5e7a66','#2e4034']);g.beginPath();g.moveTo(-17,-3);g.lineTo(17,-3);g.lineTo(13,5);g.lineTo(-13,5);g.closePath();g.fill();
  g.fillStyle='rgba(255,255,255,.18)';g.fillRect(-16,-3,32,1.2);
  g.fillStyle='#c9a54a';g.fillRect(-17,-3,4,8);g.fillRect(13,-3,4,8);
  g.fillStyle=lg(g,-4,0,4,0,['#7a967f','#2a3a30']);g.beginPath();g.ellipse(0,0,4.2,15,0,0,TAU);g.fill();
  g.fillStyle='#3a4c40';g.beginPath();g.roundRect(-7.5,-15,15,4,2);g.fill();
  g.fillStyle='#e0a040';g.beginPath();g.ellipse(0,2,2.2,3.4,0,0,TAU);g.fill();g.fillStyle='rgba(255,240,200,.7)';g.beginPath();g.ellipse(-.6,1,.7,1.4,0,0,TAU);g.fill();
  g.fillStyle='#222';g.beginPath();g.ellipse(0,14,3.2,1.6,0,0,TAU);g.fill();
},OL);
SPR.dart=mk(30,30,g=>{
  g.fillStyle=lg(g,-10,-10,10,10,['#8a7aa8','#2e2440']);g.beginPath();g.moveTo(0,13);g.lineTo(10,-9);g.lineTo(0,-4);g.lineTo(-10,-9);g.closePath();g.fill();
  g.strokeStyle='#b07a46';g.lineWidth=1.2;g.beginPath();g.moveTo(0,13);g.lineTo(10,-9);g.moveTo(0,13);g.lineTo(-10,-9);g.stroke();
  g.fillStyle=rg(g,0,3,0,3.4,['#fff0d0','#e88a3c','#6a2a10']);g.beginPath();g.arc(0,3,3.4,0,TAU);g.fill();
},OL);
SPR.gun=mk(68,60,g=>{
  g.fillStyle=lg(g,0,-8,0,12,['#62716a','#2c3631']);g.beginPath();g.moveTo(-31,-6);g.lineTo(31,-6);g.lineTo(22,11);g.lineTo(-22,11);g.closePath();g.fill();
  g.fillStyle='#b07a46';g.fillRect(-27,-4,6,11);g.fillRect(21,-4,6,11);g.fillStyle='rgba(255,255,255,.16)';g.fillRect(-29,-6,58,1.5);
  for(const x of [-15,15]){g.fillStyle=lg(g,x-5,0,x+5,0,['#7a807c','#262b29']);g.beginPath();g.roundRect(x-5,-18,10,28,5);g.fill();g.fillStyle='#17191a';g.beginPath();g.arc(x,-17,3.5,0,TAU);g.fill();}
  g.fillStyle=lg(g,-9,0,9,0,['#83907f','#4a574f','#212824']);g.beginPath();g.ellipse(0,0,9,27,0,0,TAU);g.fill();
  g.strokeStyle='rgba(20,26,22,.4)';g.lineWidth=1;for(const y of [-14,-6,2]){g.beginPath();g.moveTo(-8,y);g.lineTo(8,y);g.stroke();}
  g.fillStyle='#e0a040';g.beginPath();g.ellipse(0,13,4,6,0,0,TAU);g.fill();g.fillStyle='rgba(255,240,200,.65)';g.beginPath();g.ellipse(-1,11,1.3,2.5,0,0,TAU);g.fill();
},OL);
SPR.spin=mk(52,52,g=>{
  const oct=r=>{g.beginPath();for(let i=0;i<8;i++){const a=i/8*TAU+TAU/16;g.lineTo(Math.cos(a)*r,Math.sin(a)*r);}g.closePath();};
  g.fillStyle='#2a2230';oct(23.5);g.fill();g.fillStyle=lg(g,-20,-20,20,20,['#958a9c','#3a3040']);oct(22);g.fill();
  g.strokeStyle='#b07a46';g.lineWidth=2;oct(15.5);g.stroke();
  g.fillStyle='#ddd4c6';for(let i=0;i<8;i++){const a=i/8*TAU;g.beginPath();g.arc(Math.cos(a)*19,Math.sin(a)*19,1.3,0,TAU);g.fill();}
  g.fillStyle='#2a2230';for(let i=0;i<4;i++){const a=i/4*TAU;g.fillRect(Math.cos(a)*11-2,Math.sin(a)*11-2,4,4);}
  g.fillStyle=rg(g,0,0,1,8,['#ffd6d9','#d65068','#6e1e30'],-2,-2);g.beginPath();g.arc(0,0,8,0,TAU);g.fill();
},OL);
SPR.bomber=mk(108,84,g=>{
  g.fillStyle=lg(g,0,-10,0,12,['#77728a','#38344a']);g.beginPath();g.moveTo(-50,-4);g.lineTo(50,-4);g.lineTo(44,10);g.lineTo(-44,10);g.closePath();g.fill();
  g.fillStyle='rgba(255,255,255,.15)';g.fillRect(-48,-4,96,1.4);
  g.strokeStyle='rgba(20,16,30,.3)';g.lineWidth=.8;for(let x=-40;x<=40;x+=10){g.beginPath();g.moveTo(x,-3);g.lineTo(x*.92,9);g.stroke();}
  for(const x of [-34,-18,18,34]){g.fillStyle=lg(g,x-4.5,0,x+4.5,0,['#8e889a','#2e2a38']);g.beginPath();g.roundRect(x-4.5,-8,9,22,4);g.fill();g.fillStyle='#1a1820';g.beginPath();g.ellipse(x,13,3.4,1.6,0,0,TAU);g.fill();}
  g.fillStyle=lg(g,-8,0,8,0,['#9a94a8','#56506a','#25212f']);g.beginPath();g.ellipse(0,0,8,35,0,0,TAU);g.fill();
  g.fillStyle='#4a445c';g.beginPath();g.roundRect(-18,-35,36,7,3);g.fill();g.fillStyle='#8a2f28';g.fillRect(-18,-35,5,7);g.fillRect(13,-35,5,7);
  g.fillStyle='#d9a24a';g.beginPath();g.ellipse(0,28,5,6,0,0,TAU);g.fill();g.fillStyle='rgba(255,240,200,.6)';g.beginPath();g.ellipse(-1.5,26,1.5,3,0,0,TAU);g.fill();
  for(const y of [-12,8]){g.fillStyle='#2a2634';g.beginPath();g.arc(0,y,4.5,0,TAU);g.fill();g.fillStyle='rgba(200,200,220,.45)';g.beginPath();g.arc(-1.2,y-1.2,1.6,0,TAU);g.fill();}
},OL);
SPR.mid=mk(154,120,g=>{
  g.fillStyle=lg(g,0,-8,0,8,['#6b7468','#2e342d']);g.beginPath();g.roundRect(-64,-6,128,12,5);g.fill();
  for(const x of [-56,56]){g.strokeStyle='#3a403a';g.lineWidth=5;g.beginPath();g.arc(x,0,22,0,TAU);g.stroke();g.strokeStyle='#b07a46';g.lineWidth=1.5;g.beginPath();g.arc(x,0,24.5,0,TAU);g.stroke();
    g.fillStyle='rgba(40,46,40,.22)';g.beginPath();g.arc(x,0,20,0,TAU);g.fill();g.fillStyle='#2a2e2a';g.beginPath();g.arc(x,0,4,0,TAU);g.fill();}
  g.fillStyle=lg(g,-24,0,24,0,['#8e9988','#4c5649','#20261f']);g.beginPath();g.moveTo(0,-50);g.lineTo(24,-30);g.lineTo(26,22);g.lineTo(12,50);g.lineTo(-12,50);g.lineTo(-26,22);g.lineTo(-24,-30);g.closePath();g.fill();
  g.strokeStyle='rgba(20,24,18,.45)';g.lineWidth=1;g.beginPath();g.moveTo(-24,-12);g.lineTo(24,-12);g.moveTo(-26,10);g.lineTo(26,10);g.moveTo(-14,30);g.lineTo(14,30);g.stroke();
  g.fillStyle='#d9d0be';for(const [x,y] of [[-20,-10],[20,-10],[-22,12],[22,12],[-16,-28],[16,-28]]){g.beginPath();g.arc(x,y,1,0,TAU);g.fill();}
  g.fillStyle='#c9a54a';for(const s of [-1,1]){g.beginPath();g.moveTo(24*s,-30);g.lineTo(16*s,-30);g.lineTo(24*s,-22);g.closePath();g.fill();}
  g.fillStyle=rg(g,0,32,1,7,['#ffe0c0','#e06a3c','#5a1e10'],-2,-2);g.beginPath();g.arc(0,32,7,0,TAU);g.fill();
  g.fillStyle='#1e221d';g.fillRect(-12,44,4,10);g.fillRect(8,44,4,10);
  g.fillStyle='rgba(255,255,255,.12)';g.beginPath();g.moveTo(0,-50);g.lineTo(-24,-30);g.lineTo(-24,0);g.lineTo(-18,0);g.lineTo(-18,-28);g.closePath();g.fill();
},OL);
SPR.gbase=mk(42,42,g=>{for(let i=0;i<12;i++){const a=i/12*TAU;g.fillStyle=i%2?'#c0ac80':'#a08c64';g.beginPath();g.ellipse(Math.cos(a)*14,Math.sin(a)*14,5,3.4,a+Math.PI/2,0,TAU);g.fill();}
  g.fillStyle=lg(g,-11,-11,11,11,['#b0aa9a','#5e5a52']);g.beginPath();g.arc(0,0,11,0,TAU);g.fill();},'rgba(30,16,10,.5)');
SPR.gtop=mk(34,34,g=>{g.fillStyle='#22241f';g.fillRect(-1.8,0,3.6,15);g.fillStyle=rg(g,0,0,1,7,['#a0a690','#3a4034'],-2,-2);g.beginPath();g.arc(0,0,7,0,TAU);g.fill();},'rgba(10,10,8,.5)');
SPR.pboat=mk(36,72,g=>{
  const hull=k=>{g.beginPath();g.moveTo(0,32*k);g.bezierCurveTo(12*k,18,13*k,-10,12*k,-30*k);g.lineTo(-12*k,-30*k);g.bezierCurveTo(-13*k,-10,-12*k,18,0,32*k);g.closePath();};
  g.fillStyle='#34363e';hull(1);g.fill();g.fillStyle=lg(g,-11,0,11,0,['#a2a6b0','#6a6e78','#40434c']);hull(.88);g.fill();
  g.fillStyle='#5a5e68';g.beginPath();g.roundRect(-6,-16,12,18,3);g.fill();g.fillStyle='#1c2630';g.fillRect(-4,-1,8,2.5);
  g.fillStyle='#2a2c32';g.beginPath();g.arc(0,14,4.5,0,TAU);g.fill();g.fillRect(-1,14,2,9);
},'rgba(8,10,14,.55)');
SPR.boss1=mk(258,198,g=>{
  g.fillStyle=lg(g,0,-6,0,28,['#7a6652','#3a2e26']);g.beginPath();g.moveTo(-122,-5);g.lineTo(122,-5);g.lineTo(102,27);g.lineTo(-102,27);g.closePath();g.fill();
  g.fillStyle='#b07a46';g.fillRect(-120,-5,240,3);
  g.strokeStyle='rgba(30,20,16,.35)';g.lineWidth=1;for(let x=-100;x<=100;x+=20){g.beginPath();g.moveTo(x,-2);g.lineTo(x*.85,26);g.stroke();}
  for(const x of [-100,-62,62,100]){g.fillStyle=lg(g,x-8,0,x+8,0,['#8f7e6a','#4a3c31','#231b16']);g.beginPath();g.roundRect(x-8,-26,16,46,8);g.fill();g.fillStyle='#1b1512';g.beginPath();g.ellipse(x,19,6,3,0,0,TAU);g.fill();}
  g.fillStyle='#4e3f35';g.beginPath();g.moveTo(-42,-68);g.lineTo(0,-52);g.lineTo(42,-68);g.lineTo(30,-94);g.lineTo(0,-80);g.lineTo(-30,-94);g.closePath();g.fill();
  g.fillStyle='#8a2f28';g.fillRect(-34,-88,10,6);g.fillRect(24,-88,10,6);
  g.fillStyle=lg(g,-48,0,48,0,['#dccaa9','#ab977b','#4c4035']);g.beginPath();g.ellipse(0,0,46,88,0,0,TAU);g.fill();
  g.save();g.beginPath();g.ellipse(0,0,46,88,0,0,TAU);g.clip();
  g.strokeStyle='rgba(60,45,35,.3)';g.lineWidth=1.2;for(let y=-84;y<90;y+=11){g.beginPath();g.moveTo(-50,y);g.quadraticCurveTo(0,y+8,50,y);g.stroke();}
  g.beginPath();g.moveTo(0,-92);g.lineTo(0,92);g.stroke();
  g.fillStyle='rgba(255,250,235,.24)';g.beginPath();g.ellipse(-18,-12,10,62,0,0,TAU);g.fill();g.fillStyle='rgba(20,12,8,.25)';g.beginPath();g.ellipse(30,10,14,80,0,0,TAU);g.fill();
  g.restore();
  g.fillStyle='#8a2f28';g.beginPath();g.arc(0,28,11,0,TAU);g.fill();g.strokeStyle='#e8d6b0';g.lineWidth=2;g.beginPath();g.arc(0,28,6.5,0,TAU);g.stroke();
  g.fillStyle='#3a2e27';g.beginPath();g.roundRect(-13,60,26,28,8);g.fill();g.fillStyle='#e0a040';for(let i=0;i<4;i++)g.fillRect(-9+i*5,77,3,4);
},OL);
SPR.turret=mk(30,32,g=>{g.fillStyle='#211a16';g.fillRect(-2.6,0,5.2,14);g.fillStyle='#4a3c31';g.fillRect(-1.6,0,3.2,13);
  g.fillStyle=rg(g,0,0,1,10,['#8f7e6a','#2e241e'],-3,-3);g.beginPath();g.arc(0,0,10,0,TAU);g.fill();g.strokeStyle='#b07a46';g.lineWidth=1.6;g.stroke();},OL);
SPR.ship=mk(192,414,g=>{
  const hull=()=>{g.beginPath();g.moveTo(0,-200);g.bezierCurveTo(40,-150,78,-80,80,0);g.lineTo(76,150);g.bezierCurveTo(70,185,40,198,0,200);g.bezierCurveTo(-40,198,-70,185,-76,150);g.lineTo(-80,0);g.bezierCurveTo(-78,-80,-40,-150,0,-200);g.closePath();};
  g.fillStyle='#2a2c34';hull();g.fill();
  g.save();g.scale(.9,.96);g.fillStyle=lg(g,-80,0,80,0,['#b8ab92','#8a7e6a','#5c5244']);hull();g.fill();hull();g.clip();
  g.strokeStyle='rgba(50,40,30,.18)';g.lineWidth=.8;for(let x=-80;x<=80;x+=5){g.beginPath();g.moveTo(x,-210);g.lineTo(x,210);g.stroke();}g.restore();
  g.fillStyle=lg(g,-30,0,30,0,['#a2a8b2','#5e636e','#30333a']);g.beginPath();g.roundRect(-30,-40,60,112,10);g.fill();
  g.fillStyle=lg(g,-20,0,20,0,['#bcc2cc','#6e737e','#3a3e46']);g.beginPath();g.roundRect(-20,-30,40,58,8);g.fill();
  g.fillStyle='#1c2630';g.fillRect(-14,-24,28,4);g.fillStyle='rgba(255,220,150,.7)';for(let i=0;i<5;i++)g.fillRect(-12+i*5.5,-23.5,3,3);
  for(const y of [44,64]){g.fillStyle='#3a3e46';g.beginPath();g.ellipse(0,y,11,8,0,0,TAU);g.fill();g.fillStyle='#14161a';g.beginPath();g.ellipse(0,y,7,5,0,0,TAU);g.fill();}
  for(const s of [-1,1])for(const y of [-60,0,90]){g.fillStyle='#4a4e56';g.beginPath();g.arc(s*62,y,7,0,TAU);g.fill();g.fillStyle='#1e2026';g.fillRect(s*62-1.2,y,2.4,9);}
  g.fillStyle='#8a2f28';g.beginPath();g.moveTo(0,-186);g.lineTo(8,-170);g.lineTo(-8,-170);g.closePath();g.fill();
  g.strokeStyle='rgba(255,240,220,.2)';g.lineWidth=1.5;hull();g.stroke();
},'rgba(8,10,14,.6)');
SPR.mturret=mk(66,66,g=>{g.fillStyle='#1e2026';g.fillRect(-6.5,2,4,28);g.fillRect(2.5,2,4,28);g.fillStyle='#4a4e58';g.fillRect(-5.5,2,2,27);g.fillRect(3.5,2,2,27);
  g.fillStyle=rg(g,0,0,2,16,['#bcc2cc','#3a3e48'],-5,-5);g.beginPath();g.arc(0,0,15,0,TAU);g.fill();
  g.fillStyle='#2a2d34';g.beginPath();g.roundRect(-10,3,20,8,3);g.fill();g.strokeStyle='rgba(255,255,255,.22)';g.lineWidth=1;g.beginPath();g.arc(0,0,13.5,Math.PI*1.05,Math.PI*1.6);g.stroke();},'rgba(8,10,14,.6)');
SPR.fort=mk(272,272,g=>{
  const rock=(k,off)=>{g.beginPath();for(let i=0;i<=48;i++){const t=i/48*TAU,r=k*(116+10*Math.sin(t*3+1)+7*Math.sin(t*7+2)+4*Math.sin(t*13));g.lineTo(Math.cos(t)*r,Math.sin(t)*r+off);}g.closePath();};
  for(const x of [-40,26]){g.fillStyle=lg(g,0,90,0,134,['rgba(230,240,255,.7)','rgba(230,240,255,0)']);g.fillRect(x,92,10,42);}
  g.fillStyle='#14121a';rock(1,16);g.fill();
  g.fillStyle=lg(g,-120,-120,120,120,['#8a8478','#4a443e','#221e1c']);rock(1,0);g.fill();
  g.fillStyle=lg(g,-100,-100,100,100,['#6a8a68','#2e4a3a']);rock(.86,-3);g.fill();
  const R=seeded(5);for(let i=0;i<70;i++){const a=R()*TAU,d=78+R()*18,x=Math.cos(a)*d,y=Math.sin(a)*d,r=2.5+R()*3.5;g.fillStyle='rgba(8,14,10,.4)';g.beginPath();g.arc(x+2,y+2,r,0,TAU);g.fill();g.fillStyle=rg(g,x,y,0,r,['#8aa878','#2a4430'],-1,-1);g.beginPath();g.arc(x,y,r,0,TAU);g.fill();}
  g.fillStyle='#1c242c';g.beginPath();g.roundRect(-80,-80,160,160,8);g.fill();
  g.fillStyle=lg(g,-74,-74,74,74,['#e4ded0','#a8a294','#625e56']);g.beginPath();g.roundRect(-74,-74,148,148,6);g.fill();
  g.fillStyle='#3a4248';g.beginPath();g.roundRect(-66,-66,132,132,4);g.fill();
  const hip=(s,inn,cols)=>{const a=s/2,b=inn/2,F=[[[-a,-a],[a,-a],[b,-b],[-b,-b]],[[a,-a],[a,a],[b,b],[b,-b]],[[a,a],[-a,a],[-b,b],[b,b]],[[-a,a],[-a,-a],[-b,-b],[-b,b]]];
    F.forEach((f,i)=>{g.fillStyle=cols[i];g.beginPath();g.moveTo(...f[0]);g.lineTo(...f[1]);g.lineTo(...f[2]);g.lineTo(...f[3]);g.closePath();g.fill();});
    g.strokeStyle='rgba(0,0,0,.2)';g.lineWidth=.6;for(let k=1;k<6;k++){const m=lerp(a,b,k/6);g.strokeRect(-m,-m,m*2,m*2);}
    g.strokeStyle='#c9a54a';g.lineWidth=1.3;g.beginPath();for(const [sx,sy] of [[-1,-1],[1,-1],[1,1],[-1,1]]){g.moveTo(sx*a,sy*a);g.lineTo(sx*b,sy*b);}g.stroke();};
  for(const s of [124,72,40]){g.fillStyle='rgba(0,0,0,.4)';g.fillRect(-s/2+2,-s/2+4,s+2,s+2);g.fillStyle='#ece6d8';g.fillRect(-s/2-2,-s/2-2,s+4,s+4);g.fillStyle='#8a2f28';g.fillRect(-s/2-2,s/2,s+4,2);hip(s,s*.56,['#7890a0','#4e6472','#26343e','#62788a']);}
  g.fillStyle='#c9a54a';g.fillRect(-12,-2,24,4);g.beginPath();g.arc(-13,0,3,0,TAU);g.arc(13,0,3,0,TAU);g.fill();
},'rgba(6,8,16,.6)');
SPR.pod=mk(40,40,g=>{g.fillStyle=rg(g,0,2,0,15,['rgba(255,214,150,.8)','rgba(255,170,90,0)']);g.beginPath();g.arc(0,2,15,0,TAU);g.fill();
  g.beginPath();for(let i=0;i<6;i++){const a=i/6*TAU+TAU/12;g.lineTo(Math.cos(a)*12,Math.sin(a)*12);}g.closePath();g.fillStyle=lg(g,-12,-12,12,12,['#7d909c','#2e3a44']);g.fill();
  g.strokeStyle='#c9a54a';g.lineWidth=1;g.beginPath();for(let i=0;i<6;i++){const a=i/6*TAU+TAU/12;g.moveTo(0,0);g.lineTo(Math.cos(a)*12,Math.sin(a)*12);}g.stroke();
  g.fillStyle='#e8c56a';g.beginPath();g.arc(0,0,2.6,0,TAU);g.fill();},'rgba(6,8,16,.6)');
const BC={rose:['#ee6c82','#6e1a2e'],amber:['#f6b652','#6e4110'],violet:['#a48cf4','#33206a'],sky:['#66c0ea','#13425e']};
for(const k in BC){const [c,d]=BC[k];
  SPR['o_'+k]=mk(16,16,g=>{g.fillStyle=d;g.beginPath();g.arc(0,0,7.6,0,TAU);g.fill();g.fillStyle=rg(g,0,0,0,6.2,['#fff','#fff6ee',c,c],-1.5,-1.5);g.beginPath();g.arc(0,0,6.2,0,TAU);g.fill();});
  SPR['O_'+k]=mk(28,28,g=>{g.fillStyle=d;g.beginPath();g.arc(0,0,12.6,0,TAU);g.fill();g.fillStyle=rg(g,0,0,0,10.8,['#fff','#fff6ee',c,c],-2.5,-2.5);g.beginPath();g.arc(0,0,10.8,0,TAU);g.fill();
    g.strokeStyle='rgba(255,255,255,.5)';g.lineWidth=1;g.beginPath();g.arc(0,0,8.5,Math.PI*1.1,Math.PI*1.5);g.stroke();});
  SPR['r_'+k]=mk(12,22,g=>{g.fillStyle=d;g.beginPath();g.ellipse(0,0,4.6,9.6,0,0,TAU);g.fill();g.fillStyle=c;g.beginPath();g.ellipse(0,0,3.4,8.2,0,0,TAU);g.fill();
    g.fillStyle='#fffaf0';g.beginPath();g.ellipse(0,0,1.5,5.2,0,0,TAU);g.fill();});}
SPR.shot=mk(8,26,g=>{g.fillStyle=lg(g,-3,0,3,0,['#e2a23e','#fff6d8','#e2a23e']);g.beginPath();g.roundRect(-2.6,-11,5.2,22,2.6);g.fill();g.fillStyle='rgba(255,246,216,.35)';g.beginPath();g.roundRect(-1.4,4,2.8,9,1.4);g.fill();});
SPR.oshot=mk(6,18,g=>{g.fillStyle=lg(g,-3,0,3,0,['#5e9cc0','#e6f4f8','#5e9cc0']);g.beginPath();g.roundRect(-2,-7,4,14,2);g.fill();});
SPR.opt=mk(20,20,g=>{g.fillStyle=rg(g,0,0,1,7,['#f8e0aa','#80521f'],-2,-2);g.beginPath();g.arc(0,0,7,0,TAU);g.fill();
  g.fillStyle='#1e3846';g.beginPath();g.arc(0,-1,2.6,0,TAU);g.fill();g.fillStyle='#bfe4f2';g.beginPath();g.arc(-.8,-1.8,.9,0,TAU);g.fill();},OL);
const itemBox=(c1,c2,t)=>mk(22,22,g=>{g.fillStyle='#2a120c';g.beginPath();g.roundRect(-9.5,-9.5,19,19,4.5);g.fill();g.fillStyle=lg(g,0,-8,0,8,[c1,c2]);g.beginPath();g.roundRect(-8,-8,16,16,3.5);g.fill();
  g.fillStyle='rgba(255,255,255,.3)';g.fillRect(-7,-7,14,2);g.fillStyle='#fbefd8';g.font='700 12px '+HUDF;g.textAlign='center';g.textBaseline='middle';g.fillText(t,0,1);});
SPR.P=itemBox('#e66a52','#8e2a1e','P');SPR.B=itemBox('#6aa86a','#2a5a34','B');
SPR.gem=mk(16,20,g=>{g.fillStyle='#1b5240';g.beginPath();g.moveTo(0,-8.6);g.lineTo(6.6,0);g.lineTo(0,8.6);g.lineTo(-6.6,0);g.closePath();g.fill();
  g.fillStyle='#62c79c';g.beginPath();g.moveTo(0,-7);g.lineTo(5,0);g.lineTo(0,7);g.lineTo(-5,0);g.closePath();g.fill();
  g.fillStyle='#d4f4e4';g.beginPath();g.moveTo(0,-7);g.lineTo(-5,0);g.lineTo(0,0);g.closePath();g.fill();});
SPR.fire=mk(32,32,g=>{g.fillStyle=rg(g,0,0,0,16,['#fffbe6','#ffd27a','#ee8834','rgba(170,60,30,0)'],-4,-4);g.fillRect(-16,-16,32,32);});
SPR.smoke=mk(40,40,g=>{for(const [x,y,r] of [[-5,-3,11],[6,-5,10],[0,6,12],[-8,6,8],[8,7,8]]){g.fillStyle=rg(g,x,y,0,r,['rgba(180,174,170,.9)','rgba(104,98,100,.7)','rgba(60,56,60,0)'],-r*.35,-r*.4);g.beginPath();g.arc(x,y,r,0,TAU);g.fill();}});
SPR.scorch=mk(40,40,g=>{g.fillStyle=rg(g,0,0,0,18,['rgba(20,12,8,.7)','rgba(40,24,14,.4)','rgba(40,24,14,0)']);g.beginPath();g.arc(0,0,18,0,TAU);g.fill();});
for(const k of ['player','drone','fighter','dart','gun','spin','bomber','mid','boss1','fort','ship'])SPR[k+'Sh']=sil(SPR[k],'#000');
for(const k of ['drone','fighter','dart','gun','spin','bomber','mid','gbase','pboat','boss1','ship','fort','turret','mturret','pod'])SPR[k+'W']=sil(SPR[k],'#fff4e2');
for(const k of ['turret','mturret'])SPR[k+'D']=sil(SPR[k],'#2a2420');

/* ============ scenery helpers ============ */
const ripple=tile(256,g=>{for(let i=0;i<240;i++){const x=Math.random()*256,y=Math.random()*256,l=rnd(6,22),lt=Math.random()<.6;
  g.strokeStyle=lt?`rgba(230,248,244,${rnd(.05,.15)})`:`rgba(6,30,50,${rnd(.08,.18)})`;g.lineWidth=rnd(1,2);
  for(const ox of [-256,0,256])for(const oy of [-256,0,256]){g.beginPath();g.moveTo(x+ox-l/2,y+oy);g.quadraticCurveTo(x+ox,y+oy-2.5,x+ox+l/2,y+oy);g.stroke();}}});
const depth=tile(512,g=>{for(let i=0;i<26;i++){const x=Math.random()*512,y=Math.random()*512,r=rnd(50,140),lt=Math.random()<.45;
  for(const ox of [-512,0,512])for(const oy of [-512,0,512]){g.fillStyle=rg(g,x+ox,y+oy,0,r,[lt?'rgba(150,220,210,.2)':'rgba(6,30,56,.3)','rgba(0,0,0,0)']);g.fillRect(x+ox-r,y+oy-r,r*2,r*2);}}});
function water(sea,sc){ctx.fillStyle=sea;ctx.fillRect(0,0,VW,VH);
  ctx.save();ctx.translate(0,sc%512);ctx.fillStyle=depth;ctx.fillRect(0,-512,VW,VH+512);ctx.restore();
  ctx.save();ctx.translate(0,sc%256);ctx.fillStyle=ripple;ctx.fillRect(0,-256,VW,VH+256);ctx.restore();
  ctx.save();ctx.globalAlpha=.5;ctx.scale(1.7,1.7);ctx.translate(40,(sc*.45)%256);ctx.fillStyle=ripple;ctx.fillRect(-40,-256,VW,VH);ctx.restore();}
function Glints(n,sx,sy,rgb,reach){const a=Array.from({length:n},()=>({x:Math.random()*VW,y:Math.random()*VH,p:Math.random()*TAU,s:rnd(1.5,3.5)}));
  return{update(dt,sp){for(const q of a){q.y+=sp*dt;if(q.y>VH){q.y-=VH;q.x=Math.random()*VW;}}},
    draw(){ctx.lineWidth=1;for(const q of a){const w=clamp(1-Math.hypot(q.x-sx,q.y-sy)/(VH*reach),0,1),al=Math.pow(Math.max(0,Math.sin(time*2.6+q.p)),8)*w;if(al<.04)continue;
      const l=q.s*2.4;ctx.strokeStyle=`rgba(${rgb},${al})`;ctx.beginPath();ctx.moveTo(q.x-l,q.y);ctx.lineTo(q.x+l,q.y);ctx.moveTo(q.x,q.y-l*.6);ctx.lineTo(q.x,q.y+l*.6);ctx.stroke();}}};}
function mkRays(sx,sy,rgb,a0,a1,al){return mk(VW,VH,g=>{g.translate(-VW/2,-VH/2);for(let i=0;i<7;i++){const a=rnd(a0,a1),w=rnd(.025,.065),L=1400;
  g.fillStyle=lg(g,sx,sy,sx+Math.cos(a)*950,sy+Math.sin(a)*950,[`rgba(${rgb},${al})`,`rgba(${rgb},0)`]);g.beginPath();g.moveTo(sx,sy);g.lineTo(sx+Math.cos(a-w)*L,sy+Math.sin(a-w)*L);g.lineTo(sx+Math.cos(a+w)*L,sy+Math.sin(a+w)*L);g.closePath();g.fill();}},0,1);}
function grade(gr){ctx.globalCompositeOperation='soft-light';ctx.fillStyle=gr;ctx.fillRect(0,0,VW,VH);ctx.globalCompositeOperation='source-over';}
const CPAL={day:['rgba(140,146,186,.55)','rgba(140,146,186,0)','rgba(255,255,255,.96)','rgba(250,248,244,.7)','rgba(240,238,240,0)','rgba(255,248,232,.6)','rgba(255,248,232,0)'],
  dusk:['rgba(110,66,120,.6)','rgba(110,66,120,0)','rgba(255,228,208,.96)','rgba(242,178,168,.72)','rgba(200,150,170,0)','rgba(255,206,140,.75)','rgba(255,206,140,0)'],
  night:['rgba(10,16,40,.7)','rgba(10,16,40,0)','rgba(156,172,210,.92)','rgba(96,112,156,.72)','rgba(70,84,124,0)','rgba(220,230,252,.55)','rgba(220,230,252,0)']};
function puffs(g,ps,P){ps.sort((p,q)=>p[1]-q[1]);
  for(const [x,y,r] of ps){g.fillStyle=rg(g,x+r*.25,y+r*.35,0,r,[P[0],P[1]]);g.fillRect(x-r*.75,y-r*.65,r*2,r*2);}
  for(const [x,y,r] of ps){g.fillStyle=rg(g,x,y,0,r,[P[2],P[3],P[4]],-r*.2,-r*.25);g.fillRect(x-r,y-r,r*2,r*2);}
  for(const [x,y,r] of ps){const cx=x-r*.35,cy=y-r*.4;g.fillStyle=rg(g,cx,cy,0,r*.55,[P[5],P[6]]);g.fillRect(cx-r*.55,cy-r*.55,r*1.1,r*1.1);}}
function makeCloud(w,h,P,seed){const R=seeded(seed);return mk(w,h,g=>{const ps=[];for(let i=0;i<18;i++){const a=R()*TAU,d=Math.sqrt(R());ps.push([Math.cos(a)*d*w*.3,Math.sin(a)*d*h*.24,(.18+R()*.12)*h]);}puffs(g,ps,P);},0,TQ);}
const _cl={};
function CLOUDS(p){if(!_cl[p]){const c=[0,1,2,3].map(i=>makeCloud(260+i*20,150+i*12,CPAL[p],i*17+p.length*3));_cl[p]={c,s:c.map(x=>sil(x,'#000'))};}return _cl[p];}
function CloudLayer(p,lowSp,hiSp,every,shOff,shA,lowA,hiA){const C=CLOUDS(p);let lc=[],hc=[],lt=0,ht=4;
  for(let i=0;i<3;i++)lc.push({k:(Math.random()*4)|0,x:rnd(0,VW),y:rnd(0,VH),sc:rnd(.8,1.2)});
  return{update(dt){for(const o of lc)o.y+=lowSp*dt;lc=lc.filter(o=>o.y-220<VH);lt-=dt;if(lt<=0){lc.push({k:(Math.random()*4)|0,x:rnd(-40,VW+40),y:-130,sc:rnd(.8,1.25)});lt=rnd(every*.6,every*1.4);}
      for(const o of hc)o.y+=hiSp*dt;hc=hc.filter(o=>o.y-280<VH);ht-=dt;if(ht<=0){hc.push({k:(Math.random()*4)|0,x:Math.random()<.5?rnd(-60,60):rnd(VW-60,VW+60),y:-240,sc:rnd(1.3,1.8)});ht=rnd(5,10);}},
    shadows(){for(const o of lc)blit(C.s[o.k],o.x+shOff[0]*2.2,o.y+shOff[1]*2.2,0,o.sc,shA);},
    low(){for(const o of lc)blit(C.c[o.k],o.x,o.y,0,o.sc,lowA);},
    high(){for(const o of hc)blit(C.c[o.k],o.x,o.y,0,o.sc,hiA);}};}
function Tiles(TH,gen){const m=new Map();let pend=null;
  return{draw(sc){const k0=Math.floor(sc/TH),k1=Math.floor((sc+VH)/TH);for(let k=k0;k<=k1;k++){let c=m.get(k);if(!c){c=gen(k);m.set(k,c);}ctx.drawImage(c,0,VH-((k+1)*TH-sc),VW,TH);}
      for(const k of m.keys())if(k<k0-1)m.delete(k);pend=k1+1;},
    idle(){if(pend!==null&&!m.has(pend))m.set(pend,gen(pend));}};}
function Birds(){let b=[],t=2;return{update(dt){for(const f of b){f.x+=f.vx*dt;f.y+=(f.vy+30)*dt;}b=b.filter(f=>f.y<VH+80&&f.x>-160&&f.x<VW+160);
    t-=dt;if(t<=0){const L=Math.random()<.5;b.push({x:L?-70:VW+70,y:rnd(60,VH*.55),vx:(L?1:-1)*rnd(45,65),vy:rnd(-10,10),n:5+(Math.random()*5|0),p:rnd(0,TAU)});t=rnd(7,13);}},
  draw(col,sh){ctx.lineCap='round';for(const f of b){const dir=Math.sign(f.vx);for(let i=0;i<f.n;i++){const k=i-(f.n-1)/2,x=f.x-dir*Math.abs(k)*13,y=f.y+k*11,w=Math.sin(time*9+f.p+i*.7)*3.5;
    for(const [ox,oy,c,lw] of [[22,34,sh,1.6],[0,0,col,1.7]]){ctx.strokeStyle=c;ctx.lineWidth=lw;ctx.beginPath();ctx.moveTo(x+ox-dir*w,y+oy-6);ctx.quadraticCurveTo(x+ox-dir*2,y+oy-3,x+ox,y+oy);ctx.quadraticCurveTo(x+ox-dir*2,y+oy+3,x+ox-dir*w,y+oy+6);ctx.stroke();}}}}};}
function wake(x,y,a,len,spread,al){ctx.save();ctx.translate(x,y);ctx.rotate(a);const wg=ctx.createLinearGradient(0,0,-len,0);wg.addColorStop(0,`rgba(250,255,252,${al})`);wg.addColorStop(1,'rgba(250,255,252,0)');
  ctx.strokeStyle=wg;ctx.lineWidth=1.6;ctx.beginPath();ctx.moveTo(0,-2.5);ctx.quadraticCurveTo(-len*.5,-spread*.35,-len,-spread);ctx.moveTo(0,2.5);ctx.quadraticCurveTo(-len*.5,spread*.35,-len,spread);ctx.stroke();
  ctx.fillStyle=wg;ctx.beginPath();ctx.ellipse(-len*.3,0,len*.25,2.6,0,0,TAU);ctx.fill();ctx.restore();}

/* ============ stage 1: morning archipelago ============ */
function makeIsland(R){const sz=Math.ceil(R*3);let foam;const S0=mk(sz,sz,g=>{const a=rnd(0,TAU),b=rnd(0,TAU),c=rnd(0,TAU);
  const rad=t=>R*(1+.16*Math.sin(2*t+a)+.09*Math.sin(3*t+b)+.05*Math.sin(6*t+c));
  const shapeOn=(G,k)=>{G.beginPath();for(let i=0;i<=72;i++){const t=i/72*TAU,r=rad(t)*k;G.lineTo(Math.cos(t)*r,Math.sin(t)*r*.85);}G.closePath();};const shape=k=>shapeOn(g,k);
  foam=mk(sz,sz,G=>{G.strokeStyle='rgba(255,255,255,.62)';G.lineWidth=2.2;shapeOn(G,1.065);G.stroke();G.setLineDash([7,5]);G.strokeStyle='rgba(255,255,255,.32)';G.lineWidth=1.5;shapeOn(G,1.15);G.stroke();
    G.setLineDash([3,8]);G.strokeStyle='rgba(255,255,255,.2)';shapeOn(G,1.25);G.stroke();},0,TQ);
  for(let i=0;i<8;i++){g.fillStyle=`rgba(120,214,204,${.06+i*.012})`;shape(1.45-i*.05);g.fill();}
  g.fillStyle='rgba(176,232,216,.4)';shape(1.1);g.fill();g.fillStyle='#ead6a4';shape(1.03);g.fill();g.fillStyle='#cfb57c';shape(.97);g.fill();
  g.save();g.translate(0,5);g.fillStyle='#8c7454';shape(.91);g.fill();g.restore();g.fillStyle='rgba(60,40,20,.25)';shape(.93);g.fill();
  g.fillStyle='#729d4e';shape(.91);g.fill();g.save();g.translate(0,3);g.fillStyle='#46683a';shape(.7);g.fill();g.restore();g.fillStyle='#5f8e46';shape(.7);g.fill();
  for(let i=0;i<140;i++){const t=rnd(0,TAU),d=Math.sqrt(Math.random())*R*.82;g.fillStyle=Math.random()<.5?'rgba(255,255,220,.09)':'rgba(20,50,20,.12)';g.fillRect(Math.cos(t)*d,Math.sin(t)*d*.85,rnd(2,5),1.5);}
  const tr=[];for(let i=0;i<R*1.6;i++){const t=rnd(0,TAU),d=Math.sqrt(Math.random())*R*.62;tr.push([Math.cos(t)*d,Math.sin(t)*d*.85,rnd(3.5,7.5)]);}tr.sort((p,q)=>p[1]-q[1]);
  for(const [x,y,r] of tr){g.fillStyle='rgba(18,42,22,.35)';g.beginPath();g.arc(x+2.5,y+3.5,r,0,TAU);g.fill();}
  for(const [x,y,r] of tr){g.fillStyle=rg(g,x,y,0,r,['#97c25e','#4f8040','#2c5330'],-r*.35,-r*.4);g.beginPath();g.arc(x,y,r,0,TAU);g.fill();}
  for(let i=0;i<Math.round(R/12);i++){const t=rnd(0,TAU),rr=rad(t)*.84,x=Math.cos(t)*rr,y=Math.sin(t)*rr*.85;
    g.strokeStyle='rgba(18,42,22,.3)';g.lineWidth=2;for(let k=0;k<6;k++){const an=k/6*TAU+t;g.beginPath();g.moveTo(x+3,y+4);g.lineTo(x+3+Math.cos(an)*7,y+4+Math.sin(an)*7);g.stroke();}
    for(let k=0;k<6;k++){const an=k/6*TAU+t;g.fillStyle=k%2?'#78b252':'#4f8a3c';g.beginPath();g.ellipse(x+Math.cos(an)*4,y+Math.sin(an)*4,5,1.8,an,0,TAU);g.fill();}
    g.fillStyle='#7a5a32';g.beginPath();g.arc(x,y,1.5,0,TAU);g.fill();}
  if(R>70){const hx=rnd(-R*.3,R*.3),hy=R*.55;for(let i=0;i<3;i++){const x=hx+i*9,y=hy+(i%2)*5;g.fillStyle='rgba(0,0,0,.25)';g.fillRect(x-3,y-2,8,7);
    g.fillStyle='#e8dcc4';g.fillRect(x-4,y-4,8,7);g.fillStyle='#a8452f';g.fillRect(x-4,y-4,8,3);}}
},0,TQ);S0.foam=foam;return S0;}
let ISL=null;
function BG1(){if(!ISL)ISL=[50,64,80,96,112].map(makeIsland);
  const o={speed:55,shOff:[28,40],shA:.24,birdCol:'#f6f2e8'};let sc=0,isl=[],islT=0,boats=[],boatT=1;
  const cl=CloudLayer('day',95,260,2.5,o.shOff,.2,.88,.3),gl=Glints(90,VW*.8,VH*.08,'255,250,232',.85),birds=Birds();
  const sea=ctx.createLinearGradient(0,0,VW,VH);sea.addColorStop(0,'#3f959c');sea.addColorStop(.5,'#22707f');sea.addColorStop(1,'#124862');
  const sun=ctx.createRadialGradient(VW*.85,-40,0,VW*.85,-40,520);sun.addColorStop(0,'rgba(255,238,200,.32)');sun.addColorStop(1,'rgba(255,238,200,0)');
  const rays=mkRays(VW*.92,-80,'255,240,205',1.95,2.6,.17),gr=ctx.createLinearGradient(VW,0,0,VH);gr.addColorStop(0,'rgba(255,196,130,.55)');gr.addColorStop(.5,'rgba(128,128,128,0)');gr.addColorStop(1,'rgba(30,80,130,.5)');
  for(let i=0;i<3;i++)isl.push({s:ISL[(Math.random()*5)|0],x:rnd(40,VW-40),y:rnd(60,VH-60)});
  o.update=dt=>{sc+=o.speed*dt;gl.update(dt,o.speed);for(const q of isl)q.y+=o.speed*dt;isl=isl.filter(q=>q.y-q.s.h/2<VH+20);
    islT-=dt*o.speed;if(islT<=0){const s=ISL[(Math.random()*5)|0];isl.push({s,x:rnd(20,VW-20),y:-s.h/2});islT=rnd(240,520);}
    for(const q of boats){q.x+=q.vx*dt;q.y+=(o.speed+q.vy)*dt;}boats=boats.filter(q=>q.y<VH+90&&q.x>-90&&q.x<VW+90);
    boatT-=dt;if(boatT<=0){const L=Math.random()<.5;boats.push({x:L?rnd(10,VW*.45):rnd(VW*.55,VW-10),y:-40,vx:(L?1:-1)*rnd(6,16),vy:-rnd(14,30)});boatT=rnd(4,9);}
    birds.update(dt);cl.update(dt);};
  o.under=()=>{water(sea,sc);gl.draw();
    for(const q of isl){const f=q.s.foam,k=Math.sin(time*1.4+q.x*.05),s2=1+.012*k;ctx.globalAlpha=.55+.35*k;ctx.drawImage(f,q.x-f.w*s2/2,q.y-f.h*s2/2,f.w*s2,f.h*s2);ctx.globalAlpha=1;ctx.drawImage(q.s,q.x-q.s.w/2,q.y-q.s.h/2,q.s.w,q.s.h);}
    for(const q of boats){const a=Math.atan2(q.vy,q.vx);wake(q.x,q.y,a,80,22,.6);ctx.save();ctx.translate(q.x,q.y);ctx.rotate(a);
      ctx.fillStyle='rgba(4,30,40,.3)';ctx.beginPath();ctx.ellipse(1.5,2,10,4,0,0,TAU);ctx.fill();ctx.fillStyle='#3a2a20';ctx.beginPath();ctx.ellipse(0,0,10,4.2,0,0,TAU);ctx.fill();
      ctx.fillStyle='#efe4cc';ctx.beginPath();ctx.ellipse(0,0,9,3.4,0,0,TAU);ctx.fill();ctx.fillStyle='#9a6a42';ctx.fillRect(-6,-1.8,7,3.6);ctx.fillStyle='#c9442f';ctx.fillRect(1,-1.6,3,3.2);ctx.restore();}
    ctx.fillStyle=sun;ctx.fillRect(0,0,VW,VH);cl.shadows();birds.draw(o.birdCol,'rgba(4,30,40,.2)');cl.low();};
  o.over=()=>{cl.high();ctx.globalAlpha=.7+.3*Math.sin(time*.4);ctx.drawImage(rays,0,0,VW,VH);ctx.globalAlpha=1;grade(gr);};
  return o;}

/* ============ stage 2: sunset cliffs ============ */
const cx2=wy=>150+55*Math.sin(wy*.0042+1)+28*Math.sin(wy*.0113+2)+10*Math.sin(wy*.031);
function genCoast(k){const TH=512,[c,g]=canvas(VW,TH,TQ),top=(k+1)*TH;
  const pts=[];for(let y=-12;y<=TH+12;y+=4)pts.push([cx2(top-y),y]);
  const land=off=>{g.beginPath();g.moveTo(-10,-12);for(const [x,y] of pts)g.lineTo(x+off,y);g.lineTo(-10,TH+12);g.closePath();};
  const line=off=>{g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(x+off,y):g.moveTo(x+off,y));};
  for(let i=0;i<7;i++){g.fillStyle=`rgba(250,196,150,${.05+i*.018})`;land(62-i*8);g.fill();}
  g.fillStyle='#e7c095';land(10);g.fill();g.strokeStyle='rgba(120,70,50,.35)';g.lineWidth=2;line(9);g.stroke();
  g.fillStyle='#4a2e2a';land(2);g.fill();g.fillStyle='#8e5e44';land(-3);g.fill();g.fillStyle='#868a4a';land(-10);g.fill();
  g.save();land(-13);g.clip();
  const Rk=seeded(k*13+5);for(let i=0;i<300;i++){g.fillStyle=Rk()<.5?'rgba(255,220,160,.08)':'rgba(40,40,20,.09)';g.fillRect(Rk()*VW,Rk()*TH,2+Rk()*5,1.5);}
  const items=[];
  for(const kk of [k-1,k,k+1]){const R=seeded(kk*977+11),T0=(kk+1)*TH;
    for(let i=0;i<9;i++){const wy=T0-R()*TH,v=R(),w=30+R()*60,h=20+R()*40,a=(R()-.5)*.5,ci=(R()*5)|0;items.push({t:0,wy,v,w,h,a,ci});}
    for(let i=0;i<5;i++){const wy=T0-R()*TH,v=R(),n=8+(R()*18|0),rr=14+R()*26,tr=[];for(let j=0;j<n;j++){const an=R()*TAU,d=Math.sqrt(R())*rr;tr.push([Math.cos(an)*d,Math.sin(an)*d*.8,3.5+R()*3.5]);}items.push({t:1,wy,v,tr});}
    const hv=R()<.8,wy=T0-R()*TH,v=R(),hs=[];for(let j=0;j<6;j++)hs.push([(R()-.5)*50,(R()-.5)*36,R()<.5]);if(hv)items.push({t:2,wy,v,hs});}
  const FC=['#a69a50','#c29458','#7f8c46','#caa86a','#97a456'];
  for(const it of items.filter(q=>q.t===0)){const y=top-it.wy,x=it.v*(cx2(it.wy)-40);if(y<-90||y>TH+90)continue;g.save();g.translate(x,y);g.rotate(it.a);g.fillStyle=FC[it.ci];g.fillRect(-it.w/2,-it.h/2,it.w,it.h);
    g.strokeStyle='rgba(60,40,20,.15)';g.lineWidth=.7;for(let fx=-it.w/2+3;fx<it.w/2;fx+=3.5){g.beginPath();g.moveTo(fx,-it.h/2);g.lineTo(fx,it.h/2);g.stroke();}g.strokeStyle='rgba(70,60,30,.35)';g.lineWidth=1.2;g.strokeRect(-it.w/2,-it.h/2,it.w,it.h);g.restore();}
  for(const it of items.filter(q=>q.t===1)){const y=top-it.wy,x=it.v*(cx2(it.wy)-30);if(y<-90||y>TH+90)continue;const tr=it.tr.map(([a,b,r])=>[x+a,y+b,r]).sort((p,q)=>p[1]-q[1]);
    for(const [tx,ty,r] of tr){g.fillStyle='rgba(50,20,40,.35)';g.beginPath();g.ellipse(tx+r*1.1,ty+r*.9,r*1.5,r*.8,.6,0,TAU);g.fill();}
    for(const [tx,ty,r] of tr){g.fillStyle=rg(g,tx,ty,0,r,['#d8b464','#6a7a3a','#30401e'],-r*.45,-r*.45);g.beginPath();g.arc(tx,ty,r,0,TAU);g.fill();}}
  for(const it of items.filter(q=>q.t===2)){const y=top-it.wy,x=30+it.v*Math.max(10,cx2(it.wy)-90);if(y<-90||y>TH+90)continue;const hs=it.hs.map(([a,b,r])=>[x+a,y+b,r]).sort((p,q)=>p[1]-q[1]);
    for(const [hx,hy,rd] of hs){g.fillStyle='rgba(50,20,40,.4)';g.beginPath();g.moveTo(hx-5,hy+4);g.lineTo(hx+5,hy+4);g.lineTo(hx+15,hy+12);g.lineTo(hx+5,hy+12);g.closePath();g.fill();
      g.fillStyle=rd?'#d0704a':'#8a8896';g.fillRect(hx-5,hy-4,10,4);g.fillStyle=rd?'#7e3424':'#4a4a56';g.fillRect(hx-5,hy,10,4);g.fillStyle='rgba(255,226,170,.6)';g.fillRect(hx-5,hy-4,10,.8);}}
  g.restore();
  g.strokeStyle='rgba(50,24,20,.45)';g.lineWidth=4;line(-2);g.stroke();g.strokeStyle='rgba(255,214,160,.6)';g.lineWidth=1.4;line(-10);g.stroke();
  const RL=seeded(k*31+7);if(RL()<.5){const wy=top-RL()*TH,y=top-wy,x=cx2(wy)-18;if(y>20&&y<TH-20){g.strokeStyle='rgba(50,20,40,.45)';g.lineWidth=6;g.beginPath();g.moveTo(x,y);g.lineTo(x+30,y+24);g.stroke();
    g.fillStyle='#f2ece0';g.beginPath();g.arc(x,y,6.5,0,TAU);g.fill();g.strokeStyle='#b8402e';g.lineWidth=2;g.beginPath();g.arc(x,y,4.4,0,TAU);g.stroke();g.fillStyle='#ffe8a8';g.beginPath();g.arc(x,y,2,0,TAU);g.fill();}}
  const RS=seeded(k*53+3);for(let i=0;i<3;i++){const ok=RS()<.6,wy=top-RS()*TH,y=top-wy,xs=RS(),r=6+RS()*10;if(!ok||y<20||y>TH-20)continue;const x=cx2(wy)+60+xs*(VW-cx2(wy)-80);if(x>VW-20)continue;
    g.fillStyle='rgba(255,240,230,.35)';g.beginPath();g.arc(x,y,r*1.6,0,TAU);g.fill();g.fillStyle='rgba(40,20,40,.35)';g.beginPath();g.ellipse(x+r*.9,y+r*.8,r*1.1,r*.7,.6,0,TAU);g.fill();
    g.fillStyle=rg(g,x,y,0,r,['#d49a6a','#6e4a3a','#3a2828'],-r*.4,-r*.4);g.beginPath();g.arc(x,y,r,0,TAU);g.fill();}
  return c;}
function BG2(){const o={speed:60,shOff:[40,52],shA:.26,birdCol:'#fbe6d4'};let sc=0,decals=[];
  const tl=Tiles(512,genCoast),cl=CloudLayer('dusk',90,250,3.4,o.shOff,.22,.9,.28),gl=Glints(110,VW*.15,-20,'255,230,190',1),birds=Birds();
  const sea=ctx.createLinearGradient(0,0,VW,VH);sea.addColorStop(0,'#e09a6c');sea.addColorStop(.45,'#8e5c7a');sea.addColorStop(1,'#2c3462');
  const sun=ctx.createRadialGradient(VW*.12,-30,0,VW*.12,-30,560);sun.addColorStop(0,'rgba(255,214,160,.45)');sun.addColorStop(1,'rgba(255,190,150,0)');
  const rays=mkRays(VW*.08,-60,'255,210,160',.6,1.25,.2),gr=ctx.createLinearGradient(0,0,VW,VH);gr.addColorStop(0,'rgba(255,170,110,.6)');gr.addColorStop(.5,'rgba(128,128,128,0)');gr.addColorStop(1,'rgba(70,40,120,.55)');
  o.coast=sy=>cx2(sc+VH-sy);o.decal=(x,y)=>{if(x<o.coast(y)-6)decals.push({x,y});};
  o.update=dt=>{sc+=o.speed*dt;for(const d of decals)d.y+=o.speed*dt;decals=decals.filter(d=>d.y<VH+30);gl.update(dt,o.speed);cl.update(dt);birds.update(dt);tl.idle();};
  o.under=()=>{water(sea,sc);gl.draw();tl.draw(sc);
    for(const [off,al,lw,amp,f] of [[12,.62,2,3,2.2],[26,.3,1.5,6,1.6],[42,.15,1.2,8,1.1]]){ctx.strokeStyle=`rgba(255,242,228,${al})`;ctx.lineWidth=lw;ctx.beginPath();
      for(let y=-10;y<=VH+10;y+=6){const wy=sc+VH-y,x=cx2(wy)+off+amp*Math.sin(time*f+wy*.045);y===-10?ctx.moveTo(x,y):ctx.lineTo(x,y);}ctx.stroke();}
    for(const d of decals)blit(SPR.scorch,d.x,d.y);
    ctx.fillStyle=sun;ctx.fillRect(0,0,VW,VH);cl.shadows();birds.draw(o.birdCol,'rgba(40,16,40,.22)');cl.low();};
  o.over=()=>{cl.high();ctx.globalAlpha=.7+.3*Math.sin(time*.35);ctx.drawImage(rays,0,0,VW,VH);ctx.globalAlpha=1;grade(gr);};
  return o;}

/* ============ stage 3: moonlit cloud sea ============ */
function genCloudTile(k,layer){const TH=512,[c,g]=canvas(VW,TH,TQ),top=(k+1)*TH,n=layer?6:30,r0=layer?60:38,r1=layer?110:86,m=layer?10:6;
  const ps=[];for(const kk of [k-1,k,k+1]){const R=seeded(kk*101+layer*7+1);for(let i=0;i<n;i++){const wy=(kk+1)*TH-R()*TH,x=R()*(VW+120)-60,r=r0+R()*(r1-r0),sub=[];
    for(let j=0;j<m;j++){const a=R()*TAU,d=Math.sqrt(R())*r*.75;sub.push([x+Math.cos(a)*d,top-wy+Math.sin(a)*d*.6,r*(.32+R()*.3)]);}
    for(const p of sub)if(p[1]>-p[2]*1.4&&p[1]<TH+p[2]*1.4)ps.push(p);}}
  const P=layer?CPAL.night:['rgba(6,10,26,.75)','rgba(6,10,26,0)','rgba(104,120,164,.95)','rgba(60,74,114,.8)','rgba(44,56,92,0)','rgba(190,206,240,.45)','rgba(190,206,240,0)'];
  puffs(g,ps,P);return c;}
function BG3(){const o={speed:75,shOff:[24,34],shA:.2,birdCol:'#c8d2ea'};let s0=0,s1=0,s2=0,bolt={t:0,x:0,y:0,r:0},nb=3;
  const A=Tiles(512,k=>genCloudTile(k,0)),B=Tiles(512,k=>genCloudTile(k,1)),cl=CloudLayer('night',0,240,999,o.shOff,0,0,.24);
  const ground=tile(512,g=>{g.fillStyle='#0a0f1e';g.fillRect(0,0,512,512);for(let i=0;i<40;i++){const x=Math.random()*512,y=Math.random()*512,r=rnd(30,90);g.fillStyle=rg(g,x,y,0,r,['rgba(30,46,62,.6)','rgba(30,46,62,0)']);g.fillRect(x-r,y-r,2*r,2*r);}
    for(let c=0;c<10;c++){const cx=Math.random()*472+20,cy=Math.random()*472+20,n=10+(Math.random()*30|0);for(let i=0;i<n;i++){const x=cx+rnd(-28,28),y=cy+rnd(-18,18);g.fillStyle=rg(g,x,y,0,5,['rgba(255,206,130,.95)','rgba(255,170,90,0)']);g.fillRect(x-5,y-5,10,10);}}});
  const moon=ctx.createRadialGradient(VW*.12,-20,0,VW*.12,-20,620);moon.addColorStop(0,'rgba(220,232,255,.3)');moon.addColorStop(1,'rgba(200,214,250,0)');
  const rays=mkRays(VW*.06,-60,'200,216,255',.65,1.2,.12),gr=ctx.createLinearGradient(0,0,VW,VH);gr.addColorStop(0,'rgba(200,215,255,.45)');gr.addColorStop(.5,'rgba(128,128,128,0)');gr.addColorStop(1,'rgba(8,12,40,.6)');
  o.update=dt=>{s0+=30*dt;s1+=o.speed*dt;s2+=125*dt;cl.update(dt);A.idle();B.idle();bolt.t-=dt;nb-=dt;if(nb<=0){bolt={t:.55,x:rnd(40,VW-40),y:rnd(80,VH-140),r:rnd(90,160)};nb=rnd(4,9);}};
  o.under=()=>{ctx.fillStyle='#0a0f1e';ctx.fillRect(0,0,VW,VH);ctx.save();ctx.translate(0,s0%512);ctx.fillStyle=ground;ctx.fillRect(0,-512,VW,VH+512);ctx.restore();
    A.draw(s1);
    if(bolt.t>0){const f=bolt.t>.4?1:bolt.t>.3?.2:bolt.t>.2?.8:bolt.t/.2*.5;ctx.fillStyle=rg(ctx,bolt.x,bolt.y,0,bolt.r,[`rgba(214,226,255,${.55*f})`,'rgba(180,200,255,0)']);ctx.fillRect(bolt.x-bolt.r,bolt.y-bolt.r,bolt.r*2,bolt.r*2);}
    ctx.fillStyle=moon;ctx.fillRect(0,0,VW,VH);B.draw(s2);};
  o.over=()=>{cl.high();ctx.globalAlpha=.6+.3*Math.sin(time*.3);ctx.drawImage(rays,0,0,VW,VH);ctx.globalAlpha=1;grade(gr);};
  return o;}
function makeBG(n){return n===0?BG1():n===1?BG2():BG3();}
const vign=mk(VW,VH,g=>{g.fillStyle=rg(g,0,0,VH*.35,VH*.72,['rgba(4,10,18,0)','rgba(4,10,18,.45)']);g.fillRect(-VW/2,-VH/2,VW,VH);},0,1);
