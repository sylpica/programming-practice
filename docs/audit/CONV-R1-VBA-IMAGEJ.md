# CONV-R1-VBA-IMAGEJ: 拡張後の収束判定ラウンド1（VBA／ImageJ レーン）報告書

- 担当: 収束判定ラウンド1・VBA／ImageJ レーン（subagent）
- 土台: 正本 `repo-reffix` HEAD **b582758**（修正バッチ35統合済み）を `git clone` で複製した自ツリー `work/conv-r1-vba-imagej/`
- 対象: Excel VBA 種別と ImageJマクロ種別（基礎＋高度差分）。重点は E11（VBA メモリ内ファイルモデル＝関数10＋文15＋override 3、実 VBA エラー番号での停止、「ファイルの内容」グループ表示、FreeFile／CurDir の確定値化／ImageJ の setTool getter 是正4件）
- 共有ファイル（台帳・PROGRESS・DEVELOPMENT・precache・状態ファイル）には触れていない。GitHub 書き込みなし。precache は再生成していない。
- 結論: **新規の実質的欠陥 4件**（VBA 3件・ImageJ 1件）を発見し、自ツリーで修正＋回帰テスト追加済み。台帳 RG-696 等の登録済み残件・観測・裁定は新規欠陥に数えていない（裁定どおり実装されていることも個別に確認した）。

## 1. 新規欠陥と修正

### D-1（VBA）Input # が #ERROR# フィールドで読み取り自体を失敗させていた

- 実測（修正前）: `Write #1, CVErr(2042)` で書いたファイルを `Input #1, x`（x は Variant）で読むと、エラー 2042「ファイルに #ERROR# 形式の値が記録されています」で停止した。Write # → Input # の往復が一方通行だった。
- 一次情報: Microsoft Learn「Input # statement」の変換表は `#ERROR errornumber#` → 「errornumber（変数はエラーとしてタグ付けされた Variant）」と明記し、**代入される**のが正本。エンジン側の前提とも整合する（`x = CVErr(2042)` の代入・`IsError`・`Debug.Print x`→「Error 2042」は従来から正常動作を実測）。
- 台帳 RG-696 の裁定一覧に #ERROR# の扱いは無い（未登録事項）。
- 修正（`js/engine.js` の `convertInputField`）: Variant 変数へは CVErr と同じ表現 `{kind:"err", code}` を代入する。Variant 以外の型付き変数へはエラー値を代入できないため、エンジン自身の代入規則（`Dim s As String: s = CVErr(2042)` → 13 を実測）と一致させ、型不一致（13）で止める。
- 回帰テスト: `tests/conv-r1-vba-imagej.test.js`（代入・IsError・表示・Write # への往復・型付き変数で 13）。

### D-2（VBA）Print #／Debug.Print の Tab が「現在位置とちょうど等しい桁」でも改行していた

- 実測（修正前）: 行頭で `Print #1, Tab(1); "a"` が `"\r\n" & "a"` を書き、`Tab(0)` も同様に改行した。「ab」の直後（現在位置3）で Tab(3) を指定しても改行した。
- 一次情報: Microsoft Learn「Tab function」—「現在の印刷位置が n **より大きい**ときだけ次の行の n 桁目へ進む」「n が 1 未満なら 1 桁目へ移る」「最も左の印刷位置は常に 1」。リファレンス項目 Tab の caution（「現在の位置より小さい桁を指定すると次の行へ進みます」）も同じ規則を述べており、文面ではなく実装側のずれだった。
- 原因: `js/engine.js` の `makePrintWriter.tab` の改行条件が `target <= col`（0始まり桁数との比較で等号を含む）になっており、「現在位置 == n」を「現在位置 > n」と誤判定していた。
- 修正: 条件を `target < col` へ是正し、根拠をコメントに明記。ファイル出力と Debug.Print の双方が同じライタを使うため両方に効く。
- 回帰テスト: Tab(1)／Tab(0) の行頭、位置と等しい Tab、小さい桁での次行（従来正しかった挙動の保持）、Debug.Print 側。

### D-3（VBA）読み取り専用ファイルへの書き込み系操作が無言で成功していた

- 実測（修正前）: `SetAttr "r.txt", vbReadOnly` の後に `Kill "r.txt"` が成功してファイルが消え、`Open "r.txt" For Output` が成功して内容が切り捨てられた。
- 一次情報: Microsoft Learn「Permission denied (Error 70)」—「You tried to open a write-protected file for sequential **Output** or **Append**」がエラー70の原因として明記。Kill については Learn の Kill 文ページは開いているファイルのエラーだけを挙げるが、実 VBA の作法（削除前に SetAttr で属性を外すのが定石。E11 の既存テストも Kill の前に vbArchive へ戻している）および Win32 DeleteFile が読み取り専用を拒否することから、エラー70で止めるのが正しいと判断した。台帳 RG-696 は Kill／FileCopy の一部エラー番号を「状況からの判定」と登録済みで、本件はその判定の延長である。
- 修正（`js/engine.js`）:
  - Open: mode が Output／Append で対象が読み取り専用なら 70（Input は従来どおり可）。
  - Kill: 対象（ワイルドカード一致分を含む）に読み取り専用があれば 70。開いているファイルの 55 チェックの後に判定し、削除は行わない。
  - FileCopy: コピー先が読み取り専用で存在する場合は上書きせず 70。
- 回帰テスト: Kill（70／属性を外せば削除可）、Open Output／Append（70）・Input（可）、FileCopy（70）。

### D-4（ImageJ）IJ.getToolName の返却名が Toolbar.java の getName と食い違っていた

- 前提の変化: E11 は「Toolbar.java が入手できなかったため」ID スロット 1／4／10／15〜21 の返却名を未確定値とし、名前指定時は渡した名前をそのまま返していた。本ラウンドで公式リポジトリ（imagej/ImageJ master）の `ij/gui/Toolbar.java` を入手し、getName／setTool の実装を一次情報として確定できた。
- 実測された誤り（いずれも Toolbar.getName が正本）:
  1. `setTool("elliptical")` → IJ.getToolName() が `"elliptical"` を返した。正しくは `"ellipse"`（getName の OVAL＋ELLIPSE_ROI 分岐）。単一ステップで確定する誤値。
  2. `setTool("multipoint"); setTool(7)` → `"point"` を返した。正しくは `"multipoint"`（同じ実行内で確定したバリアントが優先）。
  3. `setTool("roundrect"); setTool(0)` → `"rectangle"` を返した。正しくは `"roundrect"`。
  4. `setTool("arrow"); setTool(4)`／`setTool("brush"); setTool(1)` は未確定値だったが、実行内でバリアントが確定しているためそれぞれ `"arrow"`／`"brush"` が返るべきもの。
  5. 範囲外の数値 `setTool(99)`／`setTool(-1)`／`setTool(22)` がツール状態を上書きし、以後の toolID／IJ.getToolName が未確定値になっていた。Toolbar.setTool(int) は範囲外を無言で無効化する（現在のツールは変わらない）。
- 修正:
  - `js/types/imagej/engine-advanced-state.js`（setTool）: 名前指定時に getName の正規名を保持（elliptical→ellipse）し、スロット共有バリアント（rect／oval／line／point）を `S.__toolSub` に記録する。数値指定が 0〜21 の範囲外なら状態を変更せず、ステップ説明も「切り替わりません」と正直な文言にした。
  - `js/types/imagej/engine-advanced-pure.js`（IJ.getToolName）: ID 指定時は `__toolSub` に実行内確定したバリアントがあればそれを返し、無ければ従来の byId 表（0→rectangle／7→point 等）と未確定値（1／4 の素の ID 指定・10・15〜21）を維持する。E11 の既存ピン（素の setTool(1)／(4) は未確定値）は不変。
  - `tests/exp-e11-imagej.test.js`: 往復ピンの `['elliptical','1','elliptical']` を一次情報どおり `'ellipse'` へ是正（期待値の誤りの修正であり、アサーションの削除・弱体化ではない。ファイル冒頭に是正の経緯を明記）。
  - `js/types/imagej/reference-advanced.js`: IJ.getToolName 項目の caution を新しい根拠（Toolbar.java を入手済み）と挙動（実行内確定バリアントの返却、ellipse の返却名）に合わせて更新。
- 回帰テスト: `tests/conv-r1-vba-imagej.test.js`（ellipse 返却名、複合系列5件、素の ID 指定の未確定値の保持、範囲外 setTool の無効化）。

## 2. 欠陥と判断しなかった候補（再確認メモ）

- **setTool("oval")／("ellipse")／("rotrect")／("color") の受理**: 実 ImageJ の Toolbar.setTool(String) は部分文字列マッチでこれらも受理するが、公式 functions.html の setTool 名称一覧はモデルが実装する18名ちょうどであり、アプリの宣言（項目 caution「表に無い名称はエラー」）とも一致する。文書化された語彙を正とする E11 の方針を維持し、欠陥としない。
- **setTool(10) の実挙動**: Toolbar.setTool(int) は 10（UNUSED）を 15（CUSTOM1）へ読み替えるが、15 の名前は導入済みマクロツール依存の環境状態であり、functions.html も 10 を「unused」とする。E11 の未確定値の裁定を維持する。
- **Print # の日付**: 日付リテラル自体が名指し停止（既存ピンあり）で、日付値は CDate 等を通じてシリアル数値として保持される（実測: Print #／Write #／Debug.Print とも「45980」）。台帳登録済みの前提「日付はシリアル数値で保持する」の一貫した帰結であり、Write # 項目の caution にも開示済み。欠陥としない。
- **Open の二重オープン規則**: Learn Open 文には「Binary／Input／Random では別番号で開き直せる」とあるが、台帳登録済みの裁定は Input＋Input のみ許可。本ラウンドでは裁定を覆す材料（実ランタイム照合）が無いため、登録済み裁定を維持し新規欠陥に数えない。
- **Dir の括弧なし呼び出し**: `Debug.Print Dir`（括弧なし）はエンジン全体の字句規則で変数として評価され "" を返すが、`Dir()` 形では列挙終了後の継続呼び出しが裁定どおりエラー52になることを実測で確認した。括弧なし形は全関数共通の基礎エンジンの規則であり、E11 の範囲外として扱う。
- **String.append の数値引数**: 一見 String.copy と非対称に見えたが、原因は読み戻しに使った String.buffer（括弧なしドット名）が台帳登録済みの既知の癖で未確定値になるためで、append 自体は正常だった。欠陥なし。
- **Loc の 127 バイト境界**: Learn の定義「Current byte position divided by 128」とモデルの floor(pos/128) は一致。指摘事項なし。

## 3. 実施した検証（角度カタログ対応）

### 実施した角度

| 角度 | 実施内容 |
|---|---|
| A-01 一次情報照合 | Learn の Input #／Print #／Write #／Tab／Spc／Error 70／Kill／Open／EOF／Loc／Seek 各ページと、ImageJ 公式 functions.html、Functions.java、本ラウンドで新規に入手した Toolbar.java を項目単位で照合。D-1〜D-4 はすべてこの角度で確定した。 |
| A-04 型変換テーブル（実物のない言語） | Input # のフィールド分類（#NULL#／#TRUE#・#FALSE#／#日付#／#ERROR#／数値／文字列）と変数型への変換表を Learn の表と全行照合。#ERROR# 行の欠陥（D-1）を検出。 |
| A-14 非決定要素の宣言一貫性 | 内容未確定ファイルに対する LOF／EOF／Input #／Line Input # が全表面で未確定値として一貫することを実測（捏造なし）。 |
| A-16 日付・時刻と書式化 | Input # の日付フィールド→シリアル値（2025-11-19 13:30 = 45980.5625 を暦計算と突合）、CDate の各表面での表示を照合。 |
| A-17 値表示形式の体系照合 | Print # の Boolean／Null／Empty／Error の表示形式を Learn と照合（全て一致）。「ファイルの内容」グループの表示（未確定は「（内容は未確定です）」）の正直さを確認。 |
| B-01／B-13 パーサ受理・退化入力 | Print # 末尾カンマ、Print #1,（空行）、Write # 空リスト、Dir の空パターン等を受理・挙動の両面で確認。 |
| B-09／B-10 エラー文言・番号 | ファイル系の主要エラー番号（52／53／54／55／62／63／67／70／75／76）をプローブで実測し、Learn／台帳裁定と照合。 |
| B-16 Unicode・日本語文字列 | 日本語文字列の Write #／Input # 往復と Len（文字数）を実測。 |
| C-03 パスごとの最終状態の正直さ | 未確定条件で分岐した2パス間でファイル状態が隔離されること（片方だけにファイルが現れる）を実測。 |
| C-07 合成プログラム検証 | Open→書込→Close→再Open→読込の系列、Close 複数番号の部分処理（エラー箇所で止まり後続は開いたまま）、setTool の名前→ID 複合系列（D-4 はこの角度で検出）。 |
| C-10 組み込み関数バッテリー | E11 の VBA 関数10件＋ImageJ 4件に典型値・境界値（0／1／範囲外／未確定値引数）を実測。 |
| C-12 宣言と振る舞いのマトリクス | ImageJ 高度差分398件の example を自作スクリプトで全件実走: 対応項目が未対応／未検証として停止する例はゼロ。未対応項目の停止は名指し停止または example 断片の未定義変数による先行停止で説明が付くことを個別確認。VBA 211件は独立監査テスト（adv-b4-audit-vba）が全スイート内で実施。 |
| C-14 実行の独立性 | 実行ごとの初期状態（ファイル・クリップボード・ツール状態）が漏れないことをプローブで確認。 |
| F-01 関数挙動の全数検証 | 対象を E11 で変更された項目（VBA 28件＋随伴2件、ImageJ 4件）に絞り、ケース分類 (a) 典型 (b) 境界 (c) 異常 (d) 組み合わせで実測。D-1〜D-4 はこの角度の (b)(c)(d) から出た。 |
| F-02 リファレンス完全性 | 母数の再確認（VBA 全体539＝対応478／未対応61、高度差分211＝対応160／未対応51。ImageJ 全体566＝対応513／未対応49／未検証4、高度差分398・未対応44）は全スイート内のカタログ照合テストで再検証（§4）。宣言↔ハンドラ双方向照合は VBA 側 91＝91 を adv-b4-audit-vba が固定。 |
| F-04 リファレンス文面の正確性 | Tab／Input #／Print #／Write #／Kill／Open／FreeFile／CurDir（VBA 側）と setTool／IJ.getToolName／toolID／String.copy／String.paste（ImageJ 側）の syntax・description・caution を一次情報と挙動で照合。Tab 項目の文面は正しく実装が誤り（D-2）、IJ.getToolName 項目の caution は根拠の変化に合わせて更新した。 |
| M-01 エラーメッセージ全数監査（対象範囲内） | 本ラウンドで新規・変更した文言（70 の3件、範囲外 setTool のステップ文言）が実際の原因を指すことを再現で確認。Tab の虚偽改行は「起きていない効果」をファイル内容に書く問題として D-2 で処理。 |
| N-01 処理結果の日本語説明の正確性（対象範囲内） | setTool のステップ文言が範囲外時に「切り替えます」と主張しないよう是正。Open／Kill／Print # の note が実際の状態変化と一致することをプローブの最終状態で照合。 |
| E-07 テスト実測 | 自ツリーで `npm test` を UTC／Asia/Tokyo の両TZで実行（§4）。 |
| E-09／X-01 表示安全性 | 描画経路は el()＋textContent で HTML として解釈されないことをコードで再確認。本ラウンドで追加した文面は caution 1件のみで同じ経路を通る。 |

### N/A とした角度（理由）

| 角度 | 理由 |
|---|---|
| A-02 ブラインド再導出 | 対象はテンプレート。本レーンの範囲はエンジン項目（E11 差分）であり、テンプレートは他レーンの担当。 |
| A-03 差分ファジング対実物 | VBA／ImageJ は実ランタイムが無いことが台帳登録済みの前提。一次情報照合（A-01／A-04）で代替した。 |
| A-05〜A-13（式・演算子の意味論群） | E11 差分外（基礎エンジンの式評価は不変）。Input # の変換に触れる部分は A-04 で実施。残りは全スイートを裏付けとする。 |
| A-15 入力の意味論 | 両種別とも入力モデルを持つテンプレートは本レーン範囲外。 |
| A-18 ナレーション表記の一貫性 | 機械走査は全種別横断の角度。本レーンでは対象範囲の文言を N-01／M-01 として実施した。 |
| B-02〜B-08、B-11、B-14、B-15、B-17 | パーサ／字句の角度。E11 は出力リスト解析以外の字句・構文を変更しておらず、その表面は B-01 で実施。残りは全スイートを裏付けとする。 |
| C-01、C-02、C-04〜C-06、C-08、C-09、C-11、C-13、C-15、C-16 | パス列挙・テンプレート・UI の角度で E11 差分外。C-03／C-07／C-14 は実施済み。 |
| D群（D-01〜D-17） | UI・表示・連携の角度。本レーンはエンジン意味論のみで UI の変更が無い。実ブラウザ確認は統合フェーズ／他レーンの担当。 |
| E-01〜E-06、E-08、E-10、E-11、S-01、P-01 | 保存・公開・基盤の角度。本ラウンドで保存形式・公開物・性能特性に変更なし。precache はレーン規則により再生成していない（E-02 の precache 照合は §4 で分離報告）。 |
| F-03 用語集の正確性・完全性 | E11 は両種別の用語集を変更していない。差分外。 |
| T-01 テンプレート説明の正確性 | テンプレートは本レーン範囲外。 |
| J-01 日本語文面の校正 | 全面校正は横断角度。本ラウンドで書いた文言（報告書・caution・ステップ文言・エラーメッセージ）は送信前に読み返して点検した。 |
| A-01（アクセシビリティ） | UI 変更なしのため対象外。 |
| D-17 文書ドリフト | 台帳・PROGRESS・DEVELOPMENT は共有ファイルで本レーンは触れない（親の統合工程で照合）。 |

## 4. ゲート結果

自ツリーで全スイート（251ファイル）を UTC／Asia/Tokyo の両TZで実行した。全件一括実行は本環境（共有 1.5 CPU、他レーン並行）ではランナーが途中で打ち切られる事象があったため、ファイルを3バッチに分けて全ファイルちょうど1回ずつ実行し、合算した（内訳は下表。バッチ分割は実行順序のみの変更で、テスト内容・件数は不変）。

| 環境 | バッチ1（84ファイル） | バッチ2（84ファイル） | バッチ3（83ファイル） | 合計 |
|---|---|---|---|---|
| UTC | 4,262件・fail 1・skip 1 | 1,692件・fail 0 | 1,828件・fail 1 | **7,782件・pass 7,779・fail 2・skip 1** |
| Asia/Tokyo | 4,262件・fail 1・skip 1 | 1,692件・fail 0 | 1,828件・fail 1 | **7,782件・pass 7,779・fail 2・skip 1** |

- 総数 7,782件は、土台（バッチ35時点）の 7,770件＋本ラウンドの新規回帰テスト12件と一致する。
- fail 2件は両TZとも同一で、いずれもパス上限系の時間依存テストである:
  - `cmd path cap is explicit and never exceeds the common 2000 paths`（tests/cmd.test.js、実測 10.0〜10.1秒＝テスト自身の10秒の実時間予算に到達）
  - `powershell path explosion emits a notice at the shared 2000 path cap`（tests/powershell.test.js、同上）
- フレーク裁定: 両テストは自ツリーでの単体実行で合格する（cmd＋CFN ファイル 64件・PowerShell 104件を実測）。さらに cmd path cap は **無変更の土台ツリー（b582758）でも3ファイル実行で失敗** することを対照で確認した。E11 統合時にも同2件が「CPU 競合下の環境性フレーク」と台帳に記録されているクラスであり、本ラウンドの変更（VBA エンジンと ImageJ のみで cmd／PowerShell のエンジンには触れていない）による回帰ではないと裁定する。
- skip 1件は adv-b4-r-data2 の物理照合スキップ（修正バッチ21で明示された既知のスキップ）で、本ラウンドと無関係。
- precache に関する失敗は無かった（本ラウンドはアプリ側のファイル追加が無く、新規テストファイルはアプリの起動閉包外。precache はレーン規則どおり再生成していない）。
- 新規回帰テスト12件と、修正の影響範囲にある既存テスト（E11 の VBA 16件＋ImageJ 9件）は単体でも全通過を実測した。

## 5. 変更ファイル一覧

- `js/engine.js`: D-1（Input # の #ERROR# 代入）、D-2（Tab の改行条件）、D-3（Open／Kill／FileCopy の読み取り専用チェック）
- `js/types/imagej/engine-advanced-state.js`: D-4（setTool の正規名・バリアント保持・範囲外の無効化）
- `js/types/imagej/engine-advanced-pure.js`: D-4（IJ.getToolName のバリアント解決と根拠コメント）
- `js/types/imagej/reference-advanced.js`: IJ.getToolName 項目の caution 更新
- `tests/exp-e11-imagej.test.js`: elliptical 往復ピンの是正（期待値の誤りを一次情報で修正）と経緯コメント
- `tests/conv-r1-vba-imagej.test.js`: 新規（回帰テスト12件）
- `docs/audit/CONV-R1-VBA-IMAGEJ.md`: 本報告書

## 6. 親への申し送り

- 本レーンの修正は基礎エンジン（js/engine.js）に触れるため、統合時は他レーンのツリーとの競合に注意（対象は convertInputField／makePrintWriter.tab／Open・Kill・FileCopy の各 case で、いずれも E11 ファイルモデル内の局所変更）。
- Toolbar.java の入手により、E11 が「入手できなかった」とした前提は解消した。ID スロット 10／15〜21 の返却名は環境状態依存のため未確定値の裁定を維持したが、将来マクロツールの導入をモデル化する場合は再検討材料になる。
- 登録済み裁定のうち「Open の二重オープンは Input＋Input のみ」は Learn の文面と完全には一致しない読みの余地がある（§2）。実ランタイム照合の機会があれば再確認を推奨する（本ラウンドでは裁定維持）。
