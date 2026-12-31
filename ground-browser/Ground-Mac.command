#!/bin/bash
# macOS と Linux 用の起動口
cd "$(dirname "$0")" || exit 1
export PATH="$PATH:/usr/local/bin:/opt/homebrew/bin"
if ! command -v node >/dev/null; then
  echo "Node.js が必要です。https://nodejs.org/ から入れて、もう一度開いてください。"
  open https://nodejs.org/ 2>/dev/null
  read -r -p "Enterで閉じます"; exit 1
fi
if [ ! -f node_modules/electron/path.txt ]; then
  echo "初回の準備をしています。数分かかります。"
  (npm install && echo "ブラウザ本体（約120MB）を取得しています。表示は止まりますが、このままお待ちください。" && node node_modules/electron/install.js && echo "準備ができました。起動します。") || { read -r -p "準備に失敗しました。Enterで閉じます"; exit 1; }
fi
npm start
