// クリエイティブのインベントリを種類ごとのタブに分ける
// 上のタブ：建築ブロック・色付きブロック・自然ブロック・機能的ブロック・レッドストーン・検索
// 下のタブ：道具と実用品・戦闘・食べ物と飲み物・材料・スポーンエッグ・持ち物（サバイバルと同じ画面）
// 種類はアイテムの性質（道具・防具・食べ物など）と、ブロックの種類・名前から自動で決める
(function (G) {
  'use strict';
  var WG = G.WG = G.WG || {};
  var ITEMS = WG.ITEMS, Game = WG.Game;
  function blockOf(it) { return it && it.block >= 0 ? WG.BLOCKS[it.block] : null; }
  var COLORS = /^(WHITE|ORANGE|MAGENTA|LIGHT_BLUE|YELLOW|LIME|PINK|GRAY|LIGHT_GRAY|CYAN|PURPLE|BLUE|BROWN|GREEN|RED|BLACK)_/;
  var NATURAL = /^(DRIED_GHAST|LEAF_LITTER|WILDFLOWERS|BUSH|FIREFLY_BUSH|CACTUS_FLOWER|SHORT_DRY_GRASS|TALL_DRY_GRASS|EYEBLOSSOM_CLOSED|EYEBLOSSOM_OPEN|RESIN_BLOCK|TURTLE_EGG|SNIFFER_EGG|SCULK_CATALYST|SCULK_VEIN|RAW_IRON_BLOCK|RAW_COPPER_BLOCK|RAW_GOLD_BLOCK|GRASS|DIRT|COARSE_DIRT|ROOTED_DIRT|PODZOL|MYCELIUM|SAND|RED_SAND|GRAVEL|CLAY|STONE|DEEPSLATE|ANDESITE|DIORITE|GRANITE|TUFF|CALCITE|BEDROCK|ICE|PACKED_ICE|BLUE_ICE|SNOW|SNOW_BLOCK|POWDER_SNOW|NETHERRACK|SOUL_SAND|SOUL_SOIL|BASALT|BLACKSTONE|END_STONE|OBSIDIAN|CRYING_OBSIDIAN|MOSS_BLOCK|MOSS_CARPET|MUD|MAGMA|GLOWSTONE|CACTUS|SUGAR_CANE|BAMBOO|VINE|LILY_PAD|PUMPKIN|MELON|DRIPSTONE_BLOCK|POINTED_DRIPSTONE|AMETHYST_BLOCK|BUDDING_AMETHYST|AMETHYST_CLUSTER|SCULK|SEA_PICKLE|KELP|SEAGRASS|BEE_NEST|HONEYCOMB_BLOCK|SPONGE|WET_SPONGE|SMOOTH_BASALT|DIRT_PATH|FARMLAND|SHROOMLIGHT|GLOW_LICHEN|HANGING_ROOTS|SPORE_BLOSSOM|AZALEA|FLOWERING_AZALEA|BIG_DRIPLEAF|SMALL_DRIPLEAF|COBWEB|WITHER_ROSE|NETHER_SPROUTS|FROGSPAWN)$|_ORE$|_LOG$|_STEM$|_LEAVES$|_SAPLING$|_PROPAGULE$|_NYLIUM$|_WART_BLOCK$|_FUNGUS$|_ROOTS$|_MUSHROOM$|_MUSHROOM_BLOCK$|_CORAL|ANCIENT_DEBRIS|_SEEDS$|_TULIP$|^(POPPY|DANDELION|ALLIUM|AZURE_BLUET|OXEYE_DAISY|CORNFLOWER|LILY_OF_THE_VALLEY|BLUE_ORCHID|SUNFLOWER|LILAC|ROSE_BUSH|PEONY|FERN|LARGE_FERN|SHORT_GRASS|TALL_GRASS|DEAD_BUSH|TORCHFLOWER|PITCHER_PLANT|PINK_PETALS|SWEET_BERRIES|GLOW_BERRIES|COCOA_BEANS|NETHER_WART|CHORUS_FLOWER|CHORUS_PLANT)$/;
  var FUNCTIONAL = /^(CRAFTING_TABLE|FURNACE|SMOKER|BLAST_FURNACE|CHEST|BARREL|ANVIL|CHIPPED_ANVIL|DAMAGED_ANVIL|ENCHANTING_TABLE|BREWING_STAND|CAULDRON|LECTERN|LOOM|STONECUTTER|GRINDSTONE|SMITHING_TABLE|CARTOGRAPHY_TABLE|FLETCHING_TABLE|COMPOSTER|BEACON|CONDUIT|BELL|LANTERN|SOUL_LANTERN|TORCH|SOUL_TORCH|CAMPFIRE|SOUL_CAMPFIRE|PAINTING|ITEM_FRAME|GLOW_ITEM_FRAME|FLOWER_POT|DECORATED_POT|JUKEBOX|LINKED_CHEST|SHELL_BOX|RESPAWN_ANCHOR|LODESTONE|SCAFFOLDING|LADDER|CHAIN|END_ROD|BOOKSHELF|CHISELED_BOOKSHELF|SPAWNER|COMMAND_BLOCK|BARRIER|LIGHT_15|DRAGON_EGG|ARMOR_STAND|BEEHIVE|VAULT|TRIAL_SPAWNER|CANDLE|HEAVY_CORE|DARK_SKULL|PLAYER_HEAD|ZOMBIE_HEAD|MOSS_HEAD|SKELETON_SKULL|DRAGON_HEAD|HANGING_SIGN|END_CRYSTAL|ENDER_CHEST|SEA_LANTERN|FROGLIGHT|COPPER_BULB|END_PORTAL_FRAME|COPPER_CHEST|SHELF|COPPER_LANTERN|COPPER_TORCH|COPPER_CHAIN|FLETCHING_TABLE)$|_SIGN$|_BANNER$|_BED$|_FROGLIGHT$|_SHELL_BOX$/;
  var REDSTONE = /REDSTONE|PISTON|LEVER|_BUTTON$|PRESSURE_PLATE|REPEATER|COMPARATOR|OBSERVER|DROPPER|DISPENSER|HOPPER|DAYLIGHT|^TNT$|RAIL$|TARGET|NOTE_BLOCK|SCULK_SENSOR|SCULK_SHRIEKER|TRIPWIRE|LIGHTNING_ROD|CRAFTER|TRAPPED_CHEST|^SLIME_BLOCK$|^HONEY_BLOCK$|_MINECART$|^MINECART$/;
  var TOOLS = /BUCKET$|^FLINT_AND_STEEL$|^SHEARS$|COMPASS$|^CLOCK$|MAP$|^FISHING_ROD$|^SPYGLASS$|^BRUSH$|^LEAD$|^NAME_TAG$|^SADDLE$|^HARNESS$|^MUSIC_DISC|^FIREWORK_ROCKET|BOAT$|^BAMBOO_RAFT$|^BUNDLE$|^ELYTRA$|^ENDER_EYE$|^SHADOW_PEARL$|^CARROT_ON_A_STICK$|^WARPED_FUNGUS_ON_A_STICK$|^WRITABLE_BOOK$|^WRITTEN_BOOK$|^GOAT_HORN$|TEMPLATE$|^NETHERITE_UPGRADE$|^TRIM_/;
  var COMBAT = /^(SHIELD|TOTEM_OF_UNDYING|MACE|WIND_CHARGE|ARROW|SPECTRAL_ARROW|TURTLE_HELMET|ELYTRA)$|_ARROW$|HORSE_ARMOR$|^WOLF_ARMOR$|_SPEAR$|_NAUTILUS_ARMOR$/;
  function categoryOf(k) {
    var it = ITEMS[k], b = blockOf(it);
    if (!it) return 'ingredients';
    if (/^SPAWN_EGG_/.test(k)) return 'eggs';
    if (COMBAT.test(k) || (it.tool === 'sword' && it.block < 0) || it.armor != null || it.bow || it.crossbow || it.trident || it.horseArmor) return 'combat';
    if ((it.dur && it.tool && it.block < 0) || TOOLS.test(k) || (it.vehicle && !/MINECART/.test(k))) return 'tools';
    if (it.potion || it.food || it.milk || /STEW$|SOUP$|^CAKE$|^HONEY_BOTTLE$/.test(k)) return 'food';
    if (/_ORE$|MUSHROOM|^RED_SAND$|_TULIP$/.test(k) && NATURAL.test(k)) return 'natural';
    if (REDSTONE.test(k)) return 'redstone';
    if (FUNCTIONAL.test(k)) return 'functional';
    if (COLORS.test(k) || /^(TERRACOTTA|GLASS|TINTED_GLASS|GLASS_PANE|CANDLE)$/.test(k)) return 'colored';
    if (NATURAL.test(k)) return 'natural';
    var placeable = b || it.door || it.stairs || it.slab || it.trapdoor || it.wall || it.fence || it.gate || it.sign;
    if (placeable) {
      var kind = b ? b.kind : '';
      if (/^(plant|crop|cane|waterplant|azalea|bigdrip|lily|cocoa|vine)$/.test(kind)) return 'natural';
      return 'building';
    }
    return 'ingredients';
  }
  WG.creativeCategory = categoryOf;
  var TABS = [
    ['building', '建築ブロック', 'BRICKS'], ['colored', '色付きブロック', 'CYAN_WOOL'], ['natural', '自然ブロック', 'GRASS'], ['functional', '機能的ブロック', 'CRAFTING_TABLE'],
    ['redstone', 'レッドストーン', 'REDSTONE'], ['search', '検索', 'COMPASS'],
    ['tools', '道具と実用品', 'DIAMOND_PICKAXE'], ['combat', '戦闘', 'DIAMOND_SWORD'], ['food', '食べ物と飲み物', 'GOLDEN_APPLE'], ['ingredients', '材料', 'IRON_INGOT'],
    ['eggs', 'スポーンエッグ', 'SPAWN_EGG_PIG'], ['inv', '持ち物', 'CHEST']
  ];
  WG.CREATIVE_TABS = TABS;
  var lists = null;
  function allItems() { return WG.PLACEABLE.concat(Object.keys(ITEMS).filter(function (k) { return ITEMS[k].block < 0; })); }
  function buildLists() {
    lists = {};
    TABS.forEach(function (t) { lists[t[0]] = []; });
    var seen = {};
    allItems().forEach(function (k) { if (seen[k] || !ITEMS[k]) return; seen[k] = 1; lists[categoryOf(k)].push(k); });
    return lists;
  }
  WG.creativeLists = function () { return lists || buildLists(); };

  if (typeof document === 'undefined') return;
  var css = document.createElement('style');
  css.textContent = [
    '#inv .ctabs { display: flex; gap: 3px; margin: 0 0 6px; }',
    '#inv .ctabs.bottom { margin: 6px 0 0; }',
    '#inv .trade.ctab { width: 44px; height: 40px; padding: 0; justify-content: center; background: #2a2c30; border: 1px solid #44474c; border-radius: 4px 4px 0 0; position: relative; }',
    '#inv .ctabs.bottom .trade.ctab { border-radius: 0 0 4px 4px; }',
    '#inv .trade.ctab img { width: 30px; height: 30px; image-rendering: pixelated; pointer-events: none; }',
    '#inv .trade.ctab.on { background: #3e4246; border-color: #8a8e86; }',
    '#inv .trade.ctab:hover { background: #363a3e; }',
    '#inv .ctab-gap { flex: 1; }',
    '#inv .csearch { width: 100%; box-sizing: border-box; margin: 0 0 6px; padding: 6px 8px; background: #1c1d20; color: #eceae4; border: 1px solid #44474c; border-radius: 3px; font-size: 13px; }',
    '#inv .grid.pal { height: 230px; max-height: none; align-content: start; scrollbar-width: thin; scrollbar-color: #6a6e72 #222428; }',
    '#inv .grid.pal::-webkit-scrollbar { width: 10px; } #inv .grid.pal::-webkit-scrollbar-track { background: #222428; } #inv .grid.pal::-webkit-scrollbar-thumb { background: #6a6e72; border-radius: 2px; }',
    '#inv .cempty { grid-column: 1 / -1; color: #8a8c88; font-size: 12px; padding: 10px 2px; }'
  ].join('\n');
  document.head.appendChild(css);
  function tabBar(sel, from, to, bottom) {
    var h = '<div class="ctabs' + (bottom ? ' bottom' : '') + '">';
    for (var i = from; i < to; i++) {
      if (i === to - 1) h += '<div class="ctab-gap"></div>';
      h += '<div class="trade ctab' + (TABS[i][0] === sel ? ' on' : '') + '" data-c="ctab" data-i="' + i + '" title="' + TABS[i][1] + '"><img src="' + WG.iconURL(TABS[i][2]) + '" alt=""></div>';
    }
    return h + '</div>';
  }
  var renderInventory = Game.prototype.renderInventory;
  Game.prototype.renderInventory = function () {
    var r = renderInventory.apply(this, arguments), sc = this.screen, body = this.ui.invBody;
    var creativeInv = sc === 'inv' && this.mode === 'creative' && !this.spectator;
    if ((sc !== 'creative' && !creativeInv) || !body) return r;
    var tab = this.ctab || 'building';
    if (creativeInv) tab = 'inv';
    var head = document.createElement('div'); head.innerHTML = tabBar(tab, 0, 6, false);
    body.insertBefore(head.firstChild, body.firstChild);
    var foot = document.createElement('div'); foot.innerHTML = tabBar(tab, 6, 12, true);
    body.appendChild(foot.firstChild);
    var title = (TABS.filter(function (t) { return t[0] === tab; })[0] || TABS[0])[1];
    if (this.ui.invTitle) this.ui.invTitle.textContent = title;
    if (creativeInv) return r;
    var grid = body.querySelector('.grid.pal'), L = WG.creativeLists(), keys;
    if (tab === 'search') {
      var q = (this.csearch || '').trim();
      keys = q ? allItems().filter(function (k) { var n = WG.itemName(k); return n.indexOf(q) >= 0 || k.toLowerCase().indexOf(q.toLowerCase()) >= 0; }) : allItems();
      var inp = document.createElement('input'); inp.className = 'csearch'; inp.placeholder = '名前で探す'; inp.value = q;
      grid.parentNode.insertBefore(inp, grid);
      grid.style.height = '196px';   // 検索欄のぶん低くして、ほかのタブと枠の大きさをそろえる
      var self = this;
      inp.addEventListener('input', function () { self.csearch = inp.value; var pos = inp.selectionStart; self.renderInventory(); var n2 = self.ui.invBody.querySelector('.csearch'); if (n2) { n2.focus(); try { n2.setSelectionRange(pos, pos); } catch (e) { /* 何もしない */ } } });
      inp.addEventListener('mousedown', function (e) { e.stopPropagation(); });
      inp.addEventListener('keydown', function (e) { e.stopPropagation(); if (e.key === 'Escape') inp.blur(); });
      if (this.searchFocus) { this.searchFocus = false; setTimeout(function () { inp.focus(); }, 0); }
    } else keys = L[tab] || [];
    var scroll = this.cscroll && this.cscroll[tab] || 0;
    grid.innerHTML = keys.length ? keys.map(function (k) { return '<div class="slot" data-c="pal" data-i="' + k + '" title="' + WG.itemName(k) + '"><img src="' + WG.iconURL(k) + '" alt=""></div>'; }).join('') : '<div class="cempty">見つかりません</div>';
    grid.scrollTop = scroll;
    var me = this;
    grid.addEventListener('scroll', function () { (me.cscroll || (me.cscroll = {}))[tab] = grid.scrollTop; });
    return r;
  };
  var clickExtra = Game.prototype.clickExtra;
  Game.prototype.clickExtra = function (c, i) {
    if (c !== 'ctab') return clickExtra.apply(this, arguments);
    var t = TABS[i];
    if (!t) return true;
    if (t[0] === 'inv') { this.screen = 'inv'; this.craftN = 2; return true; }
    if (this.screen !== 'creative') this.screen = 'creative';
    this.ctab = t[0];
    if (t[0] === 'search') this.searchFocus = true;
    return true;
  };
})(typeof window !== 'undefined' ? window : globalThis);
