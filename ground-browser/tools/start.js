// Windows の起動ファイルから呼ばれる。準備ができていなければ整えてから Ground を開く。
// 日本語の案内はここで出す（バッチファイルに日本語を書くと、cmd が文の途中を命令と読み違える）。
const { spawnSync } = require('node:child_process'), fs = require('node:fs'), path = require('node:path');
const root = path.join(__dirname, '..'), electron = path.join(root, 'node_modules', 'electron');
const run = (cmd, args, opt) => spawnSync(cmd, args, { cwd: root, stdio: 'inherit', ...opt }).status === 0;
const stop = m => { console.error('\n' + m); process.exit(1); };
if (+process.versions.node.split('.')[0] < 22) stop(`Node.js 22以降が必要です（いまは ${process.versions.node}）。https://nodejs.org/ から新しい版を入れてください。`);
if (!fs.existsSync(path.join(electron, 'path.txt')) || !fs.existsSync(path.join(root, 'node_modules', '@ghostery', 'adblocker'))) {
  console.log('初回の準備をしています。数分かかります。');
  if (!run('npm install', [], { shell: true })) stop('部品を取得できませんでした。ネットワークを確かめて、もう一度実行してください。');
  console.log('\nブラウザ本体（約160MB）を取得しています。表示は止まりますが、このままお待ちください。');
  if (!run(process.execPath, [path.join(electron, 'install.js')])) stop('ブラウザ本体を取得できませんでした。ネットワークを確かめて、もう一度実行してください。');
  console.log('準備ができました。Groundを開きます。');
}
if (!run(require(electron), [root, ...process.argv.slice(2)])) stop('Groundが途中で終わりました。上に出ている文字を送ってください。');
