// 代表的な広告・追跡の接続先。自作の短い一覧で、EasyList等の網羅的なリストではない。
const list = {
  広告: 'doubleclick.net googlesyndication.com googleadservices.com adservice.google.com 2mdn.net adnxs.com rubiconproject.com pubmatic.com openx.net criteo.com criteo.net taboola.com outbrain.com amazon-adsystem.com adsrvr.org casalemedia.com smartadserver.com advertising.com yieldmo.com teads.tv sharethrough.com indexww.com 3lift.com bidswitch.net media.net gumgum.com i-mobile.co.jp microad.jp microad.net impact-ad.jp fluct.jp adingo.jp genieesspv.jp gssprt.jp ad-stir.com nend.net zucks.net popin.cc logly.co.jp yads.yjtag.jp yads.c.yimg.jp socdm.com deqwas.net ads-twitter.com ads.linkedin.com propellerads.com revcontent.com mgid.com zemanta.com undertone.com contextweb.com lijit.com sonobi.com',
  計測: 'google-analytics.com googletagmanager.com analytics.google.com scorecardresearch.com quantserve.com quantcount.com chartbeat.com chartbeat.net hotjar.com hotjar.io mixpanel.com segment.io segment.com amplitude.com fullstory.com mouseflow.com crazyegg.com clarity.ms newrelic.com nr-data.net heapanalytics.com kissmetrics.io mc.yandex.ru statcounter.com optimizely.com parsely.com userlocal.jp ptengine.jp ptengine.com karte.io moatads.com doubleverify.com adsafeprotected.com',
  追跡: 'connect.facebook.net facebook.com/tr bluekai.com demdex.net everesttech.net krxd.net rlcdn.com agkn.com crwdcntrl.net tapad.com id5-sync.com liadm.com bounceexchange.com exelator.com eyeota.net mathtag.com adsymptotic.com bat.bing.com analytics.tiktok.com analytics.twitter.com px.ads.linkedin.com snap.licdn.com ct.pinterest.com branch.io appsflyer.com adjust.com kochava.com treasuredata.com im-apps.net',
};
const hosts = new Map(), paths = [];
for (const [cat, s] of Object.entries(list)) for (const e of s.split(' ')) e.includes('/') ? paths.push([e, cat]) : hosts.set(e, cat);
exports.size = hosts.size + paths.length;
exports.match = url => {
  const h = url.hostname; let p = h;
  for (;;) { if (hosts.has(p)) return hosts.get(p); const i = p.indexOf('.'); if (i < 0) break; p = p.slice(i + 1); }
  for (const [e, c] of paths) { const [d, q] = e.split('/'); if ((h === d || h.endsWith('.' + d)) && (url.pathname === '/' + q || url.pathname.startsWith('/' + q + '/'))) return c; }
  return null;
};
// アドレスに付く追跡用の引数
const PARAMS = /^(utm_\w+|fbclid|gclid|dclid|gbraid|wbraid|msclkid|yclid|twclid|ttclid|igshid|mc_eid|_hsenc|_hsmi|mkt_tok|vero_id|oly_enc_id|oly_anon_id)$/i;
exports.clean = href => { const u = new URL(href); const bad = [...u.searchParams.keys()].filter(k => PARAMS.test(k)); if (!bad.length) return null; bad.forEach(k => u.searchParams.delete(k)); return u.href; };
