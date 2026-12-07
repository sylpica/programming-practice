# 統合バッチ43（MUSE-R1-INTEGRATION-43）報告書

外部監査 CLAUDE-R1 の修正（GitHub PR #2、main 35b7409）を正本ツリー（土台 d78f2c8＝修正バッチ42）へ付け合わせ統合した記録。

## 1. 付け合わせの方法

- PR 自身の変更範囲は、PR の土台側ツリー（b470d33）と反映後ツリー（35b7409）の差分で特定した。対象は10ファイル（PROGRESS.md、docs/audit/CLAUDE-R1.md 新規、js/types/python/templates.js、precache.js、scripts/precache.mjs、tests/browser-audit.py、tests/fixtures/audit-templates.json、tests/fuzz-audit.mjs、tests/muse-precache-closure.test.js、tests/requirements-audit.py）。なお main-tree 間の precache.js 差分には 40f60a3 の版数変更も含まれるため、precache.js は付け合わせ対象から外し、正本の生成器で再生成した（§3）。
- 各ファイルについて正本の現行版と照合し、ファイル丸ごとの上書きはしていない。結果は次節のとおりで、内容ファイル7件はすべて「正本側に PR 以前の文面が残っていたため、PR の差分をそのまま適用」できた（手移植は不要だった）。適用は出現回数を機械検証しながら行い、適用後の該当行が PR 側の新内容と一致することを行単位で再確認した。

## 2. ファイル別の付け合わせ結果

| # | ファイル | 結果 | 内容 |
|---|----------|------|------|
| 1 | scripts/precache.mjs | そのまま適用 | import 検出の正規表現を、空白なしの `import{…}from` も拾える形へ（F1）。正本は旧正規表現のままだったため「既に同等」ではない |
| 2 | tests/muse-precache-closure.test.js | そのまま適用 | 閉包テストの正規表現を生成器と同一へ追随（F1） |
| 3 | js/types/python/templates.js | そのまま適用 | 教材 tpl-strings の実在人名「Yuya Kohno」を架空名「Taro Yamada」へ（code・expected の2箇所。F13） |
| 4 | tests/fixtures/audit-templates.json | そのまま適用 | 同一人名の置換（F13） |
| 5 | tests/fuzz-audit.mjs | そのまま適用 | 擬似言語の無限ループ用ケースを loops 表へ追加（F8）。正本の loops 行は PR 土台と同一だった |
| 6 | tests/browser-audit.py | そのまま適用（2箇所） | 試験データ欠落時に教材コードで代替する変更と、上限超え文言チェックの現行文言「100000文字」への追随（F8）。代替先の `source` 変数が正本側にも同形で存在することを確認した |
| 7 | tests/requirements-audit.py | そのまま適用 | 試験データ欠落時に教材コード（`d['templates'][0]['code']`）で代替する変更（F8） |
| 8 | docs/audit/CLAUDE-R1.md | そのまま複写 | main-tree からバイト一致で複写（md5 e78d4394432c4d9cd5a5106b566a4c88） |
| 9 | PROGRESS.md | 手移植（書式適合） | PR が main 側 PROGRESS 末尾に追記した CLAUDE-R1 節目記録を、正本の書式（現在の状態 bullet 群）に合わせて「節目（2026-11-20・Claude Code 監査第1ラウンド、main 側記録の取り込み）」として取り込んだ。あわせて冒頭ヘッダを修正バッチ43へ進め、修正バッチ43の現在の状態 bullet を追加した |
| 10 | precache.js | 複写せず再生成 | §3 |

- 記録側の追随：台帳に RG-719 を新設（付け合わせ10件＋PRG-5 ピン追従1件＝11件、累計 27,060件／719グループ）。DEVELOPMENT.md 冒頭の RG 範囲終端を RG-719 へ進め、バッチ43の段落を追加した。batch9-docs の PRG-5 ピンは、テスト自身の規約どおり修正バッチ42→43へ追従させた（数値列は基礎側の実測と一致しており、照合内容の変更はない）。
- 人名置換について：実在人名から架空名への置換は監査是正そのものであり、テスト期待値の弱体化ではない。教材の expected は code の実行結果そのもので、両者を同時に置換するため教材の自己整合は保たれる。

## 3. precache の再生成と上位集合チェック

- 全ての内容編集と記録編集の後に、正本の生成器（是正済み正規表現）で `node scripts/precache.mjs` を実行し、`--check` を通過した。
- 機械確認：再生成後の収載リスト（PROGRAMMING_ASSETS＋PROGRAMMING_LAZY_ASSETS の合計608件）は、バッチ前の収載リスト（608件）の**上位集合**であることを確認した（集合としては完全一致で、欠落0・追加0）。キャッシュ版数は ccacb58196a213 → 0b41f69ebe3805 へ変わった（templates.js の内容変更を含む再生成による）。
- 実測上の注記（内訳の是正）：集合としては一致したが、内訳は変わった。ImageJ の engine-advanced 系3ファイル（engine-advanced.js／engine-advanced-pure.js／engine-advanced-state.js）が、遅延集合 PROGRAMMING_LAZY_ASSETS（472→469件）から起動閉包 PROGRAMMING_ASSETS（137→140件）へ移った。これは、是正後の正規表現が空白なし `import{…}from` の辺を検出できるようになり、同3ファイルが起動到達可能と正しく判定された直接の効果である。すなわち正本の系統でも、同3ファイルはバッチ前は遅延集合に誤分類されていた（収載自体はされていたため main 側の完全欠落より軽症だが、インストール直後のオフラインでは起動閉包に入っていない部類だった）。生成器と閉包テストが同じ誤った正規表現を共有していたため、従来の照合（両者の一致確認）ではこの誤分類を検出できなかった。本是正の正本における意味は、この誤分類の解消と、生成器・閉包テスト間の正規表現の整合の確保である。

## 4. F-02 の独立再導出（アプリ自身の方法）

統合後の合成リファレンス（全17種別、problems 0、算術閉鎖）：

- 全体：総数 30,169（不変）／対応 11,913（不変）／未対応 18,027（不変）／未検証 229（不変）。期待値と完全一致した。本バッチはアプリの項目状態を変更していない。
- 種別別の内訳もバッチ42時点と全件一致した（Python 11,117＝対応4,949／未対応5,971／未検証197、R 7,622＝対応604／未対応7,018、C++ 4,948＝対応1,231／未対応3,717、C# 493＝対応468／未対応25、WDL 137＝対応116／未対応21 ほか）。

## 5. ゲート結果

- 全スイート（`npm test` ＝ `node --test tests/*.test.js`）：最終ツリーで UTC／Asia/Tokyo の両環境とも **8,137件・pass 8,136・fail 0・skip 1**（skip は adv-b4-r-data2 物理照合 RG-684 の既知分のみ）。閉包テストは新正規表現で現行ツリーに対して通過し、教材フィクスチャの人名置換による関連テストの破壊はなかった。テスト総数はバッチ42時点と同数（本バッチはテストの追加・削除をしていない）。
- native-audit（`~/dotnet` を PATH に通し stdin を閉じて実行）：**all_passed: true**（checks 356、C# ネイティブ実行 59/59・skip 0、Python 実行 217、C/C++ の stdout はシミュレータと一致）。
- 編集した監査スクリプトの構文確認：tests/fuzz-audit.mjs は `node --check` 通過、tests/browser-audit.py／tests/requirements-audit.py は py_compile 通過。
- 記録整合：台帳（REG-H）・PROGRESS 冒頭ヘッダ（PRG-H）・最新状態 bullet（PRG-5）・DEVELOPMENT 冒頭（DEV-H）の各照合テストを含む全件が通過した。
- CLAUDE-R1 の未修正指摘（F2〜F7・F9〜F12・F14・X1）と RG-645・doFit の NaN 乖離（RG-708）・PowerShell の $? 模型には触れていない（収束ラウンドの判断事項として維持）。

## 6. 書き込みコール数

- GitHub への書き込みコール数：0件（ローカルコミットのみ）。
