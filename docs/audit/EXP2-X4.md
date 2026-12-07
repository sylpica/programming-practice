# EXP2-X4: 拡張フェーズ2・ブロックX4（VBA ランダムアクセス／バイナリファイル）報告書

- 担当: 拡張フェーズ2・ブロック X4（subagent）
- 土台: 正本 `repo-reffix` HEAD **ed2b80c** を `cp -r` で複製した自ツリー `work/exp2-x4/`
- 対象: VBA の Random／Binary モードの `Get`／`Put` と `Lock`／`Unlock`（E11 のメモリ内ファイルモデル＝台帳 RG-696 の上への実装）、収束ラウンド1の VBA 是正（CONV-R1-VBA-IMAGEJ）との整合、E11 残件だった ImageJ `String.paste` 裸形式の癖の処遇
- 共有ファイル（台帳・PROGRESS.md・DEVELOPMENT.md・precache・状態ファイル）には触れていない。GitHub 書き込みなし。precache は再生成していない
- **前提の開示**: VBA は実ランタイム（実 Excel）での照合ができないため、証拠は一次資料（Microsoft Learn の各ページ、MS-VBAL 仕様書 v20190618）のみである。従来の VBA 監査（E11／CONV-R1）と同じ前提であり、エラー番号はすべて Learn のエラーページまたは MS-VBAL の明記で裏付けた。裏付けが取れなかった点は「裁定」として理由とともに本報告書に明記し、虚偽の対応化はしていない

## 1. F-02 件数（独立導出）

VBA 高度差分カタログ（`referenceAdvanced` ＋ `referenceOverrides`）を独立に読み込んで集計した（F-02 = インベントリ↔高度カタログ↔エンジン登録の突き合わせ。本ブロックではステータス内訳の導出と、監査テスト `adv-b4-audit-vba` の到達性照合で確認）。

| 時点 | 総数 | 対応 | 未対応 | 未検証 |
|---|---|---|---|---|
| 開始時（ed2b80c） | 211 | 160 | 51 | 0 |
| 終了時 | 211 | **164** | **47** | 0 |

差分は Get／Put／Lock／Unlock の4件の対応化のみ（+4／−4）。総数・項目の増減はない。

## 2. 対応化した項目と根拠

### 2.1 Get／Put 文と Open の Random／Binary モード

E11 では「レコードのバイト表現を一次資料だけでは確定できない」として未対応だった。本ブロックで MS-VBAL 仕様書（[MS-VBAL] v20190618、Microsoft OpenSpecs の公式配布 PDF）を一次資料として入手し、Put 文の節（5.4.5.11）に「Variant Data File Type Descriptors」「Binary File Data Formats」の両表があることを確認したため、形式を確定できた。

実装した形式（MS-VBAL 5.4.5.11 の表＋Learn の Get／Put 文ページ）:

| データ | 形式 |
|---|---|
| Integer | 2バイト符号付きリトルエンディアン |
| Long | 4バイト符号付きリトルエンディアン |
| Single／Double | 4／8バイト IEEE 浮動小数点 |
| Boolean | 2バイト（True = FF FF、False = 00 00） |
| 可変長文字列（型付き） | Random: 2バイト長（文字数）＋本文。Binary: 本文のみ |
| Variant | 2バイトの VarType ディスクリプタ＋データ。Empty=0／Null=1 はデータ部なし、数値=5（Double 8バイト）、文字列=8（Random のみ2バイト長が付く）、Boolean=11、Error=10（4バイトのエラーコード） |
| 配列（1次元） | Random の動的配列のみディスクリプタ（2バイト次元数＋4バイト要素数＋4バイト下限、Learn の Put 文ページ）＋要素。固定長配列と Binary では要素のみ |

意味論の根拠:

- 文法: `Get/Put file-number "," [record-number] "," data` — カンマは2つとも必須で、レコード番号の省略は空要素で表す（MS-VBAL 5.4.5.11／5.4.5.12）。`Get #1, x`（カンマ1つ）は形式エラーになる。ファイル番号の `#` は省略可
- レコード番号は Long へ Let 変換し、0 以下はエラー63（Learn のエラー63ページ「Put／Get のレコード番号が 0 以下」）、Long の範囲外はエラー6（`toLong` の既存規則）
- Random のデータがレコード長を超えるとエラー59（MS-VBAL 5.4.5.11 が明記。可変長文字列は2バイト長込みで判定するため「文字列はレコード長より2バイト以上短く」が自然に導かれる）。レコードより短いデータでは、残りは既存の内容が残り、ファイル末尾ではレコード境界まで実体化する（同節「残りのバイトは未定義」に対するモデル側の決定的な選択）
- Get はファイル末尾を超えてもエラーにならない。MS-VBAL でエラー62（Input past end of file）が明記されているのは Input # 文と Line Input # 文のみで、Get には無い。不足分は数値では 0 で埋め、文字列では読めた分だけを返す（裁定。根拠は次項の EOF の定義と一体）
- Put のデータ形式は「データ式の宣言型」で決める（MS-VBAL の静的意味論）。エンジンの既存基盤 `expressionType` をそのまま使ったため、型付き変数はその型の形式、リテラルはリテラルの型（42 は Integer の2バイト）、Variant と型の定まらない式は Variant 形式になる
- Open: モード省略時は Random（Learn／MS-VBAL とも明記。従来から parser はそう扱っていた）。レコード長は Random で省略時 128、Binary では無視（MS-VBAL 5.4.5.1）
- 読み取り専用ファイル: Open（Random／Binary）は開けるが、Put はエラー70で止める。収束ラウンド1 D-3 の方針（Open の Output／Append、Kill、FileCopy をエラー70 とする）と同じ扱いに揃えた。根拠は Learn のエラー70ページ（write-protected ファイルへの書き込み）。なお Learn のエラー54ページにも読み取り専用への書き込みが原因として列挙されているが、本アプリでは D-3 の登録済み方針（70）を優先した

### 2.2 Seek／LOF／Loc／EOF との相互作用

- Seek 文: Random では位置をレコード番号として解釈する（MS-VBAL 5.4.5.3）。位置 0 以下は従来どおりエラー63。Seek で末尾を超えてもファイルは伸ばさず（E11 のシーケンシャルモデルと統一）、書き込み時に間が 0 で埋まる形で実体化する
- Loc 関数: Random = 最後に読み書きしたレコード番号、Binary = 最後に読み書きしたバイトの位置、シーケンシャル = 現在位置 ÷ 128（MS-VBAL 6.1.2.5.1.8。シーケンシャル分は従来どおり）
- Seek 関数: Random = 次のレコード番号、それ以外 = 次のバイト位置（MS-VBAL 6.1.2.5.1.10）
- EOF 関数: Random／Binary では「最後に実行した Get がレコード全体（必要量）を読めなかった」ときだけ True（MS-VBAL 6.1.2.5.1.3 の文言どおり、位置ではなく Get の結果で決まる状態として `rec.eofHit` に保持し、Get と Open だけが更新する）。Output／Append は常に True、Input は位置基準（いずれも従来どおり）
- LOF: 従来どおり内容の長さ。Random では Put のたびにレコード境界まで実体化するため、レコード数の × レコード長と一致する

### 2.3 Lock／Unlock 文

- 文法と意味論は MS-VBAL 5.4.5.4／5.4.5.5。範囲は `start`、`start To end`、`To end`（開始省略 = 1）の3形。シーケンシャルモード（Input／Output／Append）では範囲を指定しても全体のロックとして扱う（同節の明記）
- ロックはファイル番号ごとに範囲集合として記録し、Close／Reset で全解除される（同節「Close はそのファイル番号のロックをすべて除去する」）
- 範囲なしの Unlock は、そのファイルのロックをすべて解除する（同節の除去規則）。範囲ありの Unlock は、前に実行した Lock と開始・終了が正確に一致する範囲だけを解除できる
- 単独実行のモデルでは他のプロセスとの排他そのものは観測できないため、対応化の実質は「範囲の記録と Unlock との対応付けの検証」である。この限界は Lock／Unlock 両項目の caution に明記した（従来の未対応理由「効果を観測できない」への回答として、観測可能な部分＝対応付け規則を実装した）

### 2.4 相互作用に伴う是正（Random／Binary が開けるようになったことで届くようになった表面）

いずれも一次資料に基づく。変更前は Random／Binary が Open 時点で停止していたため到達不能だった。

- Print #／Write # は Random／Binary ファイルではエラー54（Learn のエラー54ページ「Print # が Output／Append 以外のモードを指定した場合」。従来は Input のみを54にしていた）
- Input #／Line Input # は Binary ファイルでも使える（MS-VBAL 5.4.5.1 のモード別表で Binary が R／RW 可。Random では従来どおりエラー54）。なお Learn のエラー54ページは Input # を Input モード専用と読める文面だが、より詳細な MS-VBAL のモード別表を優先した（この緊張関係は記録しておく）
- Input 関数は Binary モードでも使える（Learn の Input 関数ページ「Input または Binary モード」。不足分は残り全部を返す E11 の裁定を Binary でも踏襲）
- FileAttr(filenumber, 1) が Random=4／Binary=32 を返す（MS-VBAL 6.1.2.5.1.4 の表。従来はこの2モードで未定義値になっていた）

### 2.5 リファレンス文面の更新

- Get／Put／Lock／Unlock: ステータスを supported へ変更し、を除去。example を完走するプログラム（Open〜Close の一連）に差し替え、caution にモデルの前提（1文字＝1バイト、数値 Variant は Double 形式、固定長文字列とユーザー定義型は宣言できないため対象外、一次資料のみに基づく）を明記
- Open: caution を「モードは5つすべて対応、省略時は Random、Random の Len 既定128、Binary では Len 無視」へ更新
- EOF: caution に Random／Binary の規則（最後の Get の結果で決まる）を追加
- Loc／Seek: caution にモードごとの意味（レコード番号／バイト位置）を追加
- Input 関数／Input #／Line Input #: description に Binary モードでも使える旨を反映

## 3. 裁定（一次資料で番号・細部が確定しなかった点）

虚偽の対応化を避けるため、以下の点は裁定として理由を明記する。いずれも項目の caution か本報告書に開示した。

1. **Unlock の不一致エラー番号 = 70**: MS-VBAL 5.4.5.5 は「エラーが発生する」とだけ述べ番号を示さない。ロックというアクセス制御の失敗であること、Learn のエラー70ページがロックされたファイルへの書き込みを70の原因に挙げることから、エラー70（アクセス拒否）を採用した
2. **Lock／Unlock の範囲不正（開始 < 1、開始 > 終了）= エラー63**: MS-VBAL は番号を示さない。レコード番号の不正はエラー63（Learn のエラー63ページ）であり、Seek 文の位置 0 以下に対するエンジンの既存裁定（63）とも揃えた
3. **Open の Len 範囲外**: MS-VBAL 5.4.5.1 は「Integer へ Let 変換できる 1〜32,767」でなければならないとする。Integer への変換範囲を超える値（> 32767）は Let 変換のオーバーフローとしてエラー6、変換できるが 1 未満の値（0・負数）はレコード長不正としてエラー59とした
4. **Get の不足読み**: 値の不足分は 0 で埋める（文字列は読めた分だけ）。位置は Random ではレコード境界へ、Binary では実際に読めた位置へ進める。EOF の定義（MS-VBAL）が「Get がレコード全体を読めなかった」ことを前提にしている以上、Get 自体はエラーにせず EOF で知らせるのが一次資料と整合する読み方である
5. **Put のデータ形式は式の型で決める**: 式の型が定まらないもの（関数呼び出し等）は Variant 形式とした。エンジンの `expressionType` の既存規則（リテラルの型、変数の宣言型、演算の型伝播）に従う
6. **Variant の数値は Double 形式（タグ5）**: 本アプリの値モデルでは数値を一律 Double で保持する（`typeInfoOf` の登録済み前提）ため、実 VBA で Integer／Long サブタイプの Variant が書くタグ2／3 とは異なる。これはアプリ全体の前提であり、Get／Put 項目の caution に明記した。タグ2／3／4／6／7／14／20 の復号は実装した（他経路で書かれた内容の読み取りと往復の一貫性のため）
7. **配列の中の Variant 要素**は要素ごとに Variant 形式（タグ＋データ）で書く。Learn の配列ディスクリプタ規則と Variant の規則の合成であり、合成である旨をここに明記する。配列自体への外側の Variant タグは付けない
8. **未割当の動的配列**: Put はエラー9、Binary モードの Get はエラー9（Binary にはディスクリプタが無く要素数を決められないため）。Random モードの Get はディスクリプタで割り当てる。Get で割り当てられた空配列（要素数0）は `dimensioned` で区別し、Put／Binary Get とも扱える
9. **二重オープンの規則は変更しない**: Learn の Open 文には「Binary／Input／Random は別番号で開き直せる」とあるが、台帳登録済みの裁定（Input＋Input のみ許可）を CONV-R1 が「実ランタイム照合が無いため覆さない」と確認済みであり、本ブロックでも維持した（Random／Binary の二重オープンもエラー55）
10. **Seek で末尾を超えても LOF は伸ばさない**: MS-VBAL 5.4.5.3 は Seek によるファイル拡張を述べるが、E11 のシーケンシャルモデル（Seek では伸ばさず、書き込み時に 0 埋めで実体化）と全モードで統一した。観測差は「Seek 直後の LOF」だけに現れる

## 4. 残置（対応化しなかったもの）と理由

1. **ユーザー定義型（Type...End Type）のレコード**: エンジンに Type 宣言自体が無い（項目 Type は未対応のまま）ため到達不能。固定長文字列も同様（`Dim s As String * 10` はパーサが名指しで停止する）。この2形式が実 VBA のランダムアクセスの典型であることは認識しており、Get／Put 項目の caution に「本アプリで宣言できないため扱わない」と明記した。到達可能な範囲（型付きスカラー、Variant、1次元配列）については形式を確定して実装済みであり、虚偽の対応化には当たらない
2. **オブジェクト値の Get／Put**: MS-VBAL のディスクリプタ表で ERROR（書き込み不可）とされる。エラー番号が一次資料で確定しないため、実行時に名前を挙げて停止する（`Put（オブジェクト型の値）` 等）。文自体の対応化とは分けて扱った
3. **Byte／Currency／Date の宣言型**: エンジンの Dim が受理しないため到達不能（Variant 内の数値は裁定6のとおり Double）。Currency／Date／Decimal／LongLong の「復号」だけは実装した
4. **多次元配列の Get／Put**: エンジンの配列は1次元のみ（Dim が多次元を受理しない）。Get のディスクリプタで次元数 ≠ 1 を読んだ場合は名前を挙げて停止する
5. **ImageJ `String.paste` の裸形式の癖（課題3）: 現状維持**: 一次資料（公式 functions.html／Functions.java）は String.paste を括弧付きの関数として定義し、裸形式が確定するのは String.buffer のような組み込み変数だけである。裸の `String.paste` が未確定値になるのは基礎エンジンのドット名評価経路の癖で、String.buffer と同じ扱い・両モード（簡易／高度）で一貫しており、E11 と CONV-R1 で登録済みの既知の癖として項目 caution に「String.paste() の形で使うこと」を明記済みである。これを是正するには全ドット名に及ぶ基礎エンジンの名前解決を変える必要があり、VBA ブロックである X4 の変更範囲を超えるため、本ブロックでは変更しない（基礎エンジン側のブロックで扱うべき残件として具体化して残す）

## 5. 変更ファイル

- `js/engine.js`: パーサ（Get／Put／Lock／Unlock のノード化、MS-VBAL の文法どおりカンマ2つ必須）、静的検査への新ノード追加、バイト表現コーデック（MS-VBAL の両表）、Open の Random／Binary 解禁と Len 意味論、Seek 文のレコード意味論、Print #／Write # の54拡張、Input #／Line Input # の Binary 解禁、Get／Put／Lock／Unlock の実行部
- `js/types/vba/functions-advanced.js`: EOF／Loc／Seek 関数のモード別意味論、Input 関数の Binary 解禁、FileAttr の Random=4／Binary=32
- `js/types/vba/reference-advanced.js`: Get／Put／Lock／Unlock の対応化と文面、Open／EOF／Loc／Seek／Input／Input #／Line Input # の文面更新
- `tests/exp2-x4-vba-random-binary.test.js`: 新規（回帰テスト34件）
- `tests/exp-e11-vba-files.test.js`: E11 の「Random／Binary と Get／Put／Lock は名指しで停止する」ピンを、対応化後の実態（開いていない番号への Get／Lock はエラー52）へ置き換え（根拠は本報告書。アサーションの削除・弱体化ではない）
- `tests/adv-b4-audit-vba.test.js`: ステータス内訳ピン（対応160→164／未対応51→47）と、文実装項目の一覧（STMT_FILE_E11）への Get／Put／Lock／Unlock 追加（E11 が同種の更新をした前例どおり、F-02 照合の実態合わせ）
- `tests/adv-b4-vba-data.test.js`: ステータス内訳ピン（対応160→164／未対応51→47）

## 6. ゲート結果

- 新規テスト: `tests/exp2-x4-vba-random-binary.test.js` 34件 — 全合格
- 影響する既存テスト: `tests/exp-e11-vba-files.test.js`、`tests/adv-b4-audit-vba.test.js`（全211件 example の実走＝対応項目の完走・未対応項目の停止を含む）、`tests/adv-b4-vba-data.test.js`、`tests/adv-b4-vba-eng.test.js`、`tests/lane-a4-vba-sem.test.js` — 全合格
- 全スイート（TZ=Asia/Tokyo、`npm test`）:
- 土台（ed2b80c、変更前）: 7860件・合格7859・失敗0・スキップ1
- 終了時: 7894件・合格7893・失敗0・スキップ1（増分は新規テスト34件のみ。回帰ゼロ）
- タイミング系の失敗は発生しなかったため、土台対照による裁定を要する事象は無かった

## 7. 作業メモ

- 作業開始直後に EPERM の書き込み障害が断続し、土台のコピー（`cp -r`）が1回部分的に失敗した。間隔を空けて再実行し、コピーの完全性（HEAD ed2b80c・`git status` クリーン）を確認してから着手した。以後の書き込み・テスト実行に障害は無かった
- MS-VBAL 仕様書は Microsoft OpenSpecs の公式ページから配布 PDF（v20190618）を取得して参照した（作業用ファイルはツリー外 /tmp に置き、成果物には含めない）
