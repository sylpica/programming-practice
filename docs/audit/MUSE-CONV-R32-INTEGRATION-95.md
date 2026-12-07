# 修正バッチ95 統合報告書（全角度フルラウンド第32試行の是正）

- 土台：repo-reffix HEAD **7067e44**（バッチ94完了＋第32試行報告書、ブランチ batch17-integration）
- 処置対象：第32試行の新規欠陥 **固有40件**（P1 0／P2 20／P3 20、R33-01〜R33-40）＋ CP0 裁定4件
- 証跡：`~/workspace/programming-practice-audit/work/fix95/`
- 台帳採番：**RG-1326** から

## §0 CP0 裁定

### CP0-1 PY-BIGINT-01 の理由文言（候補→是正対象として確定）
- 対象：Python `2**64` の停止理由文言。巨大整数の未確定表示自体は保持モデル（A-10 で存続確認済み）であり、表示モデルには触れない。
- 裁定：**理由文言のみを是正する**。現行の「実行時に決まる」という理由は事実と異なる（実 CPython では決定的に計算可能であり、停止の実態はエンジンの宣言済みサイズ制限）。`10**20` の表面で既に使われている宣言済み制限の文言（「とても大きな整数・正確に計算しません」系）と同系の、実態に即した理由へ統一する。担当はクラスタA1。文言の確定は実装側が当該停止経路の実測（閾値・発火条件）に基づいて行い、検証レーンが「文言が機構の実態と一致すること」を確認する。

### CP0-2 精度後退3群の回復可否（全群「回復を試行し、誤値を生まない範囲で回復する」）
対象は全て精度後退（安全側・誤値なし）であり、回復は「誤値を生まない範囲」が絶対条件。回復できない部分形が残る場合は、実測と列挙つきで §6 に精度残余として記録する。
1. **§6-2 群**（`x in d.keys()` の過剰未確定化、バッチ94 COEX-01 是正起因）：逐語形 `d = {x: 'a', u: 'b'}; print(x in d.keys())` は実 CPython の全12世界で True、土台は True、現行は未確定。**回復する**。バッチ94の A1 フィニッシャーが dict 本体への所属で是正した「リテラル自身のキーに対する所属は衝突の有無にかかわらず全世界 True」の機構を、keys ビュー表面へ拡張するのが本筋。隣接形（自身のキーでない針、setitem 構築形＝R33-02/12 の欠陥表面と混同しないこと）では未確定→誤値化チェックを必須とする。担当 A1。
2. **§6-3 群**（循環 repr 表面の3セル V-CX-1／V-CX-2／W-DISP-13、バッチ94起因）：自己参照 list／dict の repr は実 CPython で決定的文字列（`[...]`／`{...}`）であり、オラクルは全て True。現行は未確定表示。**回復する**。ただし R33-24（プレースホルダ含有コンテナの str()/repr()）と同一表面のため、A1 は「循環により決定的に確定する repr」と「プレースホルダ由来で部分的に未確定な repr」を区別して実装すること。循環 repr の回復がプレースホルダ表面の誤値化を招く場合は、その部分形を未確定のまま残し列挙つきで §6 へ送る。
3. **EQ-10 群**（items ビュー表面の4セル W-EQ10-1／W-EQ10-2／W-EQ10-3／V-EQ10-5、回帰修正コミット 7b68d99 起因）：ケースは全て `(n, n) in m.items()` 形（W-EQ10-3 は `(n, 9) in m.items(), (9, n) in m.items()`）。土台水準は MATCH、現行は UNK。**回復を試行する**。7b68d99 は歩行行列の回帰修正コミットであり、その是正自体（歩行 505/505）は保持しなければならない。items 所属の精度回復が歩行・計数表面と干渉する場合は、干渉する部分形を未確定のまま残し、列挙つきで §6 へ送る。回復の成否はセル単位で記録する。担当 A1。

### CP0-3 記録の陳腐化の訂正（記録工程で統括が実施）
- 消費者台帳の分布の正本は、土台 971bcc1 時点の実測で **MATCH 358／UNK 50／DIFF 0／APP-ERROR 2**（第32試行 ledger レーンが4スナップショット二分法で帰属確定）。
- 報告書94 §5・PROGRESS・DEVELOPMENT・台帳 RG-1325 に残る 362/46 の記述は、測定時点（543f1e0）が回帰修正コミット 7b68d99 より前だったための陳腐化。本バッチの記録工程で当該箇所を正本値へ訂正し、訂正した旨を本報告書 §5 に明記する（二重に数えない。第32試行報告書 §4 の注記と同一件）。

### CP0-4 リファレンス文面の正確性13件の是正方法
- 対象は確定済みの13件（R33-17＋R33-26〜37）のみ。C#／C++ の prose 逐条照合は本バッチでは実施せず、第33試行の角度として残す。
- 是正は一次情報との照合で行う：R は実 R 4.3.3（~/workspace/r433）の formals 実測と CRAN 公式ドキュメント、Python は実 CPython 3.12.3 の inspect 実測と docs.python.org。
- 是正した文面には出典を確認できる形で記録すること（A2 レーン報告に項目ごとの出典＝実測コマンド／公式ページを明記し、本報告書 §2 に転記する）。
- 存在しない引数の除去は、実物の formals に無いことの実測を根拠とする。版差異が実在する場合は、既存項目の慣習（caution での版注記）に倣う。

## §1 統合の進め方

- 3クラスタ並行（各クラスタは自ツリーコピーへ家族単位コミット）：
  - **A1（エンジンコア）**：js/types/python/ のエンジン系（engine.js、impl-advanced-*.js、advanced-engine.js）、js/types/pseudo/engine.js、js/core/script.js（共有パーサは A1 が所有）。担当：R33-01、02、05、06、07、08、09、10、11、12、14、16、18、24、13、21、25、CP0-1、CP0-2。
  - **A2（文面・表示・データ）**：js/types/r/ のデータ系（reference-advanced-*.js、names-advanced-*.js、reference-advanced-names.js）、js/types/python/reference-advanced-hmac.js・reference-advanced-binascii.js、js/types/javascript/ 全域、js/types/uivision/ 全域、js/types/pseudo/glossary.js・reference.js。担当：R33-17、26〜37、15、22（JS 表面）、23、40。
  - **B（C#／Fx／C／R・PowerApps エンジン表面）**：js/types/csharp/ 全域、js/types/powerapps/ 全域、js/types/c/ 全域、js/core/c-family.js、js/types/r/index.js。担当：R33-03、04、19、20、38、39、22（R／PowerApps 表面）。
- ファイル所有は上記で重ならない。所有外ファイルの変更が必要になった場合は、統括へ報告してから行う（勝手に触らない）。
- 検証レーンはクラスタ着地ごとに当該家族のローカル検証を開始する。最後に統括が1回で正本へマージし、記録工程と両TZゲートはマージ後の統合ツリーで1回だけ行う。

## チェックポイント記録

- **CP0 完了**：本 §0 の裁定を確定し、3クラスタへブリーフを発出した。
- **CP1 クラスタ起動**：作業コピーを work/fix95/cluster-a1／cluster-a2／cluster-b（いずれも土台 7067e44、git identity 設定済み）に作成し、3クラスタを並行起動した。A1＝Python＋擬似言語エンジン（17項目＋CP0-1＋CP0-2）、A2＝文面13件＋JS テンプレート／Date＋TN-M1 の JS 表面＋TN-M2＋用語集、B＝C# 2件＋Power Fx 3件＋C 1件＋TN-M1 の R／PowerApps 表面。ファイル所有はクラスタ間で重ならないよう分割した。

- **CP2 クラスタA2 着地**：cluster-a2 に3コミット（59d872d 文面13件／c30fec8 R33-15・22・23・40＋ピン2ファイル／173d537 家族テスト＋precache）。担当17件を全件処置し、自己検出の同根追加1件（hmac.HMAC クラスの digestmod 誤記）も是正。家族テスト 17/17 pass、関連既存スイートも全 pass。ピン変更は用語集件数の2ファイルのみ（pseudo 14→16語、総数 140→142）。一次情報の実測パスについて、実 R は `~/workspace/r433/root/usr/lib/R/bin/exec/R` が実レイアウト（ブリーフ記載のパスは不在）だった旨の訂正報告あり——実測自体は実 R 4.3.3 で全件実施済み。
  - **統括裁定が必要な残差（検証レーンA2で裏づけを取る）**：(1) R33-15 の意味論変更により、旧捏造挙動（Date(0) 等の構築）を固定していた既存テスト **45件／10ファイル** が失敗する。欠陥是正に伴う期待値の陳腐化とみられるが、全件が旧挙動のピンであることを検証レーンが1件ずつ確認し、確認後にフィニッシャーが期待値を正しい意味論へ更新する。(2) カタログの Date.prototype.* 項目群が構築経路廃止で到達不能になる件（catalog テスト自体は pass）。状態是正の要否を検証レーンの実測を踏まえて裁定する。(3) 軽微：`Date(0).getUTCFullYear()` 直接形の停止文言がレシーバ名を欠く（変数経由形は正しく名指す）。

- **CP3 クラスタB 着地**：cluster-b に5コミット（24ea107 C#／78546a1 PowerFx／34397c0 C／e612021 R／94a678f ピン書換え＋precache）。担当7件を全件処置。家族テスト新規20件全 pass、既存スイート（C#系・Fx系・C系・R系）全て fail 0。XSEM 格子814セル差分0、D3 ピン10セルは無接触で存続。
  - 同根の追加是正：R33-39 では memmove（共有実装）・memcpy_s／memmove_s の同根虚偽拒否と ref-string の虚偽 caution 文言2件も同一家族として是正。
  - G-06 的な自己検出：R33-04 の是正が既存ピン2件（fix93-b-fx／fix94-b-fx）と衝突——実 csc で裏づけたところ、ピン側が欠陥形 `(object)new T[2][i]` そのものを受理値で固定していたため、意図（参照等値）を括弧形で保持するよう書換えた。
  - F19-10 の切り分け：サイズ指定つき生成＋非空ブラケットの全形が CS0178 拒否となり実質カバー。候補として残るのは初期化子形（実 csc・アプリとも受理で一致）とモデル未対応で先に停止する表面のみ。
  - 宣言範囲外の残差：Fx の算術演算子オーバーフロー（`1e308 * 10` 等が黙って Blank、IsError=false）が R33-19 と同根だが、実 Fx の演算子オーバーフローについて一次情報裁定がないため候補として §6 へ送る（検証レーンBで実測の裏づけを取る）。

- **検証レーンB 完了（主要項目は合、R33-03 に宣言範囲内の未完2類型）**：自前コピー（HEAD 94a678f）＋土台対照で独立検証。R33-04／19／20／38／39／22 は全て合。XSEM 格子814セル差分0（破壊注入 PASS）、D3 ピン無接触、precache `[]`、native-audit all_passed。
  - **統括裁定：R33-03 の未完2類型は宣言範囲内として B フィニッシャーが同一バッチ内で是正する**。理由：本バッチのブリーフは三項の固定確認を「分岐の型組合せ×真偽×表面（宣言／代入／引数）の全組合せ」と明示しており、(1) 小整数目標（byte／ushort）×非定数条件の虚偽受理4形（`byte x = c ? 300 : 2;` の OverflowException 誤帰属を含む）、(2) 引数表面 Math.Max／Min／Round の虚偽受理は、その全組合せの内側の漏れである。いずれも土台 7067e44 でも同一の虚偽受理であり回帰ではない（バッチ93の N1〜N3 と同じ「宣言範囲内の未接続」の扱い）。
  - **Fx 算術演算子オーバーフローは §6 送りと裁定**：`1e308 * 10`／`1e308 + 1e308`／`1e308 / 0.1` が黙って Blank・IsError=false（実装側・検証側の2経路で実測一致）。R33-19 の宣言形（関数と ^ 演算子）の外側であり、演算子オーバーフロー自体を明示した一次情報が確認範囲で得られていないため、本バッチでは直さず第33試行への入力とする。Microsoft Learn の一般仕様（数値演算の失敗はエラー値として流れ IsError／IfError で捕捉可能）との不整合は事実として記録する。

- **検証レーンA2 完了（文面・Date 意味論は合、ただし未申告の失敗と同根欠陥を検出）**：自前コピー（HEAD 173d537）で全スイートを実行し **13,637件中56件失敗** を実測。A2 申告の45件は全件 (i) 旧捏造ピン（期待値更新は正当）と確認したが、未申告が11件あり、うち (ii) 7件は伝播漏れ・実装欠陥だった。
  - **統括裁定：以下を A2 フィニッシャーが同一バッチ内で是正する**。(1) Date メソッドのレシーバ型：文字列レシーバに対し8メソッド（getTime／setTime／toISOString／toUTCString／toJSON／toDateString／toTimeString／getTimezoneOffset）が memberUnknown 白名簿経由で未確定値を黙って返し（実 Node は全て TypeError）、toString／valueOf は汎用内部エラー文言に化ける——R33-15 と同一表面の実装欠陥であり、fix75 R32-01／02 の失敗の実体。(2) Date.prototype.* 項目 **41件を unsupported 化** する（全件 supported のままでは構築経路消滅後の実態と乖離し、F-02 の到達性基準に反する。検証レーンの推奨を採用。同モジュール件数は supported 333→292／unsupported 156→197）。あわせて REF_LEVELS を再生成する（fix59 の失敗＝javascript L2 91→87／L3 398→402 の再生成漏れも同根）。(3) (i) 類ピンの更新：申告45件＋未申告4件（fix58-small R15-01、fix75 候補ピン、muse-lane-a5-exec A5-F6、**muse-conv-r9-pyref-a の R9-A 裁定ピン**——crc32 の 'value' 表記を固定する旧裁定が R33-37 の一次情報是正と正面衝突するため、ピンの再裁定として 'crc' へ更新し根拠を記録する）。(4) PROGRESS.md／DEVELOPMENT.md の用語集件数文面（140→142、pseudo 14→16）の追随（batch9-docs 4件の失敗の実体）。
  - 軽微残差（`Date(0).getUTCFullYear()` 直接形の文言がレシーバ名を欠く）も (1) と同一機構のためフィニッシャーの範囲に含める。

- **A2 フィニッシャー第1弾は無報告で終了（部分完了を親が実物確認）**：コミット 2a60594（Date メソッドのレシーバ型是正＝白名簿バイパス・Object.prototype 継承プロパティ汚染・直接形名指し／Date.prototype.* 41件 unsupported 化／用語集件数文面追随）が着地し、報告書ファイル上で項目1・2・4の完了と fix75 R32-01／02 の TypeError 復帰・batch9-docs 12/12 pass の実測まで確認できた。未完は項目3のピン更新の残り：未コミットの変更5ファイル（ref-levels-data.js の再生成結果＋テスト4ファイル＝未申告4件分）が作業ツリーに残り、申告45件／10ファイルのピン更新と全スイート完走・precache 再生成は未実施。**A2 フィニッシャー第2弾を起動し、残工程を完遂させる。**

- **B フィニッシャー完了（クラスタB 完結、最終 HEAD b5b202a、土台から6コミット）**：未完2類型を是正。全組合せマトリクス744形を実 csc と機械突合し、一致 612→678／不一致 124→62、判定変化66形は全て不一致→一致で悪化0。家族テスト・C#系スイート 1366/1366 pass、native-audit all_passed、precache `[]`。
  - **XSEM 格子の基準値に関する統括裁定**：格子814セル中812セルは差分0。差分が出た2セル（W2-TERN-BYTE-VARCOND／W3-BYTE-TERN-300）は欠陥形そのものであり、F19 保存値が欠陥挙動を記録していた。フィニッシャーが実 csc で両形とも CS0266 を直接実測し、是正後の値が正しいことを確認した。バッチ91 §0.2 の6セル再分類と同じ扱いとし、**この2セルの基準値は是正後の値へ更新する**（統合検証では更新後の基準で突合する）。D3 ピン10セルは無接触で存続。
  - 残る不一致62形は全て是正前ツリーでも同一の既存残差で、虚偽受理ではなくエラー番号違いの拒否（要素初期化表面の CS0029／OverflowException 対 実 csc CS0266 が54形、B11 要素代入の番号逆転8形）。別経路（配列初期化子の要素検査・castElem）であり宣言範囲外として §6 へ送る（番号の忠実度は従来から候補級の扱い）。

- **CP4 クラスタA1 着地**：cluster-a1 に18コミット（5ffa94f〜10d7850）。担当17項目＋CP0-1＋CP0-2 を全件処置。家族テスト新規16件全 pass、既存回帰スイート 214 pass／0 fail。自己検査で自らの変更が導入した捏造2件（ビュー実体化の衝突世界喪失、dict.get 再符号化の衝突世界喪失）を検出・是正済み（0396f04）。
  - **CP0-2 の回復結果（申告）**：(1) keys ビューは完全回復。values／items は衝突不能なスナップショットでのみ回復し、衝突しうる形は未確定のまま（安全側）。(2) 循環 repr 3セルは全件回復。(3) EQ-10 は4セル全件回復（W-EQ10-1 True、W-EQ10-3 'False False'、W-EQ10-2／V-EQ10-5 も同一機構）。7b68d99 の歩行是正には未接触。検証レーンA1が消費者台帳の実分布で裏づけを取る。
  - 宣言範囲外の残差（全て安全側・実測つき）：R33-02 隣接 `u in d` の未確定、R33-12 の ChainMap 本体所属の未確定、リスト remove 隣接形の単一 ValueError（従来表面）、注釈付き引数 lambda の対応外、CP0-2(1) の衝突スナップショット values／items の未確定。いずれも §6 へ送る。

- **検証レーンA1 完了（全項目合格）**：自前コピー（HEAD 10d7850）＋土台対照で独立検証。集合・辞書10件、表示3件、del、擬似3件、CP0-1 は全て合格。歩行行列 505/505。残差5件は全て土台でも同一の安全側挙動で新規後退なし。precache `[]`、native-audit all_passed。
  - **消費者台帳（cluster-a1 実測）**：分布は **MATCH 367／UNK 42／DIFF 0／APP-ERROR 1**（正本 358／50／0／2 から9セル変動、全て回復方向）。内訳は CP0-2 の宣言回復7セル（EQ-10 の4セル＋循環 repr 3セル）に、申告外の波及回復2セル（V-TR04-10＝`len(repr(lst))`、F14-D2＝format_map 比較。いずれも検証側が実 CPython の世界列挙で全世界不変の真値と独立確認済みで捏造ではない）。行分類は接続108／部分4／未接続0 で不変（EQ-10 行の残余は W-EQ10-5・C-EQ10-4 の2セル）。APP-ERROR の残存は W-FMT-6 の1件のみ。統合ツリーでの最終分布は統合検証で再実測する。

- **CP5 A2 フィニッシャー第2弾完了（クラスタA2 完結、最終 HEAD 78a213b、土台から9コミット）**：第1弾の未コミット5ファイルを引き継ぎ完遂。未コミット分の検証では、前任の A5-F6 断言に規約違反（`errors()` の文字列への `.category` 参照で常時 fail する欠陥）を自己検出して是正してからコミット（aa05007）。R9-A 再裁定は実 CPython 3.12.3 の `inspect.signature(binascii.crc32) = (data, crc=0)` の自前実測で裏づけ。申告45件のピン更新は実測失敗46件（差分1件は exp2-x6 JS12＝unsupported 化の波及）として全件を新意味論へ更新（d0901e0）。全スイートはファイル分割実行で **13,637件・fail 0**（和集合一致を機械確認）、項目2の件数ピン追随漏れ5件（adv-b5-catalog の F-02 分布 supported 333→292／unsupported 156→197、conv-r8／r9-xdata の F-02 11,927→11,886／18,064→18,105、batch52 レベル表 L2 2,510→2,506・L3 26,306→26,310）も自己検出して是正。総数 30,223 は不変。precache `[]`、native-audit all_passed。ピン変更は工程1〜3で計54件、全件列挙は証跡 a2-finisher2-report.md にある。自己検査3件、注入検知なし。

- **CP6 マージ完了（統括実施）**：repo-reffix へ A1（18コミット）→A2（9コミット）→B（6コミット）の順に cherry-pick。競合は precache.js の2回のみ（A2・B の precache コミット）で、いずれも生成物のため適用側を取り、統合ツリーで再生成して確定（HEAD **8710397**、土台から34コミット、precache `--check --format agent` は `[]`）。統括スポットチェック：バッチ95家族テスト6ファイル 56/56 pass。統合検証レーン（台帳・4行列・C-11・XSEM 格子・合成チェック）とゲートレーン（両TZフルスイート分割実行＋native-audit）を並行起動した。

- **CP7 統合検証完了（全項目合格、測定 HEAD 8710397）**：自前コピーで全件新規実測。消費者台帳は **MATCH 367／UNK 42／DIFF 0／APP-ERROR 1** で期待と完全一致（対正本 358／50／0／2 の変動は9セルのみ・全て回復方向、生出力の変動も同一9セルのみ）。行分類は接続108／部分4（EQ-10・TR-04・MU-07・MU-08）／未接続0 で不変。4行列は故障注入を全系統で実施し全て PASS のうえ RG-1107 1,164/1,166（発散は保持H族2セルのみ）／RG-1108 194/194／歩行 505/505／伝播 50/50。C-11 は全項目基準一致で差分ゼロ（出力差分3ファイルは全件 A2 是正へ帰属確定、想定外0件）。XSEM 格子は、証跡側コピーでのみ基準へ2セル更新（W2-TERN-BYTE-VARCOND／W3-BYTE-TERN-300＝是正後 CS0266 値）を反映したうえで **814/814 差分0**、D3 ピン10セルは無接触。合成チェック：precache `[]`、Date.prototype.* 41件 unsupported を直接実測、F-02 は supported 11,886／unsupported 18,105／総数 30,223、レベル表 L2 2,506／L3 26,310 でいずれも申告と一致。宣言範囲外の残差は0件。自己検査2件、注入検知0件。

- **CP8 両TZゲート実施（総件数 13,676・両TZ一致・和集合一致、ただし失敗7件を検出）**：ファイル分割実行（811ファイル／前半367・後半444）で UTC・Asia/Tokyo とも同一の7件が決定的に失敗し、単独再実行でも再現、土台 7067e44 では全件合格——揺らぎではなくバッチ95の変更と既存ピン／検証テストの衝突。native-audit は all_passed、precache は `[]`。失敗7件は全て意味的アサーションで、内訳は (1) audit.test.js:85 `print(lambda x: x)` の未対応停止が消えた、(2) fix73-fx.test.js:221 候補保持ピン群のいずれかが [false]→[true]、(3) fix85-verify-py.test.js:63 PY-02 del 相関キーが '1 False'→未確定へ後退、(4) fix88-fin-eq10.test.js:37 EQ-10 隣接形の未確定ガードが True を返した、(5) muse-adv-b7-r5.test.js:298 Decimal round の巨大整数の正直な停止が不成立、(6) muse-fix-batch13-fxa.test.js:192 Text(Blank(), format) が ''→null（R7-116 ピンとの衝突）、(7) muse-lane-a7-exec.test.js:203 math 整数関数の巨大整数 UNK 返しが不成立（CP0-1 隣接）。**統括裁定：7件全件について、項目ごとに「新挙動が裁定済みの正しい挙動でピン側が陳腐化」か「実装の行き過ぎ・回帰」かを一次情報／実オラクルで裁定するゲートフィニッシャーを起動する。ピン陳腐化と確定したものは再裁定の根拠を記録してピンを更新し、実装の回帰と確定したものは宣言範囲内の是正として本バッチで直す。裁定が割れる項目は変更せず統括へ上げること。**

- **CP9 ゲートフィニッシャー完了・正本取込み（HEAD 02d088f、土台から42コミット）**：失敗7件を全件裁定（(i) ピン陳腐化5件／(ii) 実装の回帰2件／(iii) 0件）。(ii) の2件は重大で、(a) lambda 表示：A1 の R33-07 是正（cd01b2f）が宣言に無い「lambda 値そのものの表示」まで可能にしていた（実 CPython の repr はアドレス依存）ため、表示経路のみ未対応停止へ復帰。(b) PY-02 del 相関キー：A1 の 16234f5 が宣言範囲外でバッチ85 fin-verify の `__cwDicts` 所属ブロックを丸ごと削除していた削除事故であり、土台どおり復元（未確定→誤値化チェックつき家族テスト追加）。(i) の5件は、fix73 の `IsError(Power(0,-1))`（R33-19 の宣言形そのもの。具体形のみ更新し 0^0 の対立ピンは無変更）、fix88 の `(n,n) in m.items()`（CP0-2 宣言セル W-EQ10-1 と同形・全世界 True）、Decimal round と a7 math（いずれも CP0-1 の文言統一に伴う判定パターンの追随漏れ）、Text(Blank()) 書式なし形（R7-116 の SDK 実測根拠は書式つき形のみで、書式なしは当時の外挿。R33-38 の実 Fx 実測が正）。フィニッシャーのツリーでは全スイート 13,683件・fail 0。統括が8コミットを cherry-pick し（競合0件）、スポットチェックで旧失敗7ファイル 1,655件・全合格を統合ツリーで確認した。最終形の両TZゲートを再実施中。

- **CP10 記録工程**：記録レーンが台帳 RG-1326〜RG-1337 の新設、CP0-3 の記録訂正4箇所、PROGRESS.md／docs/DEVELOPMENT.md の追随と記録系テストのピン追随を実施した。本報告書の §2〜§7 は記録レーンが各レーン報告の実物に基づいて執筆した（§7 は記録系テスト再実行の結果が出てから追記する）。


## §2 是正内容（処置42件の内訳）

### RG-1326 A1 集合・辞書の未確定担体（10件）

- **R33-01**（set(cm) 計数2倍、バッチ94起因の回帰）：genPull／compResults が担体分岐の事前評価済み供給源（preSrc95）を idx 0 で使い切る形に是正し、失敗した担体分岐の後で反復元を再評価する二重計数を解消した。genexpr／listcomp／setcomp／dictcomp の全形＋フィルタなし形で実 CPython の `3 7` に一致（土台は全形 `6 14`）。
- **R33-02**（setitem 構築辞書の `x in d` 虚偽 False）：subSet の __cwDicts 分岐で素 UNK キーを同一性で各世界辞書へ格納（dictSetIndet94）し、衝突世界には __atomAmb＋__lenIndet95 を立てる形に是正。主形は全世界 True、逆順 `u in d` は未確定のまま（安全側、§6 送り）、len は未確定（オラクル {1,2}、安全側）。
- **R33-05**（array の TypeError 単独確定）：未確定要素の append／fromlist（＋insert／remove／setitem／count／index／contains）は担体を未確定化して毒性化する形に是正。確定 append(5) と OverflowError(2**40) は保持。
- **R33-06**（ループ変数 needle の所属捏造）：filterCaptureGeneral の (a) 'in' 葉が辞書担体をキーリストへ解決する、(b) 割当てごとゲートに dictCorr95（keyHasCorr または素 UNK 深部キーを持つ辞書は割当てごと解決を強制）を追加。逐語形は {1,2}＝オラクル（土台は {0,1,2}）。
- **R33-07**（`max(d, key=lambda...)` の単独エラー）：パーサの lambda 分岐が引数（通常／既定値／*args／裸の *／**kwargs／位置専用）と本体式を保持し、評価時に FUNC 値を構築して callUserFunc で消費する形に是正。max／min／sorted の key= が実 CPython 一致。到達範囲（実測）：変数束縛 lambda、functools.reduce、map／filter、クロージャ。未確定のキー結果は未確定へ劣化（捏造なし）、本体の TypeError／NameError は伝播。注釈付き引数と不正な形は従来の対応外のまま（§6 送り）。
- **R33-08／09／10**（FABRICATE 複合形 CM10／N110／SQ02）：3機構で是正。(a) SQ02 は dict.get の maybe 分岐を割当てごと再符号化し、compare() の未確定短絡に __pvTruth を付随させた。(b) CM10 は symEqAtom95（コンテナ等値を「単一の素 UNK 原子 対 具体値」へ記号的に帰着させ、同一性キーを `u == 5` と共有する仕組み）を新設し条件剪定へ接続した。(c) N110 は setCardSym95（単一の未確定ペアから記号的基数を導出）で len 比較を原子の記号等値へ変換した。複合形は全て {0,2}＝オラクル。固定確認は位置（キー／値）×順序×左右入替の全変形で実施。
- **R33-11**（入れ子 deque 等値の虚偽 False）：cwCollectPvsDeep／cwResolveDeep がネイティブ（deque）内部を nativeKids94 で走査し、割当てごとに解決する形へ是正。list／tuple／変数束縛／!= の全形が未確定（オラクル {False, True}、安全側）となり、確定形は不変。
- **R33-12**（ChainMap setitem 構築形の keys 所属虚偽 False）：relayDetCompare が ChainMap 遅延ビューのプレースホルダ __view（空 dict）を本体辞書と誤認する経路を是正し、keys 所属が mappingContainsCharge のマップ走査へ到達する形にした。x／u とも True、9 は未確定。

### RG-1327 A1 del・表示・非決定（4件）

- **R33-18**（del 経路のキー相関見落とし）：engine.js の del の両コピーへ dictKeyRelScan93 の三値ゲート（素 UNK 深部キー）を接続した。主形は単一 KeyError で誤停止せず辞書が毒性化して未確定表示で継続する。同キー削除は len 0 確定、全世界不在キー (9,2) は KeyError、具体キーの二重 del は KeyError を保持。pop 由来キー形は成功／KeyError の2パス分岐を保持。
- **R33-16**（format_map の全体停止）：format_map の担体トリガを「辞書の値のいずれかが未確定（anyUnkMp）」へ拡張し、非 dict マッピング経路の未対応 throw は解決済み値が未確定だった場合に未確定へ変換する形に是正。pop／input／ChainMap 由来のプレースホルダ値で表示が継続し後続 print が残る。決定値 '5'・KeyError は保持。兄弟形 format() との不整合は解消。
- **R33-24**（str()／repr() のコンテナ全体未確定化）：表示文字列スカラ（cwContainerDisplayString／cwCircularDisplayString95 の産物）に __dispStr（構造表示）を付随させ unkDisp が優先する形に是正。str()／repr() が print と同一の構造表示（例 `[実行時に決まる：取り出した要素]`、辞書形も `{'k': …}` の構造保持）を返す。
- **R33-14**（uuid の具体値捏造）：uuid4／uuid1／uuid6／uuid7（uuid8 の引数なし形を含む）を未確定表示（「生成される UUID」）へ是正。uuid3／uuid5 の決定的値は実 CPython 実測と一致して保持（uuid5＝886313e1-3b8a-5372-9b90-0c9aee199e5d）。UUID(int=12345) の表面も保持。

### RG-1328 A1 擬似実行モデル＋CP0-1（4件）

- **R33-13**（擬似言語の虚偽原因）：上限停止経路に errState ガードを入れ、呼び出し深さ上限の打切り理由（「呼出しの深さの上限」）だけが主表示になり、虚偽の原因エラー（「未定義の値では演算できません」）が添付されない形に是正。fact(5)＝120、fact(50) は不変。
- **R33-21**（ステップ告知の不一致）：ステップ計数を noteStep のみに一本化し上限判定を >=600 とした。700宣言プログラムは可視ステップ600件＋上限告知1件（trace 601件）で告知と一致（土台は301文実行／302エントリ）。
- **R33-25**（トレースへの内部式漏出）：unkLabel95 の正規化を fmtVal／rawVal／outputall へ適用し、pseudo-exam-sample-set-q6 のトレースの「未確定の式」断片の漏出を 3件→0件、最大文長 284→87 とした。最終変数 r／戻り値は「実行時に決まる：式の値」。値の意味論は不変（rev(75)＝210 が両ツリーで一致）。
- **CP0-1**（PY-BIGINT-01 の理由文言）：UNK ファクトリへの __bigDecl 印と BIG() で、巨大整数の未確定表示が宣言済み制限の文言（「とても大きな整数・この説明では正確に計算しません」）をそのまま返し、虚偽の「実行時に決まる：」接頭辞が付かない形に統一した（表示サイト7箇所）。cwDisplayStrGuard94 は当該ラベルをプレースホルダとして扱い len(str(2**64)) は未確定のまま。発火閾値は不変（実測：整数結果の |v| > 2^53-1（SAFE 境界）、** 経路の E>10000 等）。未確定表示モデル自体は保持。

### RG-1329 A1 CP0-2 精度回復（処置件数に数えない回復）

- **(1) keys ビュー（§6-2 群）**：スナップショット辞書の methodCall が __unkDictSnapshot の keys／values／items に実ビューを返す形（従来は汎用未確定）と、viewContainsCharge の keys 分岐＋dictKeyRelScan93 への同一性優先規則（snapContains94 規則1）の接続で回復した。逐語形 `d = {x: 'a', u: 'b'}; x in d.keys()` は全世界 True で **完全回復**（u in d.keys() も True、9 は未確定で安全側）。自己検査で検出した波及（衝突するリテラルの values 実体化が衝突世界を落とす捏造）は、values／items の実体化を「elemRelDet で衝突不能なスナップショット」に限る形で是正したため、衝突しうるスナップショットの values／items は未確定のまま残る（§6 送り）。
- **(2) 循環 repr 3セル（§6-3 群）**：cwCircularDisplayString95（葉の解決＋reprVal の循環マーカーによる世界ごとの repr 構築）と、pvMap／cwVals 文字列スカラへの文字列所属の世界ごと部分文字列意味論で、V-CX-1／V-CX-2／W-DISP-13 の **3セル全件を回復**した。R33-24（プレースホルダ表面）とは __dispStr の機構で区別され、プレースホルダ表面の誤値化は生じていない。隣接改善：`'[1]' in repr([x])` が False（捏造）→未確定。
- **(3) EQ-10 4セル**：viewContainsCharge の items 分岐が針タプルを割当てごとに解決し、解決済み要素列と具体比較する前段チェックを追加して回復した（7b68d99 の歩行是正のコード経路には未接触）。セル別：W-EQ10-1 `(n, n) in m.items()` → True、W-EQ10-3 `(n, 9) in m.items(), (9, n) in m.items()` → 'False False'、W-EQ10-2／V-EQ10-5 も同一機構で回復。混合形 `(n, 0) in m.items()` は未確定のまま（実際に世界依存であり正しい）。

### RG-1330 A2 文面13件＋同根1件（13件）

一次情報の出典は全件、A2 レーン報告（work/fix95/a2-report.md チェックポイント1）の項目別記録に基づく。実 R は `~/workspace/r433/root/usr/lib/R/bin/exec/R --vanilla`（実 R 4.3.3、R_HOME／LD_LIBRARY_PATH は同梱 Rscript.sh の設定）で args()／formals() を実測し、Python は実 CPython 3.12.3（/usr/bin/python3）の inspect.signature で実測した。検証レーンA2 が同一の実物で独立に再実測し全件一致を確認している。

1. **R33-17 unCfillPOSIXlt**：実測——mon=25 の POSIXlt に対し balancePOSIXlt は mon=1／year=127 へ正規化するが、unCfillPOSIXlt(x) は mon=25／year=125 のまま（正規化しない）。説明を「欠けた要素を埋める・正規化しない」へ是正（reference-advanced-part1.js）。共有説明文の相手方 balancePOSIXlt は不変（grep 件数で共有は2件のみと確認）。
2. **R33-26 .conflicts.OK**：実測——base 名前空間に同名オブジェクト無し（exists→FALSE）。syntax を `.conflicts.OK`（関数形でない提示）へ、説明・example・caution を「attach が参照する競合報告の論理フラグ名」へ是正。attach 側の文面は不変。
3. **R33-27 Reduce**：実 formals = f, x, init, right, accumulate。syntax から存在しない simplify = TRUE を除去。
4. **R33-28 mget**：実 formals = x, envir = as.environment(-1L), mode, ifnotfound, inherits（pos 引数なし）。syntax を是正。
5. **R33-29 dir／list.files**：実 formals に fixed なし（両者とも path, pattern, all.files, full.names, recursive, ignore.case, include.dirs, no..）。除去。
6. **R33-30 stopifnot**：実 formals = ..., exprs, exprObject, local（domain なし）。除去。
7. **R33-31 rcond／.kappa_tri**：実 formals——rcond(x, norm, triangular, ...)、.kappa_tri(z, exact, LINPACK, norm, ...)（uplo なし）。除去。
8. **R33-32 xtabs**：実 formals に na.rm なし（na.action で制御、syntax に既存）。除去（reference-advanced-part4.js）。
9. **R33-33 memCompress／memDecompress**：実 type 選択肢は gzip／bzip2／xz／none（Decompress は unknown を加えた5種）。syntax・説明から zstd を除き、caution に「R 4.3.3 の選択肢に zstd は含まれません」を明記。
10. **R33-34 provideDimnames**：実 formals = x, sep = "", base = list(LETTERS), unique = TRUE（4.3.3 に base は実在、use.names は無し）。syntax の base 既定を list(LETTERS) へ、caution を「use.names のみ R 4.4 以降」へ是正。
11. **R33-35 plot.stepfun**：実 do.points の既定は式 (n < 1000)。syntax を是正（reference-advanced-part7.js）。
12. **R33-36 hmac.new**：実測——inspect.signature で hmac.new=(key, msg=None, digestmod='')（公式 docs.python.org の hmac でも確認）。syntax を digestmod='' へ是正。同根の自己検出追加：hmac.HMAC クラス項目の syntax も同じ誤り（digestmod=None）だったため同時に是正した（__init__=(self, key, msg=None, digestmod='') を実測）。
13. **R33-37 binascii.crc32**：実測——inspect.signature(binascii.crc32) = (data, crc=0)。syntax を crc32(data, crc=0) へ、説明の「value」も「crc」へ是正。

是正後の残存トークン走査（対象ファイル範囲限定）で、simplify／pos／domain／uplo／zstd の残存は正当な他項目（apply・by の simplify、assign・get の pos、gettext の domain、zstdfile 関数名）のみであることを確認した。

### RG-1331 A2 JS Date 意味論（1件＋宣言範囲内の完遂）

- **R33-15**：advanced-engine.js の dateCalls の "Date" 形を、引数によらず「実行時に決まる文字列」（valueType: "string"）を返す形に是正し、旧構築本体（Date(0) 等の確定値捏造）を撤去した。typeof は型確定の未確定値について valueType をそのまま答えるよう index.js を是正（typeof Date() === "string" を実走確認）。その文字列への getUTCFullYear 等は TypeError で停止。Date.UTC／Date.parse の数値経路は不変（実走 1794907800000 で実 Node と一致）。new Date は従来どおり「new 演算子」未対応で正直停止し、「new は止まるのに new なしは確定値を出す」不整合は解消された。テンプレート js-adv-date は Date.UTC／Date.parse の数値利用形へ書き替え、カタログ「Date」項目の文面も新意味論へ是正した。
- **宣言範囲内の完遂（A2 フィニッシャー、処置件数に数えない）**：検証レーンA2 の実測（13,637件中56件失敗＝申告45件は全件 (i) 旧捏造ピン、未申告11件のうち (ii) 7件が伝播漏れ・実装欠陥）を受けた統括裁定で、同一バッチ内に是正した。(1) Date メソッドのレシーバ型：文字列レシーバへの8メソッド（getTime／setTime／toISOString／toUTCString／toJSON／toDateString／toTimeString／getTimezoneOffset）が memberUnknown 白名簿経由で未確定値を黙って返していた経路と、toString／valueOf が Object.prototype 継承プロパティ汚染で汎用内部エラー文言に化けていた根本原因（Object.hasOwn 判定の欠落）、直接形 `Date(0).getUTCFullYear()` のレシーバ名欠落を是正し、fix75 R32-01／02 の TypeError が復帰した。(2) Date.prototype.* 41件を unsupported 化した（全件 supported のままでは構築経路消滅後の実態と乖離し F-02 の到達性基準に反するため。同モジュール supported 333→292／unsupported 156→197）。あわせて REF_LEVELS を再生成した（javascript L2 91→87／L3 398→402）。(3) (i) 類ピンの更新54件：申告45件／10ファイル＋未申告4件（fix58-small R15-01、fix75 候補ピン、muse-lane-a5-exec A5-F6、muse-conv-r9-pyref-a の R9-A 裁定ピン——crc32 の 'value' 表記を固定する旧裁定が R33-37 の一次情報是正と正面衝突するため、実 CPython 3.12.3 の inspect 実測 (data, crc=0) を根拠に再裁定として 'crc' へ更新）＋全スイート完走で新規検出した件数追随5件（adv-b5-catalog の F-02 分布、conv-r8／r9-xdata の F-02、batch52 のレベル表）。全件列挙は証跡 a2-finisher2-report.md にある。(4) PROGRESS.md／DEVELOPMENT.md の用語集件数文面（140→142、pseudo 14→16）の追随。

### RG-1332 A2 メッセージ・用語集（2件）

- **R33-23**：UI.Vision の index.js element() で Target 空なら「Targetが必要です：対象要素のロケーターが指定されていません」と真の原因を表示する形に是正（advanced-engine.js の dragAndDropToObject の移動先空も同型に名指し）。正常形・従来文言形（id=nope）は不変を実走確認。
- **R33-40**：擬似言語の用語集（glossary.js）へ「再帰」（自分自身を呼び出す／終了条件）「スタック」（LIFO／push／pop）を追加した。ピン変更は用語集件数の2ファイルのみ（pseudo 14→16、総数 140→142）。
- **R33-22 の JS 表面**（RG-1336 と同一項目の別表面、本群では数えない）：index.js の末尾フォールバック手前に、定義済み非関数値の呼び出しを「x は関数ではありません（数値は呼び出せません）」の TypeError で止める分岐を追加した（型確定の未確定プリミティブも同扱い）。未知関数は従来の未対応文言のまま。

### RG-1333 B C#（2件＋宣言範囲内の完遂）

- **R33-03**：cast() の既知値経路に自然型→目標型検査を追加した（数値型同士は CS0266、変換自体が無い組合せは CS0029、定数式変換の受理形は保持）。未知経路も番号を使い分け、引数表面は署名表（advancedMethodGroupSig85）への Math double 専用関数の追加とバッチ87ウォーカの三項自然型照合（CS1503）で是正した。実 csc 8.0.428（参照パック 8.0.34）で三項30形＋追加形を実測し、宣言／代入／要素代入／要素初期化／引数の全表面で突合した。
- **宣言範囲内の完遂（B フィニッシャー、処置件数に数えない）**：検証レーンB が検出した未完2類型——(1) 小整数目標（byte／ushort）×非定数条件の虚偽受理4形（`byte x = c ? 300 : 2;` の OverflowException 誤帰属を含む）、(2) 引数表面 Math.Max／Min／Round の虚偽受理——を是正した。固定確認マトリクス（分岐組合せ12種×条件4種×表面5種＝744形）を実 csc と機械突合し、一致 612→678／不一致 124→62、判定変化66形は全て不一致→一致で悪化0。XSEM 格子の差分2セル（W2-TERN-BYTE-VARCOND／W3-BYTE-TERN-300）は欠陥形そのもので、実 csc で両形とも CS0266 を直接実測して基準値を是正後の値へ更新した（バッチ91 §0.2 の6セル再分類と同じ扱い）。D3 ピン10セルは無接触で存続。
- **R33-04**：parseNewExpr＋宣言経路で、C# のサイズ指定つき生成直後の非空ブラケットを CS0178 で拒否する形に是正した（実 csc で全位置 CS0178、初期化子形 `new int[2]{1,2}[0]` と空ジャグ接尾辞は受理を実測）。括弧形は従来どおり動作。既存ピン2件（fix93-b-fx／fix94-b-fx）は欠陥形そのものを受理値で固定していたため、実 csc で裏づけたうえで意図（参照等値）を括弧形で保持するよう書換えた。F19-10 は、サイズ指定つき生成＋非空ブラケットの全形が CS0178 拒否となり実質カバーされた（残余は §6 送り）。

### RG-1334 B Power Fx（3件）

- **R33-19**：Power ハンドラと unaryMath（Exp）に有限性検査を追加し、`^` 演算子も基礎二項経路で同規則とした。Power(0,-1)／0^-1／Exp(1000)／Power(10,400) はエラー値となり IsError=true／IfError で捕捉可能。正常範囲（Power(2,10)／Exp(1)／Exp(709)／2^10）は保持。
- **R33-20**：parseDateText で "" を Blank 返却へ是正した（利用は DateValue／DateTimeValue／TimeValue の3関数のみ。MS 公式 3.21101 以降の仕様）。Blank() 入力は保持、不正文字列は従来どおりエラー、言語タグ併用形も確認。
- **R33-38**：書式なし Text の Blank を Blank 伝播へ是正した（Text(Blank()) = Blank() が true）。書式指定つきは R7-116 の SDK 実測（Blank を 0 として整形："0"→"0"、"0.00"→"0.00"）に基づく既存規則を保持し範囲を明記した。Coalesce(Text(Blank()),"fb")="fb" は不変。

### RG-1335 B C（1件）

- **R33-39**：memCopy（memcpy／memmove）にリテラル格納域の実体化を追加し、`memcpy(d, "hello", 6)` の虚偽 CompileError を是正した。同根確認で memcpy_s／memmove_s も同じ虚偽拒否があったため同一家族として是正し、ref-string の虚偽 caution 文言2件も是正した。memcmp／strncmp／strncpy／strcpy／strcat は従来から受理しており同根なし。宛先リテラルは未定義動作（書き込み）として停止、非ポインタ引数・範囲超過は従来どおり。実 gcc -std=c11 で正当性を確認した。

### RG-1336 B R・Fx メッセージ（1件）

- **R33-22（R／PowerApps 表面）**：R は2サイト（index.js の IMPLEMENTED 検査直後と switch default）で、定義済み変数なら「x は関数ではありません（定義済みの値は呼び出せません）」とする形に是正した。実 R の関数検索が非関数束縛をスキップする規則と矛盾しない位置にのみ配置し、`mean <- 5; mean(1)` は従来どおり動作することを実測した。PowerApps は変数／コレクション／コントロール／画面コンテキストを大小無視で照合して同文言とした。未知関数は従来文言を保持。

### RG-1337 DOCS＋記録（1件）

- 本報告書・台帳 RG-1326〜RG-1337・PROGRESS／DEVELOPMENT の追随と、CP0-3 の記録訂正（§5）、記録系テストのピン追随（F67-1 の到達点文面、PRG-5 の最新バッチ番号）。詳細は §7 に記録系再実行結果を収載する。

## §3 検証結果

- **検証レーンA1（合格）**：自前コピー（HEAD 10d7850）＋土台対照で独立検証。集合・辞書10件、表示・非決定3件、R33-18、擬似3件、CP0-1 は全て実 CPython 3.12.3 の世界列挙で裏づけられ合格。歩行行列 505/505。消費者台帳（cluster-a1 実測）は MATCH 367／UNK 42／DIFF 0／APP-ERROR 1 で、変動9セルは全て回復方向（宣言回復7セル＋波及回復2セル＝V-TR04-10 と F14-D2、いずれも全世界不変の真値と独立確認済み）。行分類は接続108／部分4／未接続0 で不変。残差5件は全て土台でも同一の安全側挙動で新規後退なし。回帰スイート 214件全 pass、precache `[]`、native-audit all_passed。自己検査は自己検出・自己是正2件、注入検知0件。
- **検証レーンA2（文面・Date 意味論は合、未申告の失敗と同根欠陥を検出→フィニッシャーで完遂）**：自前コピー（HEAD 173d537）で文面13件＋同根1件を実 R 4.3.3／実 CPython 3.12.3 で独立再実測し全件一致、R33-15／22／23／40 も合格とした。一方で全スイート実行により 13,637件中56件の失敗を実測し、A2 申告の45件は全件 (i) 旧捏造ピンと確認したが、未申告11件（うち (ii) 7件＝用語集件数の文書伝播漏れ4件、REF_LEVELS 再生成漏れ1件、Date レシーバ型の実装欠陥2件）を検出した。あわせて Date.prototype.* 41件の supported 実態乖離と白名簿8メソッドのバイパス、toString／valueOf の内部エラー化を裁定材料として提示した。統括裁定により A2 フィニッシャー（第1弾は無報告で終了し部分完了を親が実物確認、第2弾が完遂）が同一バッチ内で是正し、最終的に全スイート 13,637件・fail 0（和集合一致を機械確認）、precache `[]`、native-audit all_passed を確認した。自己検査は検証レーン4件、フィニッシャー第2弾3件、注入検知0件。
- **検証レーンB（主要項目は合、R33-03 に宣言範囲内の未完2類型→フィニッシャーで完遂）**：自前コピー（HEAD 94a678f）＋土台対照で独立検証。R33-04／19／20／38／39／22 は全て実オラクル（実 csc 8.0.428、実 gcc、実 R 4.3.3、Microsoft Learn）と一致して合格。R33-03 では代表形マトリクスで虚偽受理2類型（小整数目標×非定数条件、引数表面 Math.Max／Min／Round）を新たに検出し、いずれも土台でも同一（回帰ではない）だが宣言範囲内として B フィニッシャーが是正した（§2 RG-1333）。XSEM 格子814セル差分0（破壊注入 PASS）、D3 ピン無接触、precache `[]`、native-audit all_passed。Fx 算術演算子オーバーフローは一次情報裁定がないため §6 送りと裁定した。自己検査は自己検出・自己是正3件＋予防確認3件、注入検知0件。
- **クラスタ側の自己検査**：A1 は自己検出・自己是正3件（sed による行削除事故の復旧、自らの変更が導入した捏造2件＝ビュー実体化の衝突世界喪失と dict.get 再符号化の衝突世界喪失を既存スイートで検出して是正）。A2 は5件（hmac.HMAC の同根検出を含む）。B は6件（自己検出・自己是正4件＋予防確認2件、既存ピン2件の欠陥固定の裏づけを含む）。B フィニッシャーは5件（自己検出・自己是正3件＋予防確認2件）。
- **統合検証（§5）**：統合ツリー（8710397）で台帳・4行列・C-11・XSEM 格子・合成チェックを全件新規実測し全項目合格、宣言範囲外の残差は0件だった（自己検査2件、注入検知0件）。

## §4 ゲート実測

- **初回ゲート（測定 HEAD 8710397、ゲートレーン）**：ファイル分割実行（811ファイル／前半367・後半444）で UTC・Asia/Tokyo とも **13,676件（pass 13,668／fail 7／skip 1）** で一致し、失敗7件は両TZ・単独再実行でも再現し、土台 7067e44 では全件合格だった（揺らぎではなくバッチ95の変更と既存ピン／検証テストの衝突）。native-audit は all_passed、precache は `[]`。失敗7件の内訳：(1) audit.test.js:85 `print(lambda x: x)` の未対応停止が消えた、(2) fix73-fx.test.js:221 候補保持ピン群のいずれかが [false]→[true]、(3) fix85-verify-py.test.js:63 PY-02 del 相関キーが '1 False'→未確定へ後退、(4) fix88-fin-eq10.test.js:37 EQ-10 隣接形の未確定ガードが True を返した、(5) muse-adv-b7-r5.test.js:298 Decimal round の巨大整数の正直な停止が不成立、(6) muse-fix-batch13-fxa.test.js:192 Text(Blank(), format) が ''→null、(7) muse-lane-a7-exec.test.js:203 math 整数関数の巨大整数 UNK 返しが不成立。
- **ゲートフィニッシャーの裁定（全7件）**：(i) ピン陳腐化5件／(ii) 実装の回帰2件／(iii) 裁定不能0件。
  - (i) 項目2：失敗したのは具体形 `IsError(Power(0,-1))` のみで、これは R33-19 の宣言形そのもの（一次情報＝Microsoft Learn「Understand errors in Power Fx」の Div0 の扱い）。具体形ピンのみ [false]→[true] へ更新し、0^0（UC-FX-R14-01）の対立ピンは一次情報対立が存続するため無変更。
  - (i) 項目4：失敗したのは `(n, n) in m.items()` のみで、CP0-2(3) の宣言回復セル W-EQ10-1 と同形（実 CPython の世界列挙で全世界 True）。ピンを ['True'] へ更新し、他の隣接ガードは全て不変で pass（回復機構の誤値化は隣接形に及んでいない）。
  - (i) 項目5・7：いずれも CP0-1 の文言統一に伴う判定パターンの追随漏れ（停止自体は成立しており文言だけの問題）。合格条件／判定パターンを「とても大きな整数」へ更新。
  - (i) 項目6：失敗したのは書式なし形 `Text(Blank())` のみ。R7-116 ピンの SDK 実測根拠は書式つき形のみで、書式なし形は当時の外挿だった。R33-38 の実 Fx 実測に基づき書式なしピンを ""→null（Blank）へ再裁定し、書式つき2件は無変更。
  - (ii) 項目1（lambda 表示）：A1 の R33-07 是正（cd01b2f）が宣言に無い「lambda 値そのものの表示」まで可能にしていた（実 CPython の repr はアドレス依存で正直に再現できない）。表示経路のみ未対応停止へ復帰させ、呼び出し・key=・map/filter 等の宣言範囲は保持した。
  - (ii) 項目3（PY-02 del 相関キー）：A1 のコミット（16234f5）が宣言範囲外でバッチ85 fin-verify の __cwDicts 所属ブロック（世界別判定）を丸ごと削除していた削除事故と特定し、土台どおり復元した（未確定→誤値化チェックつき家族テストを追加）。
  - フィニッシャーのツリーでは全スイート 13,683件・fail 0。統括が8コミットを cherry-pick し（競合0件）、スポットチェックで旧失敗7ファイル 1,655件・全合格を統合ツリーで確認した。自己検査は自己検出・自己是正4件、注入検知0件。
- **最終ゲート（測定 HEAD 02d088f、ゲート・オブ・レコード）**：ファイル分割実行（813ファイル／前半367・後半446）で **UTC／Asia/Tokyo の両TZとも 13,683件（pass 13,682／fail 0／skip 1）** で完全一致し、和集合一致を機械確認した（失敗集合は両TZとも空）。バッチ94比で +63件（fix95 系の新規分＋ゲートフィニッシャーの家族テスト7件を含む）。native-audit は **all_passed（356 checks）**、precache は `--check --format agent` で **`[]`**。skip 1件は棚卸し実物ファイルの条件付きスキップ（裁定済みの系）。初回実行の SIGTERM による不完全ログは破棄し、detached ランナーで直列再実行して完走させた（ゲートレーンの自己検査2件、注入検知0件）。

## §5 台帳・行列・C-11（最終形の実測）

統合検証レーンが統合ツリー（8710397）で全件新規実測した結果であり、最終形（02d088f）でも台帳・行列・C-11 に影響する変更はない（ゲートフィニッシャーの変更は lambda 表示・del 所属ブロックの復元とピンのみ）。

- **消費者台帳**：410件全件新規実行で **MATCH 367／UNK 42／DIFF 0／APP-ERROR 1**。正本（971bcc1 実測 358／50／0／2）からの分類変動は9セルのみ・全て回復方向で、生出力変動も同一9セルのみ（他401件は分類・生出力ともバイト同一）。内訳は CP0-2 の宣言回復7セル（EQ-10 の W-EQ10-1／W-EQ10-2／W-EQ10-3／V-EQ10-5、循環 repr の V-CX-1／V-CX-2／W-DISP-13）と波及回復2セル（V-TR04-10＝`len(repr(lst))`、F14-D2＝format_map 比較。いずれも実 CPython の世界列挙で全世界不変の真値と独立確認済み）。DIFF（誤値）の新規発生は0件。行分類は **接続108／部分4（EQ-10・TR-04・MU-07・MU-08）／未接続0** で不変（部分4行の残余：EQ-10 は W-EQ10-5・C-EQ10-4 の2セル、TR-04 は16セル、MU-07／08 は8セル。APP-ERROR の残存は W-FMT-6 の1件のみ）。
- **4行列**：RG-1107 **1,164/1,166**（発散は保持 H 家族2セルのみ＝H-dict-get-identity／H-dict-in-identity、値は一致し計数のみ非計上）、RG-1108 **194/194**、歩行 **505/505**、伝播 **50/50**。全系統で故障注入を実施し全て PASS（壊せば鳴り、戻せば黙る）。
- **C-11**：全項目が基準値と一致し **差分ゼロ**（登録名 7,972／exact 5,149／到達 20／none 2,803／pool 2,823／res_real 1,738／stop_real 361／stop_notreal 678／res_notreal 19／統合 res_real 1,756）。出力差分が出た3ファイルは全件 A2 是正への帰属を確定した（out-01-f02-levels-e8 は F-02／レベル／用語集の正規変化、out-04-r-catalog は R 文面是正の4項目の caution のみ、out-03-dir2-input は binascii.crc32 の description のみ。想定外の変化は0件）。
- **XSEM 格子**：B フィニッシャーが実 csc で是正後値（CS0266）を直接実測した2セル（W2-TERN-BYTE-VARCOND／W3-BYTE-TERN-300）の基準更新を証跡側コピーに反映したうえで **814/814 差分0**（未更新の F19 原基準との対照では差分はちょうど当該2セルのみ）。バッチ91 §0.2 裁定済み6セルは CS0266 で存続し、**D3 ピン10セルは無接触**で存続。比較器の破壊注入は PASS。
- **合成チェック**：precache `[]`、Date.prototype.* 41件 unsupported を直接実測、F-02 は **supported 11,886／unsupported 18,105／未検証 232／総数 30,223**、レベル表は **L1 1,407／L2 2,506／L3 26,310** でいずれも申告と一致。B の Fx 変更と A2 の JS 表面は別エンジン（モジュール分離）で非干渉であることを種別別差分で確認した。
- **CP0-2 回復結果**：§2 RG-1329 のとおり全群で回復を達成した（keys ビュー完全回復、循環 repr 3セル全件回復、EQ-10 4セル全件回復）。回復しなかった部分形（衝突しうるスナップショットの values／items）は §6 に列挙した。
- **CP0-3 訂正の実施**：消費者台帳分布の陳腐化値「MATCH 362／UNK 46」を正本値「MATCH 358／UNK 50」へ、記録レーンが4箇所に注記つきで訂正した——(a) 台帳 RG-1325 の記述内、(b) 本報告書と対になる統合報告書94（MUSE-CONV-R32-INTEGRATION-94.md）の §5、(c) PROGRESS.md のバッチ94状態 bullet、(d) docs/DEVELOPMENT.md のバッチ94段落。いずれも「当該分布の測定時点 543f1e0 が回帰修正コミット 7b68d99 より前だったための陳腐化」の趣旨の注記を添えた。対象を repo-reffix の docs と直下ファイルに限定した grep では、訂正対象外の残存は、経緯を説明する正当な言及（第32試行報告書 §4 の注記、本報告書 §0 CP0-3 と本節、統合報告書94 のチェックポイント記録にある当時の測定記録）のみであることを確認した。

## §6 第33試行への入力（全件・列挙つき。各レーン報告が正本）

1. **Fx 算術演算子オーバーフロー（3形、B レーン残差＋検証レーンB の裏づけ）**：`1e308 * 10`、`1e308 + 1e308`、`1e308 / 0.1` の3形がいずれも黙って Blank を返し IsError=false（実装側・検証側の2経路で実測一致）。R33-19 の宣言形（関数と ^ 演算子）の外側であり、演算子オーバーフロー自体を明示した一次情報が確認範囲で得られていない。Microsoft Learn の一般仕様（数値演算の失敗はエラー値として流れ IsError／IfError で捕捉可能）との不整合は事実として記録する。第33試行で一次情報の裁定から扱うこと。
2. **B のエラー番号不一致62形（B フィニッシャーの固定確認マトリクス744形の残差。全件列挙）**：全て是正前ツリー（94a678f）でも同一の既存残差で、虚偽受理ではなくエラー番号違いの拒否。経路は配列初期化子の要素検査・castElem で、本バッチの宣言表面（宣言・代入・要素代入・引数）の外側。ケース ID は work/fix95/b-finisher-work/matrix-cases.json の定義（分岐組合せ B2〜B11×条件 T（定数真）／VT（変数真）×表面 EI（要素初期化）／EA（要素代入）×目標型）による。
   - 要素初期化 EI・アプリ CS0029 対 実 csc CS0266（42形）：B2-T-EI-byte、B2-T-EI-ushort、B2-VT-EI-byte、B2-VT-EI-ushort、B3-T-EI-byte、B3-T-EI-ushort、B3-VT-EI-byte、B3-VT-EI-ushort、B4-T-EI-byte、B4-T-EI-ushort、B4-VT-EI-byte、B4-VT-EI-ushort、B5-T-EI-byte、B5-T-EI-ushort、B5-T-EI-int、B5-T-EI-decimal、B5-VT-EI-byte、B5-VT-EI-ushort、B5-VT-EI-int、B5-VT-EI-decimal、B6-T-EI-byte、B6-T-EI-ushort、B6-T-EI-int、B6-T-EI-decimal、B6-VT-EI-byte、B6-VT-EI-ushort、B6-VT-EI-int、B6-VT-EI-decimal、B7-T-EI-byte、B7-T-EI-ushort、B7-T-EI-int、B7-T-EI-decimal、B7-VT-EI-byte、B7-VT-EI-ushort、B7-VT-EI-int、B7-VT-EI-decimal、B8-T-EI-int、B8-VT-EI-int、B9-T-EI-int、B9-VT-EI-int、B10-T-EI-int、B10-VT-EI-int。
   - 要素初期化 EI・アプリ OverflowException 対 実 csc CS0266（12形）：B8-T-EI-byte、B8-T-EI-ushort、B8-VT-EI-byte、B8-VT-EI-ushort、B9-T-EI-byte、B9-T-EI-ushort、B9-VT-EI-byte、B9-VT-EI-ushort、B10-T-EI-byte、B10-T-EI-ushort、B10-VT-EI-byte、B10-VT-EI-ushort。
   - 要素代入 EA（B11＝float/decimal 分岐）・アプリ CS0266 対 実 csc CS0029（8形）：B11-T-EA-byte、B11-T-EA-ushort、B11-T-EA-int、B11-T-EA-decimal、B11-VT-EA-byte、B11-VT-EA-ushort、B11-VT-EA-int、B11-VT-EA-decimal。
   - あわせてモデル範囲停止4形（虚偽受理ではない）：B4-T-GRoundD、B4-T-GRoundM、B4-VT-GRoundD、B4-VT-GRoundM（decimal オーバーロード実行が未対応のため停止、従来どおり）。
3. **A1 の安全側残差5件（全件列挙。いずれも土台 7067e44 でも同一の安全側挙動であることを検証レーンA1 が両ツリー実測の機械 diff で確認済み）**：(1) R33-02 隣接——setitem 構築後の `u in d` が未確定（オラクルは全世界 True）。(2) R33-12 隣接——ChainMap 本体所属 `x in d` が未確定（オラクル True。是正範囲は keys ビュー表面のみだった）。(3) R33-18 隣接——リスト remove 隣接形 `[(x, 1)].remove((1, 1))` が単一 ValueError（オラクルは分岐。従来からのリスト表面）。(4) R33-07 隣接——注釈付き引数 lambda が対応外のまま（従来挙動）。(5) CP0-2(1) 残余——衝突しうるスナップショットの values／items が未確定（`'a' in d.values()`、`(x, 'a') in d.items()`、`list(d.values())`。衝突不能なスナップショットでは回復済み）。観察1件（欠陥・後退には数えない）：ChainMap 所有者の del が両ツリーとも単一 KeyError のまま（オラクルは分岐。A1 の是正範囲＝dict 所有者の外側）。
4. **XSEM N19-03（候補として存続）**：エラー番号差（CS1950／CS0266、拒否自体は一致）。エラー番号の忠実度は従来から候補級の扱いであり、本バッチでは是正しなかった（バッチ94 CP0-6-3 の裁定を継承）。
5. **F19-10 の残余**：(object) 無括弧形の束縛差は、サイズ指定つき生成＋非空ブラケットの全形が CS0178 拒否となり実質カバーされた。候補として残るのは、初期化子形 `new int[2]{1,2}[0]`（実 csc・アプリとも受理で一致）と、object 型宣言などモデル未対応で CS0178 より前に停止する表面（虚偽受理なし）のみ。
6. **F19-11＝E-9 循環列（候補として存続）**：循環対応等値コアの設計変更を伴うため候補確定のまま存続する（バッチ93 CP0 の裁定を継承）。
7. **bparser 候補3件（第32試行 §5、全件列挙）**：UC-XPARSE-B-R33-01（三項内包の nullable の原因帰属）、UC-CFAM-CS-R33-01（暗黙変換位置の OverflowException 帰属）、UC-XPARSE-B-R33-02（番号 CS0022 対 CS0443）。いずれも未確認の候補であり欠陥化していない。
8. **asem の未確認分（全件列挙）**：asem1 の未確認3件——Power Fx の `^` 結合性、Blank()=0/"" の等値、PAD のテキスト×数値強制変換。asem2 の VBA `If Null`／`Do While Null`（一次情報が割れており実 Excel VBA が必要。A-07 truthy／falsy 全表の未確認候補1件と同一家族）。dui の未確認候補2件——全画面検索の「未対応」ヒット数の状態変化、advanced-manifest.js の 404 ノイズ。
9. **§6-9 安全側群（第32試行 §3 項目9で候補として存続）**：DIFF→UNK 化した安全側群。件数は A2 数え20件／検証レーン厳密数え22件で食い違いがあり、留保として記録する。個別列挙の正本は統合報告書94 §6-9 が指す work/fix94/a2-report.md §残差-3 であり、本報告書では個別列挙を転記していない（欠落として明記する。捏造は解消済みで合成形は全て MATCH）。
10. **FREF1-06（保持として存続）**：`(u,1) in {(u,1):'a'}` の再検出は、導出キー／値 needle の未確定群（第32試行 §3 項目11）と同家族であり保持として存続する。同群の列挙：`float(x) in {float(x):1, u:2}`／`str(x) in {str(x):1, u:2}`（オラクル全世界 True）、`'a' in {x:'a', u:'b'}`（オラクル False 単一）、`x in ChainMap({x:'a', u:'b'})`（オラクル True）がいずれも未確定（安全側）。
11. **その他の存続項目**：R33-19 の未確定引数形（Power の底0×負冪など未確定引数での may-error 印付けは未拡張。バッチ74の保持範囲。具体値形は全て是正済み）。execCarrierFor94 の世界スナップショット複製が list/tuple のみである理論上の残差（dict/set の in-place 変更の世界間漏れは対象テスト群では未発生）。台帳の精度残余（部分4行の残余セル＝§5 列挙、APP-ERROR 残存 W-FMT-6 の1件）。G-02 変異監査の生き残り4件はテスト検出力の指摘（G12-1 cmd の範囲外シフト停止が無検証／G12-2 cmd parser の深さ制限が無検証／G12-3 cmd parser の未対応 `)` 拒否が無検証／G12-4 python bisect の lo/hi 経路と hi クランプが無検証。いずれも正本の挙動は実オラクルで正しいことを確認済み）。
12. **第33試行の追加角度**：(a) G-01 のエンジン側プローブ範囲拡大——第32試行で列挙された未到達 20,002 区間（エンジン系35ファイル）へプローブ範囲を広げる。(b) C#／C++ の prose 逐条照合——第32試行の F-04 は C#／C++ の prose 逐条照合を未実施範囲として明記しており、本バッチ（CP0-4）でも実施していない。第33試行の角度として実施すること。

## §7 記録系再実行結果

- 記録コミット：a5837cd（台帳 RG-1326〜RG-1337・統合報告書95 §2〜§6・統合報告書94 §5 の CP0-3 訂正・PROGRESS／DEVELOPMENT 追随・ピン追随 F67-1／PRG-5）。
- 記録系テスト全5ファイル（tests/fix67-docs.test.js 3件、tests/muse-fix-batch4-docs.test.js 14件、tests/muse-fix-batch9-docs.test.js 12件、tests/muse-fix-batch10-records.test.js 3件、tests/muse-fix-batch11-records.test.js 3件、計35件）を記録コミット後のツリーで再実行した：**TZ=UTC 35/35 pass（fail 0）、TZ=Asia/Tokyo 35/35 pass（fail 0）** で両TZ一致。ファイル別の内訳（UTC で個別実行）も全ファイル fail 0。
- precache：記録コミット後の正本ツリーで `node scripts/precache.mjs --check --format agent` ＝ **`[]`**（記録ファイルは precache 対象外のため再生成は不要だった）。
- 総コミット数：土台 7067e44 から **44本**（製品42本＋記録1本＋本追補1本）。最終 HEAD は本追補コミットである。
- 累計台帳：**31,523件／1,337グループ（RG-01〜RG-1337）**、次の空き RG-1338、次は全角度フルラウンド第33試行。
