// 線画アイコン（24x24、線幅1.6で統一）
const ICONS = {
  search: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4 4"/>',
  mail: '<rect x="4" y="6" width="16" height="12" rx="1.5"/><path d="m4.5 7.5 7.5 6 7.5-6"/>',
  calendar: '<rect x="4.5" y="6" width="15" height="13.5" rx="1.5"/><path d="M4.5 10h15M8.5 3.8V7M15.5 3.8V7"/>',
  pin: '<path d="M12 20.5c4-4.4 6-7.7 6-10.300a6 6 0 0 0-12 0c0 2.6 2 5.9 6 10.300Z"/><circle cx="12" cy="10" r="2.1"/>',
  doc: '<path d="M6.5 3.800h7l4 4v12.400h-11Z"/><path d="M13.5 3.800v4h4M9.3 12h5.400M9.3 15.500h5.4"/>',
  cap: '<path d="M2.8 9.8 12 5.500l9.2 4.300L12 14.100Z"/><path d="M7 12v4.300c2.8 2 7.2 2 10 0V12M21.2 9.800v5"/>',
  book: '<path d="M12 7c-2-1.4-5-1.8-8-1.500V18c3-.3 6 .1 8 1.5 2-1.4 5-1.8 8-1.500V5.500C17 5.2 14 5.6 12 7Zm0 0v12.5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  window: '<rect x="4" y="5" width="16" height="14" rx="1.5"/><path d="M4 9.500h16"/>',
  bookmark: '<path d="M7 4h10v16l-5-4-5 4Z"/>',
  clock: '<circle cx="12" cy="12" r="8"/><path d="M12 7.500V12l3 2"/>',
  key: '<circle cx="8" cy="15.5" r="4"/><path d="M11 12.7 19 4.700M16 7.700l2.7 2.7"/>',
  gear: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  menu: '<path d="M5 8h14M5 12h14M5 16h14"/>',
  close: '<path d="m7 7 10 10M17 7 7 17"/>',
  back: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
  forward: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  reload: '<path d="M19 12a7 7 0 1 1-2-5l2 2M19 4.500V9h-4.5"/>',
  shield: '<path d="M12 3.5 19 6v5.500c0 4.3-2.9 7.4-7 9-4.1-1.6-7-4.7-7-9V6Z"/>',
  lock: '<rect x="6" y="11" width="12" height="8.5" rx="1.5"/><path d="M8.5 11V8a3.5 3.5 0 0 1 7 0v3"/>',
  open: '<path d="M8 8h8v8M16 8 7 17"/>',
  moon: '<path d="M18.5 14.500A7.5 7.5 0 0 1 9.5 5.500a7.5 7.5 0 1 0 9 9Z"/>',
  layers: '<path d="m12 4 8.5 4.500L12 13 3.5 8.500Z"/><path d="M3.5 12.5 12 17l8.5-4.500M3.5 16.2 12 20.700l8.5-4.5"/>',
  trash: '<path d="M5 7h14M9.5 7V4.500h5V7M7 7l.8 12.500h8.400L17 7"/>',
  copy: '<rect x="8.5" y="8.5" width="11" height="11" rx="1.5"/><path d="M15.5 8.500v-4h-11v11h4"/>',
  puzzle: '<path d="M9.5 5.500a2 2 0 1 1 4 0V7H18v4.500h-1.500a2 2 0 1 0 0 4H18V20H5v-4.500h1.500a2 2 0 1 0 0-4H5V7h4.500Z"/>',
  sync: '<path d="M19 10.500A7.2 7.2 0 0 0 6 7.700L4.5 9.500M4.5 5v4.500H9M5 13.500a7.2 7.2 0 0 0 13 2.800l1.5-1.800M19.5 19v-4.500H15"/>',
  eye: '<path d="M3 12c2.5-4 5.5-6 9-6s6.5 2 9 6c-2.5 4-5.5 6-9 6s-6.5-2-9-6Z"/><circle cx="12" cy="12" r="2.5"/>',
};
const icon = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n] || ''}</svg>`;
// ロゴ: 地面に沈む日。縞は抜き
const logo = `<svg class="logo" viewBox="0 0 114 114" aria-hidden="true"><mask id="lm"><rect width="114" height="114" fill="#fff"/><path d="M0 66h114v7H0zM0 82h114v7H0zM0 97h114v6.500H0z" fill="#000"/><path d="M0 60h9v14H0zM105 60h9v14h-9zM0 78h14v14H0zM100 78h14v14h-14zM0 93h27v14H0zM87 93h27v14H87z" fill="#fff"/></mask><circle cx="57" cy="57" r="57" fill="currentColor" mask="url(#lm)"/></svg>`;
