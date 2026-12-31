// 単語帳と読み上げ。「毎日」の中に入る
// 読み上げ: 文章を外へ送らないよう、端末の中の声だけを使う
const Say = (() => {
  let me = null; const voices = () => typeof speechSynthesis === 'undefined' ? [] : speechSynthesis.getVoices().filter(v => v.localService); voices();
  const stop = () => { if (!me) return; const f = me.end; me = null; speechSynthesis.cancel(); f?.(); };
  function talk(text, end) {
    stop(); const ja = /[\u3040-\u30ff\u4e00-\u9fff]/.test(text), v = voices().find(x => x.lang.replace('_', '-').startsWith(ja ? 'ja' : 'en')), bits = text.match(/[^。！？.!?\n]{1,180}[。！？.!?\n]*/g) || []; if (!v || !bits.length) return false;
    const my = me = { end }, next = i => { if (me !== my) return; if (i >= bits.length) return stop(); const u = new SpeechSynthesisUtterance(bits[i]); u.voice = v; u.lang = v.lang; u.onend = () => next(i + 1); u.onerror = () => { if (me === my) stop(); }; speechSynthesis.speak(u); }; next(0); return true;
  }
  return { talk, stop, get on() { return !!me; } };
})();
const Cards = (() => {
  // 覚えた回数だけ間をあける。まちがえたら最初に戻す
  const GAP = [0, 1, 3, 7, 16, 35], TONE = ['#D9B98A', '#C49045', '#B4552F', '#8A4A38', '#5B4638', '#2F4F55'];
  const answer = (c, ok, today, shift) => { c.b = ok ? Math.min(5, c.b + 1) : 0; c.due = shift(today, GAP[c.b]); return c; }, due = (d, today) => d.c.filter(c => c.due <= today);
  // 1行に1枚。タブ、カンマ、「：」のどれかで表と裏を分ける
  const parse = t => t.split(/\r?\n/).map(l => /^\s*(\S.*?)\s*(?:\t|,|，|、|：|:|=)\s*(\S.*?)\s*$/.exec(l)).filter(Boolean).slice(0, 1000).map(m => ({ q: m[1].slice(0, 200), a: m[2].slice(0, 400) }));
  let now = '', queue = [], open = false, total = 0, bulk = false, sideways = false; const esc = Daily.esc;
  const deck = () => Daily.data().decks.find(d => d.id === now), fresh = (q, a) => ({ id: Daily.uid(), q, a, b: 0, due: Daily.key() });
  const bar = d => { const n = GAP.map((_, i) => d.c.filter(c => c.b === i).length); return `<div class="cbar" aria-hidden="true">${n.map((x, i) => x ? `<i style="flex:${x};background:${TONE[i]}"></i>` : '').join('')}</div>`; };
  function html() {
    const d = deck(), t = Daily.key();
    if (!d) return `<p>表と裏のある札で覚えます。覚えた札ほど、間をあけて出ます。</p><form class="fren tform" data-dlform="deck"><input class="in1 sfield" id="dl-d" aria-label="単語帳の名前" placeholder="英語、歴史など" maxlength="40" autocomplete="off"><button class="btn">作る</button></form>${Daily.data().decks.map(x => { const n = due(x, t).length; return `<button class="deck" data-dl="deck:${x.id}"><span><b>${esc(x.name)}</b><small>${x.c.length}枚${n ? `　きょうは${n}枚` : x.c.length ? '　きょうの分は終わり' : ''}</small></span>${icon('forward')}${bar(x)}</button>`; }).join('')}`;
    const c = queue.length && d.c.find(x => x.id === queue[0]);
    if (c) return `<div class="chead"><button class="btn q" data-dl="cend">${icon('back')}終える</button><span>のこり${queue.length}枚</span></div><div class="cprog"><i style="width:${100 * (1 - queue.length / total)}%"></i></div><button class="flip${open ? ' on' : ''}" data-dl="flip" aria-label="${open ? '表に戻す' : '裏を見る'}"><span class="fr" ${open ? 'aria-hidden="true"' : ''}><em>${esc(c.q)}</em><small>押すと裏が見えます</small></span><span class="bk" ${open ? '' : 'aria-hidden="true"'}><small>${esc(c.q)}</small><em>${esc(c.a)}</em></span></button><div class="cans">${open ? '<button class="btn q" data-dl="cno">まだ</button><button class="btn" data-dl="cyes">覚えていた</button>' : `<button class="btn q" data-dl="csay">${icon('sound')}読む</button>`}</div>`;
    const n = due(d, t).length;
    return `<div class="chead"><button class="btn q" data-dl="deck:">${icon('back')}一覧</button><button class="ib more" data-dl="deldeck:${d.id}" aria-label="この単語帳を消す">${icon('trash')}</button></div><h3 class="cname">${esc(d.name)}</h3>${d.c.length ? `${bar(d)}<div class="acts btns">${n ? `<button class="btn" data-dl="study">きょうの${n}枚を始める</button>` : ''}<button class="btn q" data-dl="study:all">${n ? '全部を通す' : '全部をもう一度'}</button></div>` : ''}
      <form class="cform" data-dlform="card">${bulk ? '<textarea class="in1" id="dl-b" rows="5" aria-label="まとめて入れる" placeholder="apple, りんご&#10;river, 川"></textarea><p>1行に1枚。表と裏のあいだに、カンマかタブを入れます。</p>' : '<input class="in1" id="dl-q" aria-label="表" placeholder="表（apple）" maxlength="200" autocomplete="off" autocapitalize="none"><input class="in1" id="dl-a" aria-label="裏" placeholder="裏（りんご）" maxlength="400" autocomplete="off">'}<div class="acts btns"><button class="btn">${bulk ? 'まとめて足す' : '足す'}</button><button type="button" class="btn q" data-dl="cbulk">${bulk ? '1枚ずつ入れる' : 'まとめて入れる'}</button></div></form>
      ${[...d.c].reverse().slice(0, 300).map(x => `<div class="row crow"><i style="background:${TONE[x.b]}"></i><div><b>${esc(x.q)}</b><small>${esc(x.a)}</small></div><button class="ib more" data-dl="delcard:${x.id}" aria-label="${esc(x.q)}を消す">${icon('trash')}</button></div>`).join('')}`;
  }
  const next = ok => { const d = deck(), c = d?.c.find(x => x.id === queue[0]); Say.stop(); queue.shift(); open = false; if (!c) return; answer(c, ok, Daily.key(), Daily.shift); if (!ok) queue.push(c.id); Daily.save(); if (!queue.length) Daily.toast('おつかれさまでした。ぜんぶ終わりました'); };
  let sure = '';
  Daily.add('cards', ['単語帳', html], {
    deck: id => { now = id; queue = []; bulk = false; }, study: all => { const d = deck(); queue = (all ? d.c : due(d, Daily.key())).map(c => c.id); for (let i = queue.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [queue[i], queue[j]] = [queue[j], queue[i]]; } total = queue.length; open = false; },
    // めくる動きを見せるため、描き直さずに向きだけ変える
    flip: () => { open = !open; const f = document.querySelector('.flip'); f.classList.toggle('on', open); f.setAttribute('aria-label', open ? '表に戻す' : '裏を見る'); f.querySelector('.fr').ariaHidden = String(open); f.querySelector('.bk').ariaHidden = String(!open); document.querySelector('.cans').innerHTML = open ? '<button class="btn q" data-dl="cno">まだ</button><button class="btn" data-dl="cyes">覚えていた</button>' : `<button class="btn q" data-dl="csay">${icon('sound')}読む</button>`; return 1; },
    cno: () => next(false), cyes: () => next(true), cend: () => { queue = []; Say.stop(); }, cbulk: () => { bulk = !bulk; },
    csay: () => { const c = deck()?.c.find(x => x.id === queue[0]); if (c && !Say.talk(c.q)) Daily.toast('この端末に、使える読み上げの声がありません'); return 1; },
    delcard: id => { const d = deck(); d.c = d.c.filter(c => c.id !== id); Daily.save(); }, deldeck: id => { if (sure !== id) { sure = id; setTimeout(() => { sure = ''; }, 4000); Daily.toast('もう一度押すと、札ごと消えます'); return; } sure = ''; Daily.data().decks = Daily.data().decks.filter(d => d.id !== id); now = ''; Daily.save(); Daily.toast('消しました'); },
  }, {
    deck: () => { const s = document.getElementById('dl-d').value.trim(); if (!s) return; if (Daily.data().decks.some(d => d.name === s)) return Daily.toast('同じ名前の単語帳が、もうあります'); const d = { id: Daily.uid(), name: s, c: [] }; Daily.data().decks.push(d); now = d.id; Daily.save(); Daily.draw(); },
    card: () => { const d = deck(), l = bulk ? parse(document.getElementById('dl-b').value) : [{ q: document.getElementById('dl-q').value.trim(), a: document.getElementById('dl-a').value.trim() }].filter(x => x.q && x.a); if (!l.length) return Daily.toast(bulk ? '表と裏に分けられる行がありませんでした' : '表と裏の両方を入れてください'); const have = new Set(d.c.map(c => c.q + '\n' + c.a)), more = l.filter(x => !have.has(x.q + '\n' + x.a) && have.add(x.q + '\n' + x.a)); d.c.push(...more.map(x => fresh(x.q, x.a))); Daily.save(); Daily.draw(); Daily.toast(`${more.length}枚足しました`); setTimeout(() => document.getElementById('dl-q')?.focus(), 80); },
  });
  return { answer, due, parse, GAP, go: id => { now = id; queue = []; } };
})();
if (typeof module !== 'undefined') module.exports = { Cards };
