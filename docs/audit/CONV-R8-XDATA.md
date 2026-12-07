# CONV-R8-XDATA — 収束判定ラウンド第7試行 XDATAレーン報告書

- レーン: XDATA（テンプレート 314件・使用例・データ整合性）
- 土台: バッチ49 統合済みビルド 4f2e237（batch17-integration）
- 実施日: 2026-11-22
- 結論: **新規の実質的欠陥あり（文面欠陥 46項目＋テンプレート1件、いずれも実実行で裏取りし自レーンで是正済み）**。本ラウンドは収束しない。ステータス変更はゼロ（F-02 不変）。
- GitHub 書き込みコール数：0件

## 1. 中心課題と方法

第6試行で見つかりバッチ49で ImageJ 18件を是正した欠陥家族「実装済みなのに未対応・再現できない・未検証と書く注意書き」が、他の全型に残っていないかを全数走査した。

方法（アプリ自身の経路を複製）:
1. registry → loadAdvanced → mergeCatalog（worker 式 activateAdvanced）で全17種・両モードのカタログを実データとして読み、status=supported なのに否定文面（未対応／再現できない／未検証／扱わない等）を含む caution・description を機械抽出（候補 1,112件・相異なる caution 文 342種）。全342種を精読して分類した。
2. 候補のうち「項目全体の能力を否定する」文面は、**高度モードで実際に実行**して裏取りした（プローブ約60件）。可能なものは実機 CPython 3.12.3（本VM）とも突合した。部分範囲の開示（形式限定・ケース限定・値の由来の開示）は欠陥としない。
3. あわせて第6試行と同一の機械照合ハーネス（検索到達性・テンプレート全実行・チップ脱落・トークン走査・用語集・レベル）をバッチ49ビルドで新規に実行した。

## 2. 新規の実質的欠陥（文面欠陥・全て是正済み）

いずれも「status は正しいが caution の主張が実挙動と矛盾する」文面欠陥。是正は文面のみで、ステータス・実装・使用例コードには触れていない。

### 2.1 「標準出力は再現できない／例外属性は保持できない」家族（calendar 7件）

| 項目 | 旧文面の主張 | 実測 |
|---|---|---|
| calendar.IllegalMonthError.month | 未検証・例外値が属性を保持できない | monthrange(2024, 13) を捕捉すると e.month = 13（実機とも一致） |
| calendar.IllegalWeekdayError.weekday | 同上 | setfirstweekday(7) を捕捉すると e.weekday = 7（実機とも一致。項目自身の使用例の形） |
| calendar.TextCalendar.prmonth | 未検証・表示は再現できない | カレンダーを表示する |
| calendar.TextCalendar.pryear | 同上 | 1年分を表示する（冒頭が実機と一致） |
| calendar.prmonth | 同上 | 表示する |
| calendar.prcal | 同上 | 表示する |
| calendar.HTMLCalendar.formatyearpage | 未検証・戻り値が bytes で既定エンコーディングが環境依存 | bytes の完全なページを返し、エンコーディングは実機既定と同じ utf-8 |

根拠: バッチ49の PY-ENGINE 是正（例外値への属性代入・保持）で前提が崩れていた。なお両例外とも「直接生成した場合は属性が確定しない」ことは実測で確認し、是正文面にその留保を正しく残した。

### 2.2 「意味論を一次情報で確定できなかったため未検証」家族（11件）

いずれも supported 分類のまま未検証と書かれていたが、実行すると実機どおりに動作する。是正文面は「動作し、実機と一致することを確認済み」の形にし、確認した範囲を超える主張は書いていない。

- cmd.Cmd.columnize — 出力 `alpha beta`（列パディング2スペース）が実機 CPython とバイト一致（実機＋両有効化経路で確認）
- codecs.readbuffer_encode — (b'ab', 2) が実機と一致
- email.header.decode_header — [('hello', None)] が実機と一致（プレーンな ASCII ヘッダーでは実機も str を返すことを実機で確認）
- email.header.make_header — decode_header の結果から "hello" に戻る（実機と一致）
- email.message.EmailMessage.__delitem__ / email.message.Message.__delitem__ — del でヘッダーが消える
- xml.etree.ElementTree.tostring — b'<a />' が実機と一致
- importlib.machinery.all_suffixes — 値が実機 3.12.3（Linux）と一致
- importlib.util.decode_source — 復号して返す
- optparse.OptionParser.get_option_group — タイトル文字列では実機と同じく None、オプション文字列では所属グループを返す（両形とも実機突合）
- tokenize.detect_encoding — ('utf-8', [b'# coding: utf-8\n']) が実機と一致

### 2.3 「属性への代入ができない」家族（14件）

バッチ49の属性代入是正で前提が崩れていた家族。

- decimal.Context.prec /.rounding /.Emin /.Emax /.capitals /.clamp（6件・同一文面）— c.prec = 7 が効き読み戻せる
- decimal.Context — 「ctx.prec = 5 等ができない」が虚偽（同上）
- decimal.Context.flags /.traps — 虚偽の前提節を除き、clear_flags()/clear_traps() の案内自体は残した（辞書要素代入の可否は未検証のため主張しない形にした）
- shlex.shlex.commenters /.wordchars /.whitespace /.quotes（4件）— s.commenters = "#" が効く（他3件も同一機構）
- types.SimpleNamespace — ns.b = 2 が効き読み戻せる。是正文面には、実測で確認した正直な留保（実行後の状態表示では追加属性が現れないことがある）も併記した

### 2.4 演算子・継承の理由が誤っていた家族（6件）

- operator.matmul / operator.__matmul__ — 「@ 演算子自体が未対応」は虚偽。V() @ V() がユーザー定義 __matmul__ を呼び 99 を返した
- operator.imatmul / operator.__imatmul__ — @= も使え、__imatmul__ が無い場合は __matmul__ へフォールバックする（55 で確認）
- enum.Flag.__invert__ — 「単項 ~ はネイティブへ委譲されない」は虚偽。~Perm.R = Perm.W（関数形式 Flag で確認）
- contextlib.AbstractContextManager — 結論（再現できない）は正しいが理由が誤り。with はユーザー定義 __enter__/__exit__ を実際に呼ぶ（実測）。真因は標準ライブラリクラスの継承自体が未対応であることで、os.PathLike.__fspath__ の正確な文面と同型に是正した

### 2.5 個別の陳腐化・誤記（8件）

- fractions.Fraction.from_decimal — 「Decimal 値からの変換を実走照合できていないため未検証」は陳腐化。Decimal('1.5') → 3/2 を確認
- difflib.diff_bytes — 理由「本アプリは bytes 型を扱わないため」が虚偽の原因帰属（bytes は広く扱われている）。真因は「bytes の行同士の差分を再現していない」。項目 caution・エンジンの停止理由（impl-advanced-difflib.js）・同ファイル冒頭コメントの3点を同じ真因に揃えた
- __import__ — 括弧書き「import 文自体も、math 以外は従来どおり未対応」が陳腐化（高度モードでは対応範囲のモジュールの import 文が通常どおり使える）。__import__() 自体が未対応として停止する主文は正確で残した
- exit — 「sys.exit()（このアプリでは未対応）」が虚偽。sys.exit は対応しており SystemExit として停止する（実測）
- str.lower（Python 簡易・高度＋CloudFormation 簡易・高度の4インスタンス、同一データ）— 括弧書き「本アプリでは casefold は未対応」が陳腐化。casefold は簡易・高度の両エンジンで動作し "ß".casefold() = "ss" まで実機一致
- autohotkey Length — 「この教材では StrLen は未対応です」が高度モードでは虚偽（StrLen は高度でのみ項目・実装があり動作する。簡易では項目自体が無くエンジンも停止する）。モード正確な文面に是正
- imagej setFont — 「（drawString／getStringWidth）は未対応」が drawString については虚偽（対応済みで描画できる）。getStringWidth のみ未対応と分離した
- csharp ulong — 「ulong.MinValue は静的メンバーの表になく未対応として停止します（実値は 0）」が虚偽。簡易・高度の両エンジンで 0 を返す（実測）。MaxValue が未確定値になる旨の文は実測どおりで残した

### 2.6 テンプレート説明の虚偽（1件）

- python tpl-csv（簡易・高度の両インスタンス）— explain の「csvやioの読み込み・CSV構文解析は未対応です」が高度モードでは虚偽（csv.writer/reader を io.StringIO 上で使う実測で確認）。テンプレートは高度差分で同 id を上書きできない合成仕様（先行側が残る）のため、両モードで正確な文面（簡易では csv/io が未対応のためこの形で集計し、高度では csv 解析もできる）に書き換えた。tpl-fileio の「実ファイルのopenやwithは未対応です」は、open 自体が両モードで未対応として停止する事実と「実ファイル」の限定により両モードで正確と裁定し、変更していない

是正面の合計: 項目 46件（Python 高度 43＋AHK 1＋ImageJ 1＋C# 1。str.lower は同一データが Python／CloudFormation の簡易・高度4インスタンスに効く）＋テンプレート 1件。変更ファイル 25件・49行（全て文面行の置換）。

## 3. 統合側への引き継ぎ（自レーンでは直さない）

1. **calendar.TextCalendar.prweek（文面＋エンジンの対）**: caution の理由文（表示は再現できない）は同族の是正対象だが、prweek 自体が現在エンジンで誤動作する — `cal.prweek(cal.monthdays2calendar(2024, 2)[0], 2)` が「TypeError：width には整数を使ってください（不明 が渡されました）」で停止する。実機の署名は prweek(theweek, width=0) で、週データ＋幅では週見出しを表示するのが正しい。width 既定値の扱いのエンジン欠陥（PY-REF／PY-ENGINE 領域）と caution を対で直すこと。本レーンの回帰テストでは prweek の現行 caution を「引き継ぎ中」として固定し、対で直す際に pin も更新する前提を明記した。
2. **email.message_from_bytes の import 表面**: カタログには未対応項目として存在するが、`from email import message_from_bytes` が「email にその名前はありません」という ImportError になる（名前自体が import 表面に露出していない）。PY-REF／CATALOG 領域。
3. **個票 reference-r2.json の同期**: 本レーンの文面是正のうち簡易側データに効く4行（python:str.lower、cloudformation:str.lower、autohotkey:Length、csharp:ulong、いずれも caution のみ）が個票とずれる。全1,327行を機械照合し、ずれているのはこの4行だけ（他は事前のドリフトなし）であることを確認済み。統合時に正規方式で該当行の更新＋sha256 再計算を行うこと。これにより tests/round3.test.js の「reviewed reference texts still match」と tests/muse-conv-r7-pyref.test.js の「F-02(pyref): reference-r2 rows for python/cloudformation are fully in sync」が赤くなるのは是正に伴う想定内で、同期後に緑へ戻る（全スイートでこの2件のみが個票起因の失敗だった）。
4. **reprlib.Repr の属性代入が黙って無効**: r.maxlevel = 2 と代入しても読み戻すと既定値 6 のまま（エラーも出ない）。decimal.Context や shlex では代入が効くため、ネイティブ型ごとの一貫性は PY-ENGINE 側の観察事項。項目文面（変更は再現できない旨）は実質正確なので文面欠陥には数えていない。
5. **types.SimpleNamespace の状態表示**: 追加した属性が実行後の状態表示に現れない（値は存在し print では読み出せる）。表示側の attrsBag 簡略化（PY-ENGINE の O-B 家族）。是正文面には留保として明記済み。

## 4. 欠陥と裁定しなかったもの（検証の上で正確）

- contextlib の未対応8件の共通理由「with 文は標準ライブラリのネイティブオブジェクトの __enter__/__exit__ を呼ばないため」— suppress／nullcontext／closing が実際にその理由文で停止し、ネイティブ StringIO の with でも as 変数が未確定値になる実測と一致。正確。
- `with` 項目・ExitStack.enter_context の caution — ユーザー定義 __enter__/__exit__ が呼ばれる実測、ネイティブでは呼ばれない実測と一致。
- サブクラス化・クラス構文が名前付きで停止する家族（HTMLParser／JSONEncoder／enum.Enum／typing.TypedDict／dataclasses）— いずれも実際に停止することを実測。理由文は正確。
- configparser.ConfigParser（read_string は動作、ファイル read() は項目固有の理由で停止し caution の誘導どおり）、sys.getprofile/gettrace の setter 前提、os.statvfs_result/os.uname_result の括弧書き、C++ reserve→capacity、Ui.Vision ラベル→gotoIf/gotoLabel、ImageJ File.open の print(handle) caution（print が出力側へ流れる挙動自体は caution が開示済み）、ImageJ の由来・GUI 開示家族 — いずれも実測・ステータス照合で正確。
- VBA 家族: Err.Number→Err.Clear（項目自体が無く停止）、Nothing→Is Nothing、Option Base→ReDim、Rnd、Range 複数セル Value、定数430件の「同名の変数は宣言できません」（代入・Dim の両方で実測）等は正確。
- python collections.abc の isinstance caution — エンジンが False を返す制限を開示する文面で、文面と開示は一致（忠実度自体は PY-ENGINE／PY-REF の領域）。
- enum.FlagBoundary の caution — 添字アクセスは表示上のプレースホルダを返すだけでメンバーと一致しない（== で False を実測）、len／反復は TypeError で停止するため、「使えません」は実質正確と裁定。
- 自己開示型の参照専用分類（python str.format 簡易、cloudformation str.format、vba SetAttr、vba FormatDateTime）— caution 自身が「未対応分類の参照専用として残していますが、X 自体は実行できます」と明記しており、欺瞞性はないため観察事項に留める。
- 残りの相異なる caution 約317種は、形式限定・ケース限定・値の由来・ロケール等の開示で、項目が主形式では対応している事実と矛盾しないことを精読で確認した。

## 5. 観察事項（欠陥に数えない）

- **未対応理由の置き場所**: R 高度 未対応 6,225件・VBA 高度 未対応 45件は caution が空だが、理由は description 内のとして画面に開示されている（サンプル3件ずつで確認）。一括収穫時のデータ規約であり、開示欠陥ではない。
- types.*Type 群の description の「未検証」表記は束ね型の F-16 規約で、caution 側に E1 検証済みの正確な文面がある。codecs.escape_decode／escape_encode は CPython に存在しない名前であることを caution が正確に説明する phantom-name 項目。
- columnize の表示幅: 監査中のプローブ経路で一度だけ1スペース出力が観測されたが、実機・worker 式・正準 import の3経路で再測定し、全て実機と同じ2スペースで一致した。初期観測は同一プロセス内で多数のプローブを連続実行した際の測定アーティファクトと判断する（単独再現なし）。

## 6. 角度別台帳

土台 4f2e237 に対し全角度を新規に実施した。機械照合ハーネスの実測値: 設定33／簡易 1,407項目／高度 30,177項目／テンプレート実行 314件・パス 334・trace 3,163。

| 角度ID | 実施方法と結果 |
|---|---|
| F-04 リファレンス文面の正確性 | **中心角度**。全型の caution・description を抽出・精読し、能力否定文面は高度モードで実実行＋実機突合で裁定。新規文面欠陥 46項目＋テンプレート1件（第2節）。残り約317種の caution は開示として正確と裁定 |
| C-12 宣言と振る舞いのマトリクス | status=supported × 否定文面の候補 1,112件を機械抽出し、全数を精読＋代表例を実行裁定。矛盾は第2節の46項目に集約。unsupported 側の理由文も標本実行で照合（contextlib 家族等） |
| F-02 リファレンス完全性 | ハーネスの到達性照合（アプリ検索述語で束ね名が自項目へ届くか）で失敗 0。合併総数 30,177＝対応 11,878／未対応 18,067／未検証 232 がバッチ49統合記録と完全一致（Python 11,125＝4,914／6,011／200 含む）。回帰テストでも固定 |
| D-05 検索の正確性 | ハーネスで全束ね名の検索到達を全数照合し失敗 0 |
| D-06 リンク・チップ連携 完全性 | テンプレート参照の未解決 0、リンク 448件。チップ脱落は trace／scan 合計175出現で、種類別件数（C# 25種・JS 24種・C++ 53種・AHK 2種）が台帳 RG-653 の裁定範囲と完全一致。R 10種・VBA 5種は設計上吸収される名前で新規形状なし。テンプレート id 重複 0 |
| D-07 テンプレート trace 機械走査 | 強パターンの内部トークン漏れ 0。弱パターン 46件（null 43／undefined 2／NaN 1）は第6試行と同一分布で、いずれも正当な値表示と裁定 |
| D-08 解説文の内容正確性 | 全314テンプレートを実行しエラー 0、expected 保有分の照合 20/20 一致。explain の主張照合で tpl-csv の虚偽を検出（2.6） |
| D-09 導入文とコードの対応 | テンプレート文面のモジュール言及 9文を抽出・裁定。tpl-csv のみ欠陥、tpl-fileio は「実ファイル」の限定と open 自体の未対応により正確と裁定 |
| T-01 テンプレート説明の正確性 | 全テンプレート・両モードでレベル欠落・不整合 0。タイトル・説明は D-08／D-09 と併せて照合 |
| A-18 ナレーション表記の一貫性 | 16種の narration 分布を機械走査。内部表現の漏れは D-07 と同一走査で 0。新規の表記不整合なし |
| F-03 用語集の正確性・完全性 | 用語集は簡易 140／合併 329、構造異常 0・重複 0。リファレンスとの相互言及 21組（13語）は第6試行で裁定済みの組と同一で矛盾なし |
| J-01 日本語文面の校正 | 機械走査のヒット16件は全て数式・リスティング表記の半角括弧不均衡（第6試行で裁定済みの家族）。あわせて caution 342種・description・相互参照文を全量精読し、本ラウンドの文面欠陥はこの精読から検出した |
| X-01 追加データ面の表示安全性 | ハーネス走査で innerHTML 直挿しの流路 0。出典 URL は両形式（source 文字列＋sources[].url）合算 23,834件を是正後に再集計し、全件 https・非 https 0件 |
| E-09 XSS・エスケープ | X-01 と同一走査で実施。新規データ面に出力エスケープを迂回する経路なし |
| D-17 文書ドリフト | ハーネス実測の F-02 総数・チップ範囲が台帳・統合記録と一致することを照合（文書自体の所有は DOCS レーン。本レーンは照合のみ） |
| M-01 エラーメッセージ監査（部分） | 自レーンの文面範囲では difflib.diff_bytes の停止理由の虚偽原因を検出・是正（2.5）。全数監査は言語レーンの領域 |
| E-07 テスト実測 | 第7節のゲート参照 |
| A-01〜A-17（F-04／C-12 を除く意味論角度） | 対象外: 言語別レーンの領域。本レーンでは caution の主張に必要な範囲でのみ実実行プローブを実施し、意味論そのものの欠陥は言語レーンへ委ねる（引き継ぎ第3節 2・4・5 はその接続点） |
| B群（パーサ）／C-01〜C-11・C-13〜C-16（実行モデル）／F-01（関数挙動全数）／N-01（narration 意味論の全数裁定） | 対象外: 言語別レーン・PY-ENGINE レーンの領域。本レーンはデータ表面（項目・文面・テンプレート・用語集）の整合に限定 |
| D-01〜D-04・D-10〜D-16（実ブラウザ・UI 操作） | 対象外: BROWSER レーンの領域（実ブラウザが必要） |
| E-01〜E-06・E-08・E-10・E-11／S-01／P-01 | 対象外: STORAGE レーン・統合ゲートの領域（P-01 は負荷の静かな環境が要件で、本VMのスロットリング下では実測が無効なため統合側へ） |

## 7. 是正とテスト

- 是正: データファイル25件・49行（全て caution／explain／停止理由の文面置換）。ステータス・項目数・使用例・コードは不変。F-02 は是正前後で不変（回帰テストで固定）。
- 新規回帰テスト: `tests/conv-r8-xdata.test.js`（11件）— 虚偽フレーズの全型・両モード再発防止スイープ、是正文面の固定、実実行の固定（例外属性・表示系・属性代入・@・~・casefold・csv・StrLen・ulong.MinValue）、prweek の引き継ぎ pin、F-02 不変の固定。全て合格（UTC／JST 両方）。
- 既存テストの期待値是正（1件）: `tests/muse-fix-batch2-cfamily.test.js` の RA-37 は旧文面「ulong.MinValue は…未対応として停止します」を固定していたが、簡易・高度の両エンジンで 0 を返す実測により期待値自体が誤りと証明されたため、是正後の開示文面を固定するよう書き換えた（証拠は本報告書 2.5 と新規回帰テストの実実行固定）。
- 作業中の自己検出（記録）: 是正の初回適用時、optparse の是正文面に二重引用符をエスケープせず含めたため同データファイル（41項目）が一時的に読み込み不能になった。F-02 件数の不一致（11,084）で検出し、引用符を「」へ置換して復旧。全25変更ファイルのモジュール読み込み成功と F-02 総数の回復（30,177）を再確認済みで、最終ツリーに影響はない。
- 文体ゲートでの自己検出（記録）: 全スイートで Y-5（tests/muse-fix-batch2-jp.test.js）が cloudformation:str.lower を指摘した。str.lower の是正文末を敬体（…対応しています）にしたため、plain 文体が多数派の CloudFormation／Python の「です・ます禁止」に抵触したもの。是正文面を plain 形（…対応している）へ直し、Y-5＋新規回帰テスト＋cfamily の再実行 58件が全て合格した。
- ゲート（全スイート UTC 実測）: 9,061件（土台 9,050＋新規 11）中 pass 9,053／fail 7。fail の内訳は全て裁定済み:
  - 個票同期の引き継ぎ 2件（round3、F-02(pyref)）— 第3節-3 のとおり統合時に解消する想定内の赤。
  - Y-5 文体 1件 — 上記のとおり自レーンで是正し再実行で緑を確認（全スイート側の数字には是正前の状態が残る）。
  - パス上限の時刻系 4件（audit nested macro cross product／cmd path cap／default maximum is exactly 2000 paths／powershell path explosion）— **環境要因と裁定**。素の土台 4f2e237 の worktree で対照実行したところ同じ4件中3件が同一に失敗し、残り1件も土台で 10.41秒・自ツリーで 10.51秒という約10秒の壁時計レースの境界にあった。失敗の機序は、エンジンが「変換の探索上限で停止しました」（時刻ベースの探索上限）で先に止まり 2000 パス到達前に 1 パスで終わる（1 !== 2000）ことで、本VMの共有 1.5 CPU のスロットリング下でのみ起きる。バッチ49の統合ゲート（両TZ fail 0）では合格しており、本レーンの変更（文面のみ・該当エンジン無関係）とは無関係。統合ゲートでの再実行を推奨する。
  - 対象ファイル群の個別実行では、ピン関係 2,257件中、失敗は RA-37（是正済み）と round3（引き継ぎ）のみだった。
  - 是正後の機械照合ハーネス再実行でも全数値が是正前と同一（30,177／314実行／expected 20/20／漏れ 0 等）で、文面変更が構造へ影響していないことを確認した。JST は新規回帰テスト＋cfamily の 49件で全合格。両TZ全スイートは統合ゲートに委ねる。

## 8. 収束判定への寄与

本レーンでは新規の実質的欠陥（文面欠陥 46項目＋テンプレート1件）が出たため、第7試行は収束しない。是正は自レーンで完了し、引き継ぎ5件（prweek の対是正、message_from_bytes の露出、個票4行の同期、reprlib の観察、SimpleNamespace の表示観察）を統合側へ渡す。
