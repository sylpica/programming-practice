# EXP-E11-REST：拡張ブロック E11 報告書（残りの種別の未対応の棚卸しと対応化）

- 実施日：2026-11-19
- 作業ツリー：`work/exp-e11-rest/`（正本 repo-reffix のクローン、起点 HEAD df9ca59＝修正バッチ29 統合時点）
- 触っていないもの：台帳（consolidated-residual-register.md）、状態ファイル、precache（統合時に親が実施）。GitHub 書き込みなし。
- 証拠の強さ（全体）：VBA／ImageJ とも**実ランタイムは無い**。証拠は一次資料（Microsoft Learn／MS-VBAL 相当の VBA-Docs、ImageJ 公式 functions.html と本体ソース Functions.java 等）のみで、実 Excel／実 ImageJ での照合はしていない。対応化した全項目の caution にその旨を明記した。

## 1. 実測母数と結果（種別ごと）

母数はアプリ自身の loadAdvanced＋mergeCatalog 経路で実測した（起点時点の実測。依頼時の見立てとは VBA 89→79、ImageJ 44→48 の差があった）。

| 種別 | 高度差分母数 | 未対応（前） | 対応化 | 未対応（後） | 未検証 |
|---|---|---|---|---|---|
| VBA | 201＋override 10＝211 | 79 | **28** | 51 | 0 |
| ImageJ | 365＋override 33 | 48 | **4** | 44 | 4（E2 残置） |
| PowerShell | 317 | 189 | 0 | 189 | 28（E2 残置） |
| AutoHotkey | 405 | 307 | 0 | 307 | 0 |
| cmd | 303 | 269 | 0 | 269 | 0 |
| UI.Vision | 108 | 44 | 0 | 44 | 0 |
| Power Apps | 193 | 52 | 0 | 52 | 4（E2 残置） |
| JavaScript | 489 | 161 | 0 | 161 | 6（E2 残置） |
| Power Automate WDL | 137（基礎カタログ） | 21 | 0 | 21 | 0 |

合成総数への影響（統合時の再計測で確定）：対応 9,864→9,896（+32）、未対応 13,425→13,393（−32）、未検証 1,303 不変、総数 24,592 不変。F-02 異常は全種別 0（自ツリー再計測で problems 0 を確認）。

## 2. VBA：メモリ内ファイルモデルによる対応化（28件）

E5（C stdio）の前例と同じ「メモリ内ファイルモデル」を VBA 基礎エンジン（js/engine.js）に実装した。単一エンジン原則のため簡易モードでも同じコードは同じ結果になる（モード差は従来どおりカタログ側のみ）。

### 対応化した項目

- 関数10件：EOF、FileAttr、FileDateTime、FileLen、Input、Loc、LOF、Seek（関数形）、Spc、Tab
- 文15件：Open、Close、Reset、Print #、Write #、Input #、Line Input #、Width #、ChDir、ChDrive、FileCopy、Kill、MkDir、Name、RmDir（Seek の文形も実装したが、Seek は関数・文を統合した1項目のため項目数では関数側に数える。内訳は 関数10＋文15＋override 3＝28）
- override 3件：Dir、GetAttr、SetAttr
- 基礎項目の随伴変更（状態は元々 supported、文面のみ）：FreeFile、CurDir は「実行時に決まる値」扱いをやめ、モデルの確定値を返すようになった。caution と syntax を実態に合わせて書き換え、個票 docs/audit/reference-r2.json の該当2行も同期した（fields 差し替え＋sha256 を正規方式で再計算）。

### モデルの前提（各項目の caution に開示済み）

- 実行開始時は空（ファイルもフォルダも無い）。実ファイルには触れない。
- ファイル内容は文字列で保持し、位置・長さは**文字数＝バイト数**として数える（日本語文字も1文字=1。実ファイルの CP932 バイト数とは異なる場合がある）。
- 書き込みは即時反映（バッファなし）。仮想ドライブは A〜Z が存在するものとして扱う。UNC パスはカレントドライブのルート相対として扱う。
- Open の対応モードは Input／Output／Append のみ。Access／ロック指定は受理するが単独実行モデルでは無効果。
- Dir の列挙順は名前順に固定（実ファイルシステムの列挙順は環境依存）。
- 日付はシリアル数値で保持するため、Write # は日付値を数値として書き込む（実 VBA の #yyyy-mm-dd hh:mm:ss# 形式にはならない）。
- FileDateTime は日時をモデルが保持しないため、存在するファイルでも「実行時に決まる値」を返す。FileAttr の returntype=2（OS ハンドル）も同様。

### 実装の要点

- 字句：`#` をトークンとして受理し（日付リテラルは従来どおり名指しで停止。ISO 形式 #yyyy-mm-dd# の判定も追加）、`;` を演算子として受理。文名ベースの旧 # 停止メッセージは、文・式側の解釈に置き換えた。
- 式：ファイル番号ノード（filenum）を新設し、`Input(5, #1)`、`Close #1`、`As #1` を一様に処理。
- 出力リスト：Print #／Debug.Print 共通の項目解析（式／Spc／Tab／空項目＋区切り保持）。ファイルでは「,」=14桁ゾーン送り、Debug.Print では従来表示（", " 連結）を不変に保った。末尾区切りは改行しない。
- エラーは実 VBA の番号で返す（52／53／54／55／58／62／63／67／68／74／75／76 等）。On Error Resume Next＋Err.Number でも受け止められることをテストで確認。
- 終了時の状態表示に「ファイルの内容」グループを追加（js/types/vba/index.js）。

### 判定事項（一次資料で確定できず、モデル裁定として開示）

- Close で未オープンの番号を指定した場合と、Dir の列挙終了後の継続呼び出しはエラー52とした。
- 同一パスの二重オープンは Input＋Input の組み合わせだけ許可した（Learn の記述の解釈）。
- Input 関数の残量不足はエラーにせず残り全部を返すとした（シーケンシャルモードの扱い）。
- SetAttr は「指定した属性の組み合わせへの置き換え」とした（vbNormal で全クリアになる実挙動と整合）。
- Kill／RmDir／ChDrive／FileCopy の一部エラー番号（55／75／68 等）は状況からの判定。
- Seek で末尾より後ろへ移動して書くと隙間をヌル文字で埋める。

### 残置（未対応のまま、理由を具体化）

- Get／Put：レコードのバイト表現（型ごとの格納形式）を一次資料だけでは確定できないため未対応。Open For Random／Binary も同じ理由で実行時に名指しで停止する。
- Lock／Unlock：他プロセスとの排他制御であり、単独実行モデルでは効果を観測できないため未対応（理由文をこの内容に具体化した）。

## 3. ImageJ：前提誤りの発見による対応化（4件）

- 発見：`setTool` は高度エンジン側で既に実装され現在のツールを状態に保持していたが、`toolID` と `IJ.getToolName` は「現在選択中のツールはモデルに無いため」という**誤った前提**で未対応登録されていた（E3 の cmath と同じ構図）。
- 対応化：toolID、IJ.getToolName、String.copy、String.paste。
  - ツール名⇔ID の対応は Functions.java の setTool 文字列分岐と公式 functions.html から確定した18名分を実装。名前指定時はその名前を返す。
  - Toolbar.java は入手できなかったため、ID 指定時に名前が一意に決まらないスロット（1=oval/elliptical、4=line/arrow、10、15〜21）は IJ.getToolName を未確定値のままにした（推測で返さない）。
  - 認識できないツール名は実 ImageJ どおりエラー（Unrecognized tool name）で止める。
  - String.copy は実行内クリップボードへコピー（Functions.java どおり引数の文字列を対象とし、戻り値は未確定値＝null 相当）。String.paste は実行内コピーがあればそれを返し、無ければ実クリップボード（環境状態）のため未確定値。
  - String.copyResults は結果表の選択状態と Input/Output オプションに依存するため未対応のまま、理由をその内容に具体化した。
- 既知の残件：括弧なしの `String.paste` は基礎エンジンのドット名評価経路では未確定値になる（String.buffer と同じ既知の癖。簡易モードでも同挙動のためモード間不整合ではない）。項目 caution に「String.paste() の形で使うこと」を明記した。

## 4. 対応化しなかった種別と理由分類

いずれも「一次資料で裏付けられるが、モデルの基盤が無い／ホスト状態が本質」で、無理な対応化は誤対応化のリスクが利益を上回ると判断した。理由文は全件が項目固有または機構ファミリー単位で具体的に書かれていることを点検済み（汎用文の使い回し・空欄なし）。

- **PowerShell（189件）**：ホスト／セッション／リモーティング／プロセス／サービス／ネットワーク／セキュリティ状態のコマンドレット群と、基礎文法側の演算子（リダイレクト、&&／||、??=、?.、?[]、::、&）。Format 系は表示ホストの整形エンジン依存（Format-Hex も同族として残置）。Get-TimeZone は固定できないホスト情報、Select-Xml は XML DOM が必要、New-TemporaryFile はランダム名が本質。実 pwsh が無い前提で E2 の保守方針を継続した。代表残置（Format-Table）が理由付きで停止することを実走で確認。
- **AutoHotkey（307件）**：関数オブジェクト／コールバック、列挙子、オブジェクト内部（ポインタ・参照カウント・容量）、GUI、入力フック、タイマ、OS 情報。Goto は基礎文法側。EnvGet／EnvSet はホスト環境変数。
- **cmd（269件）**：Windows 外部プログラム群と DiskPart／DiskShadow のサブコマンド群（実 OS・実ディスクが本質）。
- **UI.Vision（44件）**：エンジンがパス列挙モデルのため、gotoIf／gotoLabel は製品でも非推奨とされるラベルジャンプであり、実装するとモデル中核の不変条件を壊す（既存の停止理由もその旨を明記）。残りはブラウザ／デスクトップ／OCR／視覚照合のホスト項目。
- **Power Apps（52件）**：データソース接続、デバイス信号、AI 連携、ホスト／コントロール項目。`As` は fx 文法側。Color 列挙はメンバーアクセスの構文基盤が無いため残置。
- **JavaScript（161件）**：コールバックを要する Array メソッド群（エンジンに関数値が無い）、イテレータプロトコル、プロトタイプオブジェクト自体の同一性、非同期、Atomics／SharedArrayBuffer、DisposableStack、Function コンストラクタ／eval、call／apply／bind。いずれも基礎エンジンの値モデルの構造的限界。
- **Power Automate WDL（21件）**：全件がワークフロー実行時コンテキスト（item／items／trigger／outputs／body／actions／variables／parameters／workflow 等）で、理由は既に項目固有に具体的。代表項目 triggerBody が理由付きで停止することを実走で確認。

## 5. ブロック内監査（別手法による再照合）

- **VBA example 実走マトリクス**（既存テスト adv-b4-audit-vba）：全211件の example を実走し、対応＝実行可／未対応＝停止 を全件確認。対応化28件の example はすべて自己完結（空のモデルで完走）する形に書き換えた。
- **宣言↔ハンドラ双方向照合**（同テスト）：対応関数と advancedBuiltins の一致を再確認。E11 の実装形態に合わせて照合範囲を精密化（文ノード実装の16件、出力リスト専用の Spc／Tab、基礎項目のための CurDir／FreeFile ハンドラを注記付きで除外）。結果は 91＝91 で一致。
- **新規テスト**：tests/exp-e11-vba-files.test.js（16件：Write #／Input # 往復、ゾーン・Spc・Tab、EOF ループ、Append＋Seek、Dir 列挙と属性フィルタ、FS 文とエラー番号、Random／Binary・Get／Put／Lock の名指し停止、Debug.Print 出力リスト、日付リテラルの停止）と tests/exp-e11-imagej.test.js（9件：ツール名18件の往復、ID 指定、未選択、誤名エラー、クリップボード往復、copyResults の停止）。
- **残置理由の点検**：全種別の未対応項目について caution／理由文の重複度を機械点検し、項目固有または機構ファミリー単位の具体性を確認（空欄・汎用文の大量使い回しなし）。
- **誤対応化ゼロの確認**：対応化した全件は一次資料の規則と実装の一致をテストで固定し、上記マトリクスで「対応と宣言した項目が実際に動く」ことと「未対応と宣言した項目が正直に止まる」ことの両方向を確認した。

## 6. 既存ピンの更新（全て根拠付き。期待値の弱体化ではない）

| ファイル | 更新内容 | 根拠 |
|---|---|---|
| tests/adv-b4-vba-data.test.js | 内訳 対応132／未対応79 → 160／51。Seek の両形未対応の固定を両形対応へ | E11 対応化28件 |
| tests/adv-b4-audit-vba.test.js | 内訳ピン、ハンドラ照合（81→91、範囲精密化）、F-03 未対応関数一覧から対応化10件を除外 | 同上 |
| tests/adv-b4-vba-eng.test.js | 環境依存の名指し停止一覧から Dir／GetAttr／FileLen を除外 | モデル内で確定するようになった |
| tests/adv-b3-imagej-pure.test.js | String.copy／paste の停止ピンを往復・未確定値の挙動ピンへ | E11 対応化 |
| tests/muse-fix-batch8-vbasweep.test.js | Dir の例が停止するピンを B4 裁定と同じ例外扱いへ。GetAttr／Dir／SetAttr の名指し停止ピンを「53 で正直に停止／空モデルで実行可」へ | 単一エンジン原則の既存裁定パターン |
| tests/muse-fix-ref-vba.test.js、tests/muse-fix-vba.test.js（RG-24） | 括弧なし CurDir／FreeFile の「実行時に決まる値」ピンを確定値（C:\／1）へ。他の6件（Time／Rnd／Timer／Command／DoEvents／IMEStatus）は不変 | モデルが値を確定するため |
| docs/audit/reference-r2.json | CurDir／FreeFile の caution 同期＋sha256 再計算（2行） | 基礎項目の文面変更に伴う個票同期（従来の保守手順） |

なお adv-b4-audit-vba の F-03 文テスト（Open／Close／Print #／Input #／Seek／Write # は黙って通らず停止する）は**無変更で合格**した。空のモデル・未オープン番号では全6文が実行時エラー（53／52）で正直に停止するためである。

## 7. ゲート結果（自ツリー、npm test）

- テスト総数：7,692（バッチ29時点）→ **7,717**（+25＝新規 E11 テスト）。
- UTC（修正後・最終）：7,717件／pass 7,714／fail 2／skip 1。
- JST（修正後・最終）：7,717件／pass 7,715／fail 1／skip 1。
- fail の内訳は両環境ともパス上限系の時間依存テスト（cmd path cap、powershell path explosion）のみ。これらは実行時間 10 秒の壁を全スイート実行時の CPU 競合下で超えたもので、**単体実行では自ツリー・pristine な df9ca59 対照ツリーの双方で合格**（実測 4.3〜6.1 秒）を確認済み。環境要因のフレークであり、E11 の変更による回帰ではないと裁定する（変更は VBA／ImageJ のみで、cmd／PowerShell のエンジンには触れていない）。

## 8. 統合への申し送り

- 期待する台帳記録：RG-693／修正バッチ30／MUSE-EXP-INTEGRATION-8（親の採番に従う）。
- precache：js/engine.js、js/content.js、js/types/vba/*、js/types/imagej/* の変更と新規テストファイルがあるため、統合時に `node scripts/precache.mjs` の再生成と --check が必要（ブロック内では再生成していない）。
- FreeFile／CurDir は基礎項目の文面変更（状態変更なし）。個票 reference-r2.json は同期済み。
- js/types/vba/index.js の usedReferences 除外コメント（# を含む項目名を登録しない理由）は、除外自体は維持しつつ理由文面を実態に合わせて更新済み。
- 既知の残件（収束フェーズで扱う候補）：括弧なし String.paste の評価経路の癖（ImageJ）、Get／Put と Random／Binary（バイト表現の確定が前提）、Lock／Unlock。
