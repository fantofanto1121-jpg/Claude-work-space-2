// 近道キーの表。本体のメニューと「キーの一覧」の両方がここを読む
(function (root) {
  const KEYS = [
    ['タブ', [['新しいタブ', 'CmdOrCtrl+T', 'new'], ['タブを閉じる', 'CmdOrCtrl+W', 'close'], ['閉じたタブを開く', 'CmdOrCtrl+Shift+T', 'reopen'], ['次のタブ', 'Ctrl+Tab', 'next'], ['前のタブ', 'Ctrl+Shift+Tab', 'prev'], ['タブを前へ動かす', 'CmdOrCtrl+Shift+PageUp', 'tableft'], ['タブを後ろへ動かす', 'CmdOrCtrl+Shift+PageDown', 'tabright']]],
    ['ページ', [['アドレス欄', 'CmdOrCtrl+L', 'address'], ['再読み込み', 'CmdOrCtrl+R', 'reload'], ['戻る', 'Alt+Left', 'back'], ['進む', 'Alt+Right', 'forward'], ['印刷', 'CmdOrCtrl+P', 'print'], ['ページ内を検索', 'CmdOrCtrl+F', 'find'], ['次の一致', 'F3', 'findnext'], ['前の一致', 'Shift+F3', 'findprev'], ['選んだ文字に線を引く', 'CmdOrCtrl+Shift+Y', 'mark'], ['いま見えている画面を撮る', 'CmdOrCtrl+Shift+S', 'shot'], ['開発者ツール', 'F12', 'devtools']]],
    ['表示', [['コマンドバー', 'CmdOrCtrl+K', 'palette'], ['全画面', 'F11', 'full'], ['ブックマークの列', 'CmdOrCtrl+Shift+B', 'markbar'], ['読みやすい表示', 'F9', 'reader'], ['横に並べる', 'CmdOrCtrl+Shift+E', 'split'], ['暗い表示', 'CmdOrCtrl+Shift+D', 'dark'], ['拡大', 'CmdOrCtrl+Plus', 'zoomin'], ['縮小', 'CmdOrCtrl+-', 'zoomout'], ['等倍', 'CmdOrCtrl+0', 'zoom0']]],
    ['手元', [['ブックマークに追加', 'CmdOrCtrl+D', 'star'], ['ブックマークの一覧', 'CmdOrCtrl+Shift+O', 'marks'], ['履歴', 'CmdOrCtrl+H', 'history'], ['メモ', 'CmdOrCtrl+Shift+M', 'notes'], ['ダウンロード', 'CmdOrCtrl+J', 'downloads'], ['金庫', 'CmdOrCtrl+Shift+L', 'vault'], ['教える情報', 'CmdOrCtrl+Shift+I', 'privacy'], ['設定', 'CmdOrCtrl+,', 'settings'], ['キーの一覧', 'F1', 'keys']]],
    ['スペース', [['仕事', 'CmdOrCtrl+1', 'space1'], ['学校', 'CmdOrCtrl+2', 'space2'], ['趣味', 'CmdOrCtrl+3', 'space3']]],
  ];
  root.GroundKeys = KEYS; if (typeof module !== 'undefined') module.exports = KEYS;
})(typeof window !== 'undefined' ? window : globalThis);
