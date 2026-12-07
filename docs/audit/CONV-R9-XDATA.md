# 収束判定ラウンド第8試行 XDATA レーン報告書（CONV-R9-XDATA）

- レーン: XDATA（caution 文面の正確性・テンプレート文面・データ整合性）
- 土台: 4861cd1（バッチ50統合済み、branch batch17-integration）
- 実施日: 2026-11-22
- 結論: **新規の実質的欠陥あり（文面欠陥 44項目・50面、いずれも実実行＋実機で裏取りし自レーンで是正済み。加えて表示層の申し送り1件）**。本ラウンドは収束しない。ステータス変更はゼロ（F-02 不変）。

## 1. 検出した文面欠陥と是正（44項目・50面）

第7試行で是正した「実装済みなのに未対応・再現できない・未検証と書く注意書き」家族の残存。バッチ50で Python 高度エンジンが前進（O-A `__slots__` 意味論、io の bytes 表面、pprint の出力経路ほか）した結果、文面だけが取り残されていた。全件、高度モードでの実実行と実機 CPython 3.12.3 の突合で裏取りした。是正は文面（caution／description／example）のみで、ステータス・実装には触れていない。

是正形式の注意: 正規形テスト（G11／R1(a)）は全項目に caution キーの存在を必須とするため、虚偽 caution の「削除」は取り得ず、限定が残らない項目は正確な注記（再現範囲の明記）へ差し替えた。当初削除で進めた分は全スイートでこの2テストが検出し、差し替え形へ直して合格した（§9）。

### 1.1 io 家族（16項目）— 「エンジンに bytes の値表現がありません」の虚偽前提

前提自体が虚偽（bytes 値は広く動作する）で、各項目の本体も実際に動くことを実測した。

| 項目 | 実測（アプリ／実機） | 是正 |
|---|---|---|
| io.BytesIO.getvalue | `b'ab'`／同 | 注記へ差し替え |
| io.BytesIO.read1 | `b'ab'`／同 | 注記へ差し替え |
| io.BytesIO.readinto1 | 2・`[97, 98, 0, 0]`／同 | 注記へ差し替え |
| io.BufferedReader.peek | `b'abc'`／同 | 注記へ差し替え |
| io.BufferedReader.read | `b'ab'`→`b'c'`／同 | 注記へ差し替え |
| io.BufferedReader.read1 | `b'ab'`／同 | 注記へ差し替え |
| io.BufferedWriter | write→2、flush で背後に `b'ab'`／同 | caution を「アプリ内ストリーム対象・書き込み再現」へ |
| io.BufferedWriter.write | 同上 | caution を正確な文面へ |
| io.BufferedWriter.flush | 同上 | caution を正確な文面へ |
| io.BufferedRandom | read／seek／write 往復一致／同 | caution を正確な文面へ |
| io.BufferedRWPair | read `b'a'`・write+flush `b'zz'`／同 | caution を正確な文面へ |
| io.TextIOWrapper.seek／tell | seek(0) 後の再読・tell=2／同 | caution を正確な文面へ |
| io.TextIOWrapper.line_buffering／write_through | 既定 False の読み取り／同 | caution を正確な文面へ |
| io.IncrementalNewlineDecoder | カタログ例で `'a\nb'`／同（None デコーダ＋bytes の TypeError も実機と同一文面） | 注記へ差し替え |

### 1.2 pprint 家族（3項目）— 「ctx に出力 API がないため再現できず未検証」の虚偽

`pprint.pp([1, 2, 3])`、`pprint.pprint([1, 2])`、`pprint.PrettyPrinter().pprint([1, 2])`、`pprint.pp(list(range(30)), width=40)` の折り返しまで実出力されることを実測。3項目の虚偽 caution を正確な注記へ差し替え、description の虚偽尾部（「表示そのものは再現できず未検証」）を除去した。あわせて3項目の example が実演ではなく「未検証」という文面そのものを print する自己充足形だったため、実際の呼び出し（`pprint.pp([1, 2, 3])` 等）へ改め、G4 テストの期待値3件も実出力へ是正した（証拠コメント付き。実機 CPython 3.12.3 でも同一出力）。

### 1.3 tarfile 家族（13項目）— 定数値が実機と完全一致するのに「未検証・値表現なし」

12定数（AREGTYPE／BLKTYPE／CHRTYPE／CONTTYPE／DIRTYPE／FIFOTYPE／GNUTYPE_LONGLINK／GNUTYPE_LONGNAME／GNUTYPE_SPARSE／LNKTYPE／REGTYPE／SYMTYPE）の値が実機 CPython 3.12.3 と全て一致（AREGTYPE=`b'\x00'`、GNUTYPE_LONGLINK=`b'K'`、GNUTYPE_LONGNAME=`b'L'` を含む）。12項目の虚偽 caution を「定数値は実物どおり再現します」へ差し替えた。tarfile.TarInfo.type は直接構築で `b'0'` が読めるため caution の虚偽頭部を除去し、isreg 等の既存開示のみ残した。なお TarInfo.chksum の caution（tobuf の自動計算は未検証）は実態どおりで変更していない。

### 1.4 zipfile 属性（2項目）

zipfile.ZipInfo.comment／extra は読み書きとも動作（`b''`→代入 `b'hi'`／`b'xy'` の読み戻し一致）。両項目の虚偽 caution を「読み書きとも再現します」へ差し替えた。

### 1.5 unicodedata.unidata_version（1項目）

実測 `15.0.0` で実機 CPython 3.12.3 と一致するのに「値を確定できず未検証」とあった。caution を「値は 15.0.0 として再現します（実行環境の Unicode バージョンには依存しません）」へ是正した。

### 1.6 object.__slots__（1項目）— バッチ50の O-A 実装で陳腐化

caution は「スロットによる属性の制限（列挙外の属性への代入エラー）やメモリ節約は再現しない」とあったが、バッチ50統合の O-A で `__slots__` 意味論が実装済み。実測: 列挙外代入は AttributeError、`hasattr(c, '__dict__')` は False で実機と一致。caution を「制限と `__dict__` を持たない点は再現する。メモリ節約そのものは再現しない」へ是正した。

### 1.7 「未検証として停止します」の虚偽（4項目）

time.gmtime／time.asctime／time.strftime（引数なし形）と datetime.datetime.astimezone（tz 省略・naive）は、実際には停止せず未確定値を返す（実測で到達確認）。caution の「未検証として停止する」を「結果が未確定値として扱われます」へ是正した。引数形はいずれも実機一致（gmtime(0)・asctime(タプル)・strftime(タプル)）。

### 1.8 array の description（2項目）

array.array.frombytes／tobytes の description が「bytes 値が未確定値のため再現できず未検証」と述べていたが、実測で `tobytes()`→`b'\x01\x02'`、`frombytes(b'\x03')`→`[1, 2, 3]` と動作する。虚偽尾部を除去した（両項目の caution は実在する制約の開示で変更なし）。

### 1.9 dataclasses の未検証／未対応の混同（2項目）

dataclasses.Field の caution と dataclasses.dataclass の description が、ユーザー定義クラスへの `@dataclass` を「未検証」と述べていた。実際は名前指しの未対応として停止する（停止文面: 「未対応：dataclasses.dataclass（@dataclass デコレータ）は…基盤が無いため未対応です」）。両文面を「未対応」へ統一した。

## 2. RG-826 登録 O-B 家族2件の裁定（欠陥なし）

- **reprlib.Repr の属性代入**: 実測 `r.maxlevel = 2` 後の読み戻しは 6（既定値）のまま＝代入は黙って効かない。ただし現行 caution 群（Repr 本体＋fillvalue 家族）は「属性の変更は再現できない。読み取りのみ再現する」と正確に開示しており、文面欠陥ではないと裁定した。挙動は回帰テストで固定した。
- **types.SimpleNamespace の状態表示**: 実測 `ns.b = 2` は読み戻せる（print で 2）が、最終状態表示は `namespace(a=1)` のままで後付け属性が現れない。現行 caution は「代入した値は読み戻せます。ただし実行結果の状態表示では、後から追加した属性が表示に現れないことがあります」と両面を正確に開示しており、文面欠陥ではないと裁定した。挙動は回帰テストで固定した。

同根の兄弟（string.Template の idpattern 代入、textwrap.TextWrapper の属性代入、object.__dict__ の保持辞書）も実測し、いずれも現行 caution の開示どおり（代入は効かない／保持辞書に後付け属性は現れない）で正確と裁定した。

## 3. バッチ50変更面の照合（全て合格）

- **reference-r2.json**: 全1,327行の sha256 を正規方式（fields をキーソートした JSON の sha256）で再計算し不一致 0。バッチ50同期の5行（python:str.lower、cloudformation:str.lower、autohotkey:Length、csharp:ulong、powerapps:Value）は fields が合成カタログと完全一致。
- **calendar**: キーワード引数の代表形を実測し、位置引数形と一致（month／calendar／TextCalendar.formatmonth／HTMLCalendar.formatmonth の kwargs 形、prweek は第7試行テストで固定済みの是正文面と実挙動を再確認）。他の calendar caution に kwargs 関連の陳腐化文面なし。
- **email**: `message_from_bytes`／`message_from_file`／`message_from_binary_file` は import 成功後に名前指しの未対応として停止し、停止理由が各項目 caution と一致。
- **PowerApps Value**: `Value("123,456")` → 123456 を実測（XFUNC-FX 是正の実挙動を確認）。

## 4. テンプレート（314件）

- 全テンプレートを固有 model で両モード実行: 実行 314件・パス 334（WDL は高度専用のため単一モードで数える。第7試行と同数）。
- エラーは意図的なエラー体験テンプレート3件（c-error／cpp-error／csharp-error、各モードで計6実行）のみで、いずれも intro の「その行で停止します」の明記どおり。他の実行はエラー 0。
- expected 保有分 20件は全件一致（20/20）。
- テンプレート refs の未解決 0。高度テンプレートのレベル「基礎」混入 0（レベル不整合 0）。
- intro／explain の能力主張は否定文を含む6件を全量精読し、全て正確と裁定した（tpl-csv は第7試行是正済みの文面、tpl-fileio は「実ファイル」の限定と open 自体の未対応停止で両モード正確、ij-adv-3 の File.open／saveString はモデルFS対応の開示、c／cpp のポインタ読み書き不可と cpp-adv-numeric-accumulate の演算指定形未対応は各言語レーンのモデル開示と一致）。

## 5. 機械照合（D-05／F-02／F-03／X-01／D-07）

- **検索到達性（D-05／F-02）**: アプリ検索述語（refSearchText）で、束ね名・syntax 欄の綴りから抽出した全名前 21,124名を照合し、未到達 0・名前衝突 0。
- **用語集（F-03）**: 基礎 140（definitions 16種）／合成 329。全329件が [用語， 説明] の対で両要素とも非空文字列（構造異常 0）。
- **出典 URL（X-01）**: (項目名， source) の相異なる組 22,334組を走査し、全て https（違反 0）。
- **trace 内部トークン（D-07）**: テンプレート trace の強パターン（PyAPI／[object／undefined）は 0。弱パターンは ImageJ の NaN 軸説明と PowerShell の $null 表示で、いずれも正当な値表示。使用例 trace では強パターン 1件（§6 の申し送り）。undefined 語の出現は expat エラー名「undefined entity」と `/dev/null` の表示で正当。

## 6. 申し送り（自レーンでは修正しない）

- **R 高度 jitter の trace 表示に `[object Object]`**: 使用例 `jitter(c(rep(1, 3), rep(1.2, 4), rep(3, 3)))` の trace に「式を評価します：実行時に決まる：[object Object]」と JS の内部表現が漏れる。値自体は未確定として正直だが、表示文字列が他の項目の未確定表示（「実行時に決まる：値」等）と異なる。R エンジン表示層の軽微な欠陥として統合側へ申し送る（本レーンでは文面欠陥としては扱わない）。
- **xml.parsers.expat の定数3項目（EXPAT_VERSION／version_info／features）**: ステータスは未検証で caution も正直（「確定できません。未検証です」）なため文面欠陥ではない。ただし実挙動は未確定値ではなく「モジュールに属性がありません」の AttributeError で、カタログに存在する項目の読み取りとしては表面の出し方が他モジュールと異なる。観察として記録する（PYREF／PYENGINE の裁定事項）。

## 7. 角度別台帳

| 角度 | 実施方法と結果 |
|---|---|
| F-04 リファレンス文面の正確性（中心角度） | 全17種・両モードの対応項目から否定文を含む候補 2,020件を機械抽出し、相異なる caution 546種と description のみの否定文 157種を全量精読。能力否定の主張は高度モードで実実行＋実機（CPython 3.12.3）突合で裁定。新規文面欠陥 44項目・47面を是正（§1）。是正後の相異なる caution は 532種 |
| F-02 リファレンス完全性（件数・到達性） | 合成総数 30,177＝対応 11,878／未対応 18,067／未検証 232（バッチ50記録と完全一致）。名前到達性は §5 のとおり未到達 0 |
| F-03 用語集の正確性・完全性 | 件数と構造は §5 のとおり。定義文の一次情報照合は各言語レーンの領域で、本レーンは構造・件数・矛盾の有無（同一用語の重複説明なし）を担当 |
| D-05 検索の正確性 | §5 のとおり全数照合で漏れ・誤ヒット 0 |
| D-06 リンク・チップ連携 | テンプレート参照の未解決 0、検索到達性は全数合格。実行後チップは、アプリの scan フックと `__catalogReference` 注入を含む経路を近似ハーネスでは完全再現できないため、RG-653 裁定機構（メンバー形の refs 記録・プロパティ／定数読みの無記録）と同形状の分布を確認するに留めた。RG-675 の修正点（ImageJ の Color.toString／Array.concat／Fit.doFit）は注入ありで直接再検証し自己項目へ解決することを確認。誤ったチップ（誤リンク）の新規発生は検出されなかった |
| D-07 テンプレート trace 機械走査 | §5 のとおり強パターン 0（テンプレート範囲）。使用例 trace へ拡張した走査で §6 の1件を検出 |
| D-08 解説文の内容正確性 | 全テンプレート実行と expected 照合（§4）。explain の能力主張は §4 の6件を裁定 |
| D-09 導入文とコードの対応 | intro のモジュール・機能言及をコードと照合（§4 の6件に含む）。ずれは tpl-csv（第7試行是正済み）以外なし |
| T-01 テンプレート説明の正確性 | §4 のとおり。レベル欠落・不整合 0、タイトルと内容のずれなし |
| X-01 追加データ面の表示安全性 | 出典 URL の https 全数確認（§5）。表示経路（innerHTML 等）の監査は BROWSER レーンの領域 |
| A群（一次情報照合）／B群（パーサ）／C群（実行モデル）／F-01（関数挙動全数） | 対象外: 言語別レーン・PYENGINE レーンの領域。本レーンはデータ表面（項目文面・テンプレート・用語集・個票）の整合に限定し、挙動の裏取りは文面裁定に必要な範囲で実実行した |
| D-01〜D-04／D-10〜D-16（実ブラウザ操作） | 対象外: BROWSER レーンの領域 |
| E群／S-01／P-01（保存・性能・precache） | 対象外: STORAGE レーン・統合ゲートの領域。precache は規律により再生成していない |

## 8. テストと検証

- 新規回帰テスト `tests/conv-r9-xdata.test.js` 13件: 全合格（虚偽フレーズの再発防止スイープ、是正文面の固定、実実行の固定、O-B 裁定の固定、バッチ50変更面の固定、個票 sha 全行照合、F-02 不変）。
- 関連既存テスト群（conv-r9-xdata、G11、R1、G4、batch10-records、conv-r8-xdata）55件: 全合格。
- 全スイート第1回（是正の削除形を含む状態）: 9,338件／pass 9,330／fail 7／skip 1。fail の内訳は、正規形2件（G11・R1(a)＝caution 削除が原因で、差し替え形へ直して解消）と、パス上限5件（cmd／擬似／PowerShell／engine／audit の 2000 本キャップ。失敗時の断片は actual 1 vs expected 2000 で、エンジンの壁時計制限による打ち切りという既知の環境フレーク形状）。パス上限5ファイルは負荷の低い再実行で 1,752件全合格し、自レーンの変更（Python 文面データのみ）が当該エンジンに触れていないことと合わせて、回帰ではなく環境フレークと判定した。
- 全スイート第2回（最終形）: 9,338件／pass 9,337／fail 0／skip 1（全合格）。
- 是正はデータファイル10件の文面行（js/types/python/ 配下）と、既存テスト1件の期待値3件（G4、証拠コメント付き）。共有ファイル（台帳・PROGRESS・DEVELOPMENT・precache）には触れていない。reference-r2.json は変更していない（照合のみ）。
- GitHub 書き込みコール数： 0件。

## 9. 作業上の記録

- 機械ハーネスの結果保存が EPERM 書込障害で2回失われた（mech2／mech3、0バイト化）。保存経路をランタイム捕捉の stdout へ切り替えて再実行し、全データを回収した（mech4／mech5）。アプリ本体・テスト結果への影響はない。
- ハーネスのチップ測定は当初 `__catalogReference` 注入を欠き ImageJ 高度で大量の見かけ倒れを出したが、注入後に RG-675 の修正が有効であることを直接確認した（§7 D-06）。
- caution 復帰スクリプトの書き込みが EPERM で失敗し、`reference-advanced-io.js` が一時 0 バイト化した。シェル経由の復元（リダイレクト／cp）も同障害で書けなかったため、正本ツリー（同一コミット 4861cd1）から file ツール経由で全文を再構築し、sha256 が HEAD と完全一致すること（git diff 空）を確認してから、io の是正16件を再適用した。他9ファイルは無事だったことをサイズと構文で確認済み。
- 正規形の発見: caution は全項目必須キー（G11／R1(a)）。「限定が無い項目は caution を消す」という是正形式はこのコードベースでは取り得ない。今後の同家族の是正は「正確な注記への差し替え」を既定とすること。
- **コミット未作成（環境障害）**: 本ツリーへの git オブジェクト書き込み（loose／pack とも）が EPERM で全面的に失敗し、間隔を空けた再試行（約15分・複数方式：GIT_OBJECT_DIRECTORY 退避、core.fsync 無効化、cwd 変更）でも回復しなかった。同一環境の /tmp 上の検証用リポジトリでは同じ git の書き込みが成功することまで切り分け済みで、本ツリー固有の書込媒介とみられる。成果物は作業ツリーに完全な形で残置した（変更11ファイル＋新規2ファイル、全スイート合格後の状態）。統合側でそのままコミットできる。推奨コミットメッセージ: 「収束判定ラウンド第8試行 XDATAレーン（CONV-R9-XDATA）：文面欠陥44項目・50面を是正（io／pprint／tarfile／zipfile／unicodedata／__slots__／time／datetime／array／dataclasses）＋pprint 例文の実演化と G4 期待値是正。RG-826 O-B 2件は文面正確と裁定。バッチ50変更面は全照合合格。全スイート 9,338件 fail 0」。
