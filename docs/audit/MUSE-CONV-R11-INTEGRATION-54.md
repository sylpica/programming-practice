# 修正バッチ54 統合報告書（MUSE-CONV-R11-INTEGRATION-54）

- 土台：360199d（修正バッチ53 統合ビルド）
- 対象：収束判定ラウンド第10試行（22レーン全面監査、角度カタログ全角度、フェイリス（Muse）側ライン）の新規実質的欠陥39件（P1 6／P2 18／P3 15）＋観察確定1件（P2）
- 台帳：RG-873〜RG-885 を新設。累計 **29,562件／885グループ**（RG-01〜RG-885）
- 監査証拠：work/conv-r11-evidence/（COORDINATOR-LOG.md＋レーン報告書22件）

## 1. 統合の概要

第10試行は全22レーンのうち11レーンが新規ゼロで、残り11レーンから39件＋観察確定1件が出た。欠陥の主型は「バッチ53の是正の兄弟残部・不完全是正」であり、是正自体が作った回帰も1件（XPARSE-R11-01）含まれた。第9試行で確定済みの2件（バッチ52のレベルフィルタ P1＝RG-852 は実ブラウザで全17種の一覧がカタログ総数と一致することを確認、R の meanabsdev 是正は反映を確認）は解消した。derivedUnknown 相関は Power Apps 高度層（XPATH-R11-01）と C# 高度層（XPATH-R11-02）に根が残っていた。

修正は EPERM 窓（exec 経路で正本ツリー由来コンテンツの書き出しが Operation not permitted となる環境障害）のため、レーン用ツリー複製を作らず、正本ツリー内でファイルツール編集のみにより実施した。レーンはファイル集合の重ならない9レーン（PY-CORE／PY-STDLIB／CFAM／PA／CSADV／PS／IJ／R／MISC）に分割し、統合側の追随として INTEG-FIX（R 兄弟文言23関数＋テストピン2件）と R2（R 文言残部5関数）を追加した。PYENGINE-R11-12 と XPARSE-R11-03 は同一欠陥の二重計上のため、固有の修正対象は38件＋観察確定1件＝39件である。

## 2. レーン別結果（修正件数）

| レーン | 対象 | 件数 | 台帳 |
|---|---|---|---|
| PY-CORE | PYENGINE-R11-01〜05、08〜13、XPARSE-R11-04／05 | PYENGINE 16件に含む | RG-873 |
| PY-STDLIB | PYREF-A-R11-01〜04 ほか標準ライブラリ分 | 4件 | RG-875 |
| CFAM | XPARSE-R11-01／02 | 4件＋相互参照1件 | RG-874 |
| PA | XPATH-R11-01、OBS-FX-01 | 2件＋観察1件 | RG-877／RG-884 |
| CSADV | XPATH-R11-02 | （RG-877 に含む） | RG-877 |
| PS | SMALL-PS-R11-01〜03 | 3件 | RG-876 |
| IJ | IJ-R11-01／02、XPLAT-R11-02 | 2件 | RG-878／RG-880 |
| R | R-R11-01／02（＋統合追随で同根文言28関数） | 2件 | RG-879 |
| MISC | XPLAT-R11-01、JS-R11-01、SMALL-REST-R11-01、BROWSER-R11-01 | 4件 | RG-880〜RG-883 |
| 統合 | 裁定・ピン追随・記録・ゲート | — | RG-885 |

新規回帰テスト：tests/fix54-pyengine.test.js（14件）、fix54-pystdlib.test.js（21件）、fix54-xparse.test.js、fix54-powerapps.test.js（15件）、fix54-csharp-adv.test.js、fix54-small-ps.test.js（17件）、fix54-ij.test.js（7件）、fix54-r.test.js（6件）、fix54-r-sibling.test.js、fix54-misc.test.js（11件）。

## 3. 統合裁定

### 3.1 再裁定：C# 文脈キーワード（XPARSE-R11-02）——バッチ53 §3.2 の前提を訂正する

バッチ53統合報告書 §3.2 および台帳 RG-869 は「C# の文脈キーワード checked／unchecked／unsafe／stackalloc は識別子として合法（R31-N5／RG-369 の確定対照）」を前提に、監査レーンの予約語追加を除外した。第10試行の XPARSE レーンがこの前提へ異議を唱えたため、実 Roslyn csc 8.0.428（参照アセンブリ Microsoft.NETCore.App.Ref 8.0.34、証拠は work/fix54-scratch/cfam/cs/）で再裁定した。4語×4位置（局所変数・フィールド・引数・メソッド名）＝16通り全てがコンパイルエラーとなった。すなわち4語は真の予約語であり、**監査側の異議が正しく、バッチ53 §3.2 の前提が誤りだった**。4語を RESERVED_DECL_NAME.csharp と c-family.js の宣言パーサ予約語表へ復帰させ、tests/muse-fix-batch12-cs.test.js の RG-369 ピンを新裁定へ反転した（根拠コメント付き）。JS の yield／await の除外と文脈キーワード33語の受理は不変である。あわせて stackalloc の誤帰属を是正し、クラスフィールド名がどの予約語とも照合されていなかった兄弟欠陥を是正した。

### 3.2 その他の裁定

1. **DateAdd の同一性（XPATH-R11-01）**：監査側の理想集合は [0,3]（2条件が論理的に等価）だったが、修正後のモデルは異なる引数の呼び出しを独立した未確定値として扱う [0,1,2,3] であり、全ての独立未確定値と一貫する。関係等価性の推論はモデル範囲外のため、この形で是正成立とした。
2. **XPLAT-R11-01 の文字数訂正**：監査側の「27文字」は数え誤りで、列挙の実数は29文字（Pd 6＋Sm 9＋Sc／So 9＋Po 等 5）。テストは29文字全てを固定する。
3. **`is ｎｏｔ` の棄却（XPARSE-R11-04 の周辺症状）**：実 CPython 3.12.3 自身が NameError を出す（ｎｏｔ は NFKC 正規化で識別子 not になる）ため、アプリの NameError が正しい。
4. **CS1529 の部分棄却（XPARSE-R11-01 の小ケース）**：`string s = "/* not comment */";` の後の using は実 csc で CS1529（文の後の using は不正）となるため、アプリ側の拒否が正しい。
5. **テストピンの追随3件**（いずれも一次情報が製品側の新挙動を支持するため）：tests/muse-fix-batch53-small-ps.test.js の CMD-03 期待値（Learn のタブストップ文面）、tests/muse-fix-batch4-ps.test.js の R25-N3 ピン（循環ハッシュ表の新裁定）、tests/muse-fix-batch12-cs.test.js の RG-369 ピン（§3.1）。
6. **記録側の欠落への注記**：work/fix53-evidence/XFUNC-FX-FIX.md は WDL-02 の行途中で欠落しており、復元可能な原典が存在しないことを確認した。欠落範囲の正本記録は台帳 RG-862 と第10試行 XFUNC-FX 報告書 §3（25件全ての固定を確認）に残るため、当該ファイルへ欠落の注記を追記して対応した（製品欠陥ではない）。

### 3.3 統合過程で検出した相互作用（A6 PYF-04）

統合ゲートのフルスイート（UTC）で tests/muse-lane-a6-exec.test.js の PYF-04 が1件失敗した。原因は相互作用である：PYENGINE-R11-05 で dict 派生クラスのインスタンスが基底 dict 値（__ucls タグ）として表されるようになり、A6 の確定境界（dict 派生クラスが __missing__ を定義している場合は object.__missing__ を名指しして停止する）が __instance 経路でしか届かなくなっていた。土台 360199d では同テストが合格していたため、バッチ54 が作った回帰と判定した。dict 添字経路（subGet の isDict 分岐）に、キー不在時かつ派生クラスが __missing__ を定義している場合の名指し停止を復活させて是正した（__missing__ を定義しない派生クラスは実 CPython どおり KeyError）。再実行で同ファイルと PYENGINE 関係が全通過し、フルスイート両TZで fail 0 を確認した。

## 4. 棄却・保持

### 棄却（一次情報で現行挙動が正しい）

- `is ｎｏｔ`（§3.2-3）：実 CPython 3.12.3 が NameError。
- XPARSE-R11-01 の文字列内コメント記号の小ケース（§3.2-4）：実 csc が CS1529。

### 保持（一次情報で決着せず、捏造修正しない）

- JS-R11-U01：Symbol キーメソッドの読みが undefined を返す件。全種別横断の表現規約の中央裁定が必要で、一次情報だけでは決着しない（MISC レーンの保持推奨を採用）。
- UC-FX-R11-01：日付／時刻値への IsNumeric（公式 OSS は true、アプリは false）。モデル境界全体の裁定が必要。
- SMALL-PS の cmd `set "X=1" extra`：実 Windows 実測待ち（従来からの保持群と同格）。
- 従来からの保持群は不変（WDL の and／or／if 評価厳密性、isFloat('NaN'／'Infinity')、cmd pushd 表示順・CMD-31／38・MAX_PATH、PS パイプライン境界、VBA Variant 保持 Date の形状、PYENGINE の既記録境界ほか）。

### モデル境界（本バッチで新規に記録）

- Python：__ucls タグ付きサブクラスインスタンスでは、サブクラスが上書きした __repr__／__len__ が一部の表示経路で基底の挙動へ落ちる場合がある。属性エラーの文言で基底型名が出る場合がある。
- Python：利用者が decimal コンテキストの InvalidOperation トラップを無効化した場合の Fraction 左辺比較は実物と異なる場合がある。email.headerregistry.Group の repr 形式は現行維持。
- R：expand.grid の重複した "" 列名は data.frame モデルで保持できず潰れる。NULL 列と長さ0ベクトルの列は区別できない。
- Power Apps：集計のテーブル形第2引数の行式は、リテラルのみの規則が適用できない場合は評価されない（文書化済みの制限）。

## 5. ゲート結果

- フルスイート：UTC／JST の両TZとも **10,111件／pass 10,110／fail 0／skip 1**（土台の9,988件から +123件＝fix54 系の新規回帰テストと追随分）。
- native-audit：**未実施（EPERM 環境要因）**。dotnet テンプレートエンジンの csproj 書き出しが遮断され（"Access to the path '.../csharp/csharp.csproj' is denied. Operation not permitted"）、tempfile の回避策と間隔を空けた再試行（5回超）でも解けなかった。本バッチの変更に C／C++／C# の教材コード自体の変更は無く、フルスイート内の C ファミリ関係テストは全通過しているが、all_passed は主張しない。親の再検証時に窓が解けていれば実施されたい。
- コミット：**未実施（EPERM 環境要因）**。git の loose object 書き込みが遮断され（"fatal: unable to write loose object file"）、再試行でも解けなかった。全差分は作業ツリーに残存する（変更33ファイル＋新規11ファイル、HEAD は 360199d のまま）。内訳は RG-885 に明記した。
- precache：製品 JS の変更に伴い再生成した。生成器の直接書き出しは EPERM で失敗したため、生成内容を標準出力経由で取得しファイルツールで書き込んだ。生成器出力との sha256 一致（ee5d4b05…）と `node scripts/precache.mjs --check` 合格を確認した。
- F-02 再集計：**30,178 ＝ 対応 11,884／未対応 18,062／未検証 232** でバッチ53から不変（本バッチはステータスを変更していない。再集計値は実カタログから計算するテストピン（conv-r8-xdata／conv-r9-xdata／muse-batch52-mode-levels）の両TZ通過で確認）。
- レベル件数：L1 1,407／L2 2,498／L3 26,273 で不変（同上のピンで確認）。E8 列挙ピン 44,055、C-11 哨兵（res_notreal 19件）のピンもスイート内で一致。
- EPERM の影響：修正・記録は全てファイルツール経由で実施し、exec 書き込みで0バイト化した precache.js は上記のとおり再生成して復旧した。状態ファイル（親専用）には一切触れていない。GitHub 書き込みは0件。

## 6. 次の工程

本統合ビルドを対象に収束判定ラウンド第11試行（全角度カタログ）を行う。第10試行で BROWSER レーンが Chromium の環境障害（SIGTRAP）により未実施とした残部（決定的再実行、E-09／E-04 の残り、probe_06 系、P-01 の重いケース、モデルカード375pxの残り12種）は第11試行で必ず再実施する。収束の判定基準は利用者決定（2026-11-23 夜）の新基準（全角度ラウンドで新規の実質的欠陥が10件以下なら収束。ただし P1 級が出た場合は件数によらず次ラウンドを行う）に従う。二重監査の収束は未宣言。
