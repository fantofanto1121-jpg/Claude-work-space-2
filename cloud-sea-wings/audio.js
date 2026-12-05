'use strict';
/* procedural music and sound effects */
const Snd=(()=>{
  let AC=null,sfxBus,musBus,echo,nbuf,sfxOn=true,musOn=true,cur=null,curName=null,songGain=null,step=0,nextT=0,want=null,budget=0;
  const mtof=m=>440*Math.pow(2,(m-69)/12);
  const SONGS={
    title:{bpm:84,ch:[[60,64,67,71],[65,69,72,76],[57,60,64,67],[62,65,69,72]],bs:[36,41,45,38],bp:'x.......x.......',arp:'0.2.1.3.2.1.3.2.',k:'',sn:'',hh:'',pad:1,
      mel:'76 . . 74 72 . . . 77 . 76 . 72 . . . 76 . . 79 77 76 74 . 74 . . . . . . .'},
    s1:{bpm:120,ch:[[62,66,69],[61,64,69],[62,66,71],[62,67,71]],bs:[38,45,47,43],bp:'x..x..x.x..x..o.',arp:'0120120120120121',k:'x.......x.......',sn:'....x.......x...',hh:'..x...x...x...x.',pad:1,
      mel:'74 . 76 78 . 76 74 . 73 . 74 76 . . 69 . 71 . 73 74 . 76 78 . 79 . 78 76 . 74 73 .'},
    s2:{bpm:108,ch:[[57,60,64],[57,60,65],[55,60,64],[55,59,62]],bs:[45,41,48,43],bp:'x.....x...x.....',arp:'0.1.2.1.0.1.2.3.',k:'x.......x..x....',sn:'....x.......x...',hh:'x.x.x.x.x.x.x.x.',pad:1,
      mel:'72 . . 71 69 . 67 . 69 . . . 65 . 64 . 67 . 69 72 . 71 69 . 71 . . . 67 . . .'},
    s3:{bpm:132,ch:[[59,64,67],[60,64,67],[62,66,69],[59,63,66]],bs:[40,36,38,35],bp:'x.x.x.x.x.x.x.xo',arp:'0121012101210123',k:'x...x...x...x...',sn:'....x.......x...',hh:'.x.x.x.x.x.x.x.x',pad:1,
      mel:'76 . 79 . 78 76 74 . 76 . . 72 . 71 72 . 74 . 78 . 76 74 73 . 75 . . 71 . 75 78 .'},
    boss:{bpm:150,ch:[[62,65,69],[58,62,65],[60,64,67],[61,64,69]],bs:[38,46,36,45],bp:'x.xox.xox.xox.xo',arp:'0120120120120120',k:'x..x..x.x..x..x.',sn:'....x.......x..x',hh:'xxxxxxxxxxxxxxxx',pad:1,
      mel:'74 . 74 77 . 76 74 . 74 . 70 . 72 . 74 . 72 . 72 76 . 74 72 . 73 . 76 . 81 . 79 .'}};
  for(const k in SONGS)SONGS[k].m=SONGS[k].mel.split(' ');
  function init(){if(AC){if(AC.state==='suspended')AC.resume();return;}
    try{AC=new(window.AudioContext||window.webkitAudioContext)();}catch(e){AC=null;return;}
    const comp=AC.createDynamicsCompressor();comp.threshold.value=-16;comp.ratio.value=4;comp.connect(AC.destination);
    const master=AC.createGain();master.gain.value=.7;master.connect(comp);
    sfxBus=AC.createGain();sfxBus.gain.value=sfxOn?.5:0;sfxBus.connect(master);
    musBus=AC.createGain();musBus.gain.value=musOn?.4:0;musBus.connect(master);
    echo=AC.createDelay(1);echo.delayTime.value=.33;const fb=AC.createGain();fb.gain.value=.3;const lp=AC.createBiquadFilter();lp.type='lowpass';lp.frequency.value=2200;const wet=AC.createGain();wet.gain.value=.25;
    echo.connect(lp);lp.connect(fb);fb.connect(echo);lp.connect(wet);wet.connect(musBus);
    nbuf=AC.createBuffer(1,AC.sampleRate,AC.sampleRate);const d=nbuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
    setInterval(tick,25);if(want){const w=want;want=null;music(w);}}
  function osc(type,f,t,dur,v,dest,o){o=o||{};const g=AC.createGain(),os=AC.createOscillator();os.type=type;os.frequency.setValueAtTime(f,t);if(o.det)os.detune.value=o.det;
    if(o.sl)os.frequency.exponentialRampToValueAtTime(Math.max(20,f*o.sl),t+dur);let n=os;if(o.lp){const fl=AC.createBiquadFilter();fl.type='lowpass';fl.frequency.value=o.lp;os.connect(fl);n=fl;}
    const a=o.a||.005;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+a);g.gain.exponentialRampToValueAtTime(.0001,t+dur);n.connect(g);g.connect(dest);if(o.send)g.connect(echo);os.start(t);os.stop(t+dur+.05);}
  function nz(t,dur,v,dest,type,f,q){const s=AC.createBufferSource(),fl=AC.createBiquadFilter(),g=AC.createGain();s.buffer=nbuf;s.loop=true;fl.type=type;fl.frequency.setValueAtTime(f,t);if(q)fl.Q.value=q;
    if(type==='lowpass')fl.frequency.exponentialRampToValueAtTime(Math.max(60,f*.2),t+dur);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0001,t+dur);s.connect(fl).connect(g).connect(dest);s.start(t,Math.random()*.5);s.stop(t+dur+.02);}
  function schedStep(s,t,c,dest){const spb=60/c.bpm/4,bar=Math.floor(s/16)%c.ch.length,st=s%16,ch=c.ch[bar];
    if(st===0&&c.pad)for(const n of ch)for(const det of [-8,8])osc('sawtooth',mtof(n),t,spb*16,.018,dest,{a:.35,det,lp:1100});
    const b=c.bp[st];if(b==='x'||b==='o')osc('triangle',mtof(c.bs[bar]+(b==='o'?12:0)),t,spb*1.8,.22,dest,{lp:900});
    const ar=c.arp[st];if(ar&&ar!=='.'){const i=+ar,n=ch[i%ch.length]+12*Math.floor(i/ch.length)+12;osc('square',mtof(n),t,spb*.9,.03,dest,{lp:2200,send:1});}
    if(c.k[st]==='x')osc('sine',140,t,.2,.5,dest,{sl:.3});
    if(c.sn[st]==='x'){nz(t,.14,.22,dest,'bandpass',1900,.8);osc('triangle',190,t,.08,.12,dest);}
    if(c.hh[st]==='x')nz(t,.035,.07,dest,'highpass',7000);
    if(st%2===0){const idx=(bar*8+st/2)%c.m.length,tok=c.m[idx];if(tok!=='.'){let len=1;while(len<4&&c.m[(idx+len)%c.m.length]==='.')len++;
      const f=mtof(+tok),d=spb*2*len*.95;osc('square',f,t,d,.045,dest,{a:.02,lp:2600,send:1});osc('triangle',f*2,t,d,.02,dest,{a:.02});}}}
  function tick(){if(!AC||!cur)return;const spb=60/cur.bpm/4;if(nextT<AC.currentTime-.2)nextT=AC.currentTime+.05;
    while(nextT<AC.currentTime+.15){schedStep(step,nextT,cur,songGain);nextT+=spb;step++;}}
  function music(name){if(!AC){want=name;return;}if(curName===name)return;curName=name;
    if(songGain){const g=songGain;g.gain.setTargetAtTime(0,AC.currentTime,.15);setTimeout(()=>g.disconnect(),1500);}
    songGain=AC.createGain();songGain.gain.value=1;songGain.connect(musBus);
    if(name==='clear'){cur=null;const t=AC.currentTime+.05,seq=[[74,0],[78,.14],[81,.28],[86,.42],[85,.7],[86,.84]];for(const [n,d] of seq)osc('square',mtof(n),t+d,d>.6?.9:.3,.06,songGain,{lp:2600,send:1});
      for(const n of [62,66,69,74])osc('sawtooth',mtof(n),t+.42,1.6,.02,songGain,{a:.1,lp:1400});return;}
    if(name==='over'){cur=null;const t=AC.currentTime+.05;[[69,0],[65,.3],[62,.6],[57,.9]].forEach(([n,d])=>osc('triangle',mtof(n),t+d,.6,.12,songGain,{lp:1500,send:1}));return;}
    cur=SONGS[name]||null;step=0;nextT=AC.currentTime+.08;}
  const now=()=>AC.currentTime;
  const ok=()=>AC&&sfxOn;
  const sfx={
    shot(){if(!ok())return;osc('triangle',1400,now(),.035,.05,sfxBus,{sl:.5});},
    pop(){if(!ok()||budget++>3)return;const t=now();nz(t,.3,.5,sfxBus,'lowpass',1800);osc('sine',160,t,.2,.3,sfxBus,{sl:.3});},
    big(){if(!ok())return;const t=now();nz(t,1.5,.8,sfxBus,'lowpass',700);osc('sine',70,t,1.1,.6,sfxBus,{sl:.4});},
    die(){if(!ok())return;const t=now();nz(t,1,.6,sfxBus,'lowpass',900);osc('sawtooth',300,t,.8,.08,sfxBus,{sl:.2});},
    bomb(){if(!ok())return;const t=now();nz(t,1.6,.6,sfxBus,'lowpass',500);osc('sine',55,t,1.3,.6,sfxBus,{sl:.5});},
    graze(){if(!ok()||budget++>6)return;osc('sine',2600,now(),.025,.05,sfxBus);},
    item(){if(!ok()||budget++>6)return;osc('sine',1760+Math.random()*200,now(),.05,.035,sfxBus);},
    power(){if(!ok())return;const t=now();osc('square',660,t,.09,.05,sfxBus);osc('square',990,t+.07,.12,.05,sfxBus);},
    ext(){if(!ok())return;const t=now();[74,78,81,86].forEach((n,i)=>osc('square',mtof(n),t+i*.08,.15,.06,sfxBus));},
    warn(){if(!ok())return;const t=now();for(const d of [0,.45])osc('square',440,t+d,.35,.06,sfxBus,{lp:1800});osc('square',330,t+.9,.6,.06,sfxBus,{lp:1800});},
    charge(){if(!ok())return;osc('sawtooth',180,now(),1,.05,sfxBus,{sl:4,lp:1600,a:.3});},
    part(){if(!ok())return;const t=now();nz(t,.6,.6,sfxBus,'lowpass',1200);osc('square',220,t,.25,.06,sfxBus,{sl:.5});},
    tick(){if(!ok())return;osc('triangle',900,now(),.04,.08,sfxBus);},
    sel(){if(!ok())return;osc('triangle',660,now(),.12,.1,sfxBus,{sl:2});}};
  return{init,music,sfx,frame(){budget=0;},
    setMus(v){musOn=v;if(AC)musBus.gain.setTargetAtTime(v?.4:0,AC.currentTime,.05);},
    setSfx(v){sfxOn=v;if(AC)sfxBus.gain.setTargetAtTime(v?.5:0,AC.currentTime,.05);}};})();
