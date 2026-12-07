# 拡張フェーズ2・ブロック X1 報告書（Python bytes 型モデル＋未検証の再棚卸し）

担当：X1 ブロック（自前ツリー `work/exp2-x1/`、土台は正本 HEAD ed2b80c）。
検証は実 CPython 3.12.3（この VM の `/usr/bin/python3`、Linux）と一次資料
（公式ドキュメント、ローカルの CPython 3.12.3 ソース `/usr/lib/python3.12/`）のみ。
プラットフォーム事実は Linux／CPython 3.12.3 で項目内に開示（既裁定どおり）。

## 1. F-02 件数（独立導出）

アプリの合成経路を使わず、文書化された合成規則を再実装した自前スクリプトで導出。

| 時点 | 合成総計 | 対応 | 未対応 | 未検証 |
|---|---|---|---|---|
| 開始時 | 11,117 | 4,756 | 5,100 | 1,261 |
| 終了時 | 11,117 | 4,878 | 5,925 | 314 |

内訳（終了時）：基礎 215（全て対応）、高度差分（appended＋overridden）10,907
＝対応 4,668／未対応 5,925／未検証 314。総数は不変。
開始時・終了時の導出を項目単位で機械比較し、移動は
未検証→対応 122 件／未検証→未対応 825 件／未検証→未検証（維持）314 件のみで、
他区分からの移動が無いことも確認済み（開始時導出は土台ツリー ed2b80c から
再生成して照合）。

## 2. 範囲1：bytes 値モデル

### 2.1 表現の統一（核心）
bytes の値表現が二重に存在した。エンジン本体（`js/types/python/engine.js`）の
`{__bytes}`／`{__bytearray}`／`{__memview}` と、B7 G7 共通基盤
（`impl-advanced-g7-common.js`）の独自値 `{__native:'g7.bytes'}`、さらに
g13-common の並行した独自 bytes クラス。G7 側はメソッドが hex／decode のみで、
struct・base64・hashlib 等の生成物に `.split()` 等が使えない等のシーム欠陥が
あった（差分プローブ 36 件中 7 件が NG、全てこの二重表現が原因）。
- g7-common／g13-common の `makeBytesVal` をエンジン形 `{__bytes}` に変更（各1行）。
  統一後、シームプローブ 36/36 通過。
- 根本原因の一つは `PyAPI` が bytes 系ヘルパーを一切 export していなかったこと。
  PyAPI に BYTESV／BYTEARRAY／MEMVIEW／isBytes／isBytearray／isBytesLike／
  isMemview／bytesOf／mvBytes／bytesRepr／bytearrayData／memviewData／
  mvRegisterExport／mvRelease／encodeStrToBytes／decodeBytesToStr／
  resolveEncoding／checkErrorsMode 等を公開した。
- hash の裁定：`hash()` の str／bytes／tuple は CPython でもプロセスランダム化
  （SipHash）で値が確定できないため UNK が正直なモデル。dict／set のキー意味論は
  内部キー ID で動作する。

### 2.2 実欠陥の修正（いずれも実 CPython との差分照合で確認）
- bytes.splitlines の境界を {\r, \n, \r\n} のみに是正（従来は \x0b 等でも分割）。
- hex の負の bytes_per_sep は左からグループ化（従来は符号を無視）。
- bytearray の値検証の種別混同を是正（append／extend／insert／remove／添字代入で
  TypeError と ValueError の取り違え）。extend は要素ごとに検証しながら足す。
- bytearray の del（要素・スライス）を実装（従来は虚偽の TypeError）。
- memoryview のスライス代入を実装。スライスは親バッファを共有（step 1）し、
  step≠1 は複製＋書込みを名前付き未対応で止める。
- 輸出ロック（BufferError）を実装：memoryview が生きている間の bytearray の
  長さ変更を CPython と同じ箇所で止める（一般化済み：根が `__native` の
  バッファ＝BytesIO.getbuffer でも数える）。
- with 文の memoryview 対応（終了時に release、解放後の比較は False）。
- callable() が nativeClassDef の `call` を持つ値を callable と認めるよう是正
  （codecs.lookup_error の戻り値で発見したエンジン欠陥）。

### 2.3 コーデック基盤の拡張（engine.js）
- 対応コーデック追加：utf-16／utf-16-le／utf-16-be／utf-32 系、utf-8-sig、
  cp932／shift_jis（テーブル駆動、新ファイル `js/types/python/codecs-japanese.js`。
  CPython 3.12.3 の codecs を全数実測して生成）。utf-7、euc-jp、iso-2022-jp 系、
  gbk、big5、euc-kr、cp949、koi8 系、cp1252 等は名前付き未対応のまま。
- errors ハンドラの遅延解決化（CPython はエラー発生時に初めてハンドラを引く）。
  strict／ignore／replace／backslashreplace／xmlcharrefreplace／surrogateescape／
  surrogatepass を発生時点で処理。namereplace は文字名データが無いため、
  encode 発生時は名前付き未対応、decode 発生時は TypeError（実測どおり）。
- UTF-8 デコードのエラースパンを maximal subpart 規則に是正（従来はバイト単位で
  置換個数が実物と異なっていた）。UTF-8 エンコードも自前化（TextEncoder は
  孤立サロゲートを常に U+FFFD 化してしまうため）。

### 2.4 bytes % 書式の新規実装
CPython 3.12.3 実測で意味論を確定（%d の float 切り捨て受理、%s／%b は
bytes-like のみ、%r／%a は repr テキストを latin-1＋backslashreplace で
バイト化、マッピングキーは bytes キーの辞書、等）。bytearray 左辺は bytearray 結果。

### 2.5 差分照合の規模
bytes コア＋コーデック＋% 書式のプローブ全コーパス 534 件が最終的に全通過
（除外は裁定済みの無効プローブのみ：整数上限、集合表示のアプリ全体規約、
hash ランダム化、str % の既存制限、B6 裁定項目）。

## 3. 範囲2：bytes 依存モジュールの対応化

- **struct.pack_into**（＋Struct.pack_into）：書き込み可能バッファ（bytearray／
  memoryview）への書き込みを実装し対応化。bytes 宛は TypeError、readonly は
  TypeError、負オフセットは末尾から（全て実測）。
- **zlib**：全面書き換え。crc32／adler32 を純粋実装。inflate を純 JS で実装
  （固定／動的ハフマン、格納ブロック、zlib／raw／gzip 形式の検査と照合、
  エラー文言は zlib C 実装の文字列に一致）。Decompress は再実行型の逐次モデル。
  対応化 10 件。**圧縮側（compress／compressobj／Compress）は未対応化**
  （圧縮結果のバイト列は zlib C 実装のマッチ選択・戦略に依存）。プローブ 99/99。
- **gzip**：decompress を実装（マルチメンバー連結まで、エラーは BadGzipFile／
  EOFError の対応付き）。compress は未対応化（mtime 既定値が現在時刻で
  非決定的＋deflate 本体が実装依存）。プローブで照合済み。
- **io**：BytesIO（getbuffer の実配列共有＋輸出登録を含む）、BufferedReader／
  Writer／Random／RWPair、TextIOWrapper、IncrementalNewlineDecoder を実装。
  TextIOWrapper の書き込みは CPython 3.12.3 実測で確定した「内部 pending に
  貯め、flush／write_through／改行／読み取り・seek・tell の開始時に流す」
  モデル。対応化 21 件、プローブ 48/48。
- **array**：tobytes／frombytes を実装（リトルエンディアン＝x86-64 Linux の
  ネイティブ順序）。typecodes は実測値 'bBuhHiIlLqQfd'。buffer_info は
  第1要素がメモリアドレスのため未検証維持（理由を具体化）。
- **tarfile**：TarInfo.tobuf／frombuf を実装（USTAR／GNU／PAX、チェックサム、
  pax レコードの長さはバイト数）。型定数 13 件を実値化。対応化 16 件、
  プローブ 15/15。
- **codecs**：StreamReader／StreamWriter を実装（read の size は CPython 実測で
  「デコード済み文字数の目標」として働く）。readbuffer_encode、lookup_error／
  register_error、escape_decode／escape_encode を対応化。計 16 件、プローブ 19/19。
- **marshal**：loads を実装（形式バージョン 4 の決定的パーサ、自己参照
  コンテナ対応）。**dumps は未対応化**（出力バイト列は CPython の参照カウントと
  文字列インターン状態に依存し、値モデルで追跡できない。根拠測定あり）。
  プローブ 14/14。
- **zipfile.ZipInfo**：comment／extra／create_system（=3、Unix 系の
  プラットフォーム事実を開示）の 3 件を実装し対応化。_for_archive は
  実 CPython 3.12.3 に存在しないため、G11 の ABSENT_ITEMS 慣例
  （3.12.3 に不在の項目は supported のまま例題が AttributeError になる）
  に従い supported とし、例題（hasattr → False）が実物と一致することを確認。
- **xml.etree.ElementTree.tostring**：bytes 返却を実装（既定は us-ascii＋
  数値文字参照、encoding 指定時はその codec で符号化、xml_declaration 対応）。
  tostringlist は一度対応化したが、CPython のチャンク境界がシリアライザ内部
  実装依存と実測で判明したため**未検証へ差し戻し**（理由を caution に明記）。
  minidom Node.writexml を実装。dump／canonicalize／ElementInclude は未対応化。

## 4. 範囲3：未検証 1,261 件の再棚卸し（全件決着）

決着の内訳（開始時 1,261 件に対して）：対応化 122 件／未対応化 825 件／
未検証維持 314 件。維持した 314 件は全て「なぜ確定できないか」を項目の
caution に具体的に記録した（汎用文言の caution は全て項目固有の理由へ是正）。

### 4.1 対応化した主な群（実 CPython の証拠あり）
- 範囲2の各モジュール（zlib 10、io 21、codecs 16、tarfile 16、struct 2、
  gzip 1、array 3、marshal 1、zipfile 3＋_for_archive（不在項目の慣例）、
  ET 1＋minidom 1）。
- dis の opcode 表 11 件（実 CPython 3.12.3 の dis から全数生成）。
- tokenize.detect_encoding（CPython の tokenize.py を一次資料として移植）、
  importlib.util.decode_source、importlib.util.MAGIC_NUMBER（実測
  b'\xcb\r\r\n'）、importlib.machinery.all_suffixes。
- email.header.decode_header／make_header（email/header.py から移植）、
  email.message の __delitem__、email.utils.format_datetime／
  parsedate_to_datetime（PyAPI／nativeClassDef 経由で datetime 値を生成・読解）。
- fractions.Fraction.from_decimal（Decimal 内部表現から BigInt で厳密変換）、
  unicodedata.unidata_version（実測 '15.0.0'）。
- pprint の出力系 3 件（ctx.emit の存在を B7 が見落としていた）、
  cmd.Cmd.columnize（cmd.py から移植）、calendar の印刷系 7 件＋
  Illegal 例外の属性 2 件、urllib.parse の bytes 系 5 件＋結果クラスの
  netloc 由来プロパティ（hostname／port／username／password。
  **文字列版の結果クラスにも同じ欠落があったため併せて実装**＝兄弟面の総ざらい）、
  optparse.OptionParser.get_option_group（引数はタイトルではなく
  オプション文字列であることを実測で確認）、unittest の
  assertRaises／assertRaisesRegex（呼び出し可能形式。caution に明記）。

### 4.2 未対応化した主な群（理由は項目 caution に具体化）
- xml.dom（抽象 DOM）／xml.sax／xml.parsers.expat：パーサ・ハンドラの
  意味論が値モデルに無い。enum 28 件：メタクラスフック不在等。
- importlib のファインダ／ローダ／スペック系：import 機構は固定の組み込み
  モジュール表のため。bdb／pstats／tracemalloc の実行系：フレーム／
  プロファイルの生成元が無い。inspect 57 件・types・traceback：
  フレーム／コードオブジェクトの内省基盤が無い。
- unittest の実行・収集系（TestLoader／TestSuite.run／TextTestRunner／
  FunctionTestCase／IsolatedAsyncioTestCase）、mock の patch 系・AsyncMock・
  ThreadingMock、contextlib 8 件（with がネイティブオブジェクトの
  __enter__/__exit__ を呼ばないため）、email の charset／contentmanager／
  generator／headerregistry／policy／mime／parser 系。
- bz2／lzma：圧縮・展開とも形式全体の忠実な再実装と全数検証が本ブロックの
  範囲を超えるため（DEFLATE 展開は決定的で検証可能なので実装、という
  zlib との線引きを caution に明記）。pickle.dumps／loads／PickleBuffer：
  §3 の marshal と同じ理由系。dataclasses.dataclass：ユーザー定義クラスへの
  メソッド合成・注入の基盤が無い。zoneinfo：システム tz データベース前提。
  doctest／code／typing／functools／argparse／logging／warnings の
  送出・登録系／http の CookieJar 系／numbers／abc／netrc／csv の
  ヒューリスティクス／codeop／optparse.Option.TYPE_CHECKER（関数を要素に
  持つ辞書を返せない）等。

### 4.3 未検証を維持した主な群（確定できない理由を具体化）
- sys 52 件：起動・ビルド・環境状態（argv、flags、path、modules 等）、
  整数モデルの範囲を超える値（maxsize、hash_info.modulus）。
- importlib.metadata 系：インストール済み配布物の有無・内容は環境依存。
- compression.zstd 61 件／annotationlib 7 件：3.12.3 に存在しないモジュール。
- weakref 20 件・gc 11 件：GC のタイミングで決まる。time 20 件：時刻源と
  タイムゾーン設定。datetime の now／today／fromtimestamp 系。
- **3.12.3 に存在しない docs 由来項目**（実測で確定）：unittest の
  assertHasAttr 等 4 件と setUpModule／tearDownModule、decimal の
  SPEC_VERSION／IEEEContext／IEEE_CONTEXT_MAX_BITS／Decimal.from_number、
  tomllib.TOMLDecodeError の属性 5 件、http.cookies.Morsel の属性 9 件、
  types.LazyImportType、warnings.deprecated、configparser.UNNAMED_SECTION、
  copy.replace、pathlib.PurePath.parser、mimetypes.guess_file_type、
  pdb の backend 系 2 件、dis.hasjump、datetime.date／time.strptime、
  io.Reader／Writer、binascii の定数 2 件、object.__annotate__、
  xml.parsers.expat.errors.XML_ERROR_NOT_STARTED。
- expat の版情報 3 件（リンクされるライブラリ依存）、ParseError.code／
  position（自前パーサでは実 expat と対応付けできない）、
  ET.tostringlist（チャンク境界が実装依存）。
- secrets／random の乱数出力、site／platform の環境情報、uuid の
  128 ビット値、shlex.instream、locale.getdefaultlocale、
  unittest.mock.call.call_list（連鎖の中間要素を保持していない）、
  TestLoader.testNamePatterns は TestLoader 自体の未対応化に伴い未対応へ。
- builtins の copyright／credits／license は B6 裁定により未検証を維持。
- **先行裁定を尊重して差し戻した群**：ast 5 件は R3 裁定（「ast.parse は
  未検証のまま、位置を捏造しない」）という意図的なピンがあり新証拠が
  無いため未検証を維持。gettext 8 件は R2 裁定（unverified＋caution 是正）
  を尊重し未検証を維持（理由は具体化）。unicodedata.ucd_3_2_0 は
  モジュールデータ属性でアクセス時にエラーを出せないため未検証を維持。

## 5. 範囲4：X8 との境界

`impl-advanced-vfs.js` は**触っていない**。X1 は bytes 型・bytes 依存
モジュール・未検証の再棚卸しに集中し、仮想 FS 上のファイル API 表面
（os／pathlib／shutil 等）は X8 の担当のまま（pathlib.PurePath.parser の
参照決着のみ X1 で実施＝未検証維持）。

## 6. 観測・裁定事項（親への申し送り）

1. **B6 裁定との衝突**：bytearray.resize／take_bytes と memoryview の
   index／count は実 CPython 3.12.3 には存在しないが、B6 監査が docs
   （3.15／3.14）基準で意図的に実装したもの。X1 では覆さず、観測として
   親の判断を仰ぐ。tomllib.TOMLDecodeError の属性も同族（3.12.3 に無く
   3.14 で追加）で、こちらは付けない判断をした。
2. **str % 書式**は既存の名前付き未対応のまま（X1 の範囲外）。bytes を
   渡した場合の CPython の挙動（"b'ab'"）も含め、親の裁定待ち。
3. **SyntaxError の非捕捉**：ネイティブコードから送出した SyntaxError は
   エンジンの均一規則（NONCATCH_KINDS）で except に捕捉できない。クラスと
   文言は実物と一致する。エンジン全体の規則であり X1 の欠陥ではない。
4. **近似の開示**：zlib Decompress の unconsumed_tail の消費位置は
   ビット位置からの切り上げ近似。TextIOWrapper.read は「残り全部を
   デコードし消費バイト数分だけ戻す」モデル（行境界後の不正バイト等で
   近似になる）。email.header.decode_header の Header オブジェクト入力は
   _chunks 経路の近似。
5. **tarfile の例外クラス追加**：EmptyHeaderError／TruncatedHeaderError／
   InvalidHeaderError は参照データに項目が無いが、except 句で名前解決
   できるよう excDef として追加登録した（統合時の裁定対象）。
6. **unittest.TestCase.addClassCleanup の実測**：基底 TestCase 上では
   CPython でも _class_cleanups が無く AttributeError になる（サブクラス
   専用）。エンジンは標準ライブラリクラスの継承自体が未対応のため、
   到達可能な形では再現できず未対応とした。
7. **陳腐化 caution の是正**：str.encode／bytes.decode／bytearray.decode の
   caution が「utf-8／ascii／latin-1 だけ」という旧状態のままだったため、
   X1 の実装範囲（utf-16/32 系・utf-8-sig・cp932・shift_jis と errors
   ハンドラ群）へ更新した。codecs.encode の caution も同様に更新。
8. **B7 時代の例題の欠陥**：io の BufferedReader／Writer／Random／RWPair と
   TextIOWrapper 系の例題が未定義変数（raw、raw_r、f 等）を参照しており、
   未検証の間は実行されず埋もれていた。対応化にあたり自己完結な例題へ
   書き換え、全て実 CPython と一致を確認した（計 15 件）。
9. **caution の状態語適合**：既存テスト群が要求する状態語規則
   （unverified ⇒「未検証」を含む、unsupported ⇒「未対応」を含む、
   G8／G11 群の unsupported ⇒「本アプリの高度モードでは未対応です」で
   始まる）に合わせ、維持項目・未対応化項目の caution を適合させた
   （enum 28 件への状態語付加、G8 群 108 件への接頭辞付加、維持項目への
   「未検証です。」付加 312 件、xml.dom テンプレート 126 件の是正）。

## 7. テスト期待値の変更（全て実測・一次情報の根拠あり）

- `tests/muse-adv-b6-pytypes.test.js`：`'ab'.encode('utf-16')` が
  「未対応で止まる」という旧ピンを、実測で正しく符号化できるため
  出力アサーション（`b'\xff\xfea\x00b\x00'`）＋ utf-7 の名前付き停止
  アサーションへ是正（根拠：CPython 3.12.3 実測）。削除・弱体化ではない。
- 状態件数ピンの更新（X1 の決着に伴う機械的な追随。値は全て終了時導出と
  一致）：B7 G1／G3／G5／G6／G7（REF_G7 406 件構成）／G8／G9／G10／G11 の
  各内訳ピン。G8 は UNVERIFIED_CASES から対応化・未対応化した 5 件を外し、
  未対応化した内省系 4 件を「UNK で正直に止まる」検証として分離した。
- 期待出力表への追加（追加分は全て実 CPython 3.12.3 と差分照合済み）：
  G11 の EXPECTED へ 59 件、G8 の G8_EXPECTED へ dis の 12 件
  （opmap は実物の repr と 3,106 文字完全一致を確認）、G4 の CASES へ
  6 件、G3 の G3_EXPECTED へ unicodedata.unidata_version、G1 の EXPECTED へ
  fractions.Fraction.from_decimal。
- 先行裁定ピンの更新：R2 codecs（escape_decode／escape_encode は bytes
  モデルの成立で supported へ。R2 時点の前提「bytes 表現が無い」は解消）、
  R3 io（BufferedIOBase.raw／TextIOBase.buffer は属性が存在し基底で
  AttributeError が実測どおり出るため supported へ）、R5-6 の
  STILL_UNVERIFIED から calendar 印刷系 3 件を除外（対応化のため）。
- テスト環境の構成是正：G1 テストへ decimal の impl import、G11 テストへ
  codecs の impl import を追加（アプリの合成と同じ構成にするため。
  従来は未検証で表面化しなかった不足）。
- 例題の書き換え：io の 15 件（§6-8）、zlib／gzip の往復依存 5 件
  （圧縮側の未対応化に伴い、展開例題をリテラル bytes へ変更。バイト列は
  実 CPython で生成・照合）。

## 8. ゲート結果

- 新規テスト `tests/muse-exp2-x1.test.js`：20/20 通過（TZ=UTC）。
- 差分照合コーパス（アプリ出力 vs 実 CPython 3.12.3、例外はクラス名一致・
  出力はアドレス正規化のうえ完全一致が基準）：bytes コア＋コーデック＋
  % 書式 534/534、zlib 99/99、io 48/48、tarfile 15/15、codecs 19/19、
  marshal 14/14、G11 全 supported 例題 233 件を実行しエラーは ABSENT 慣例の
  5 件のみ（実物でも AttributeError）。
- 全スイート（TZ=UTC）：7,880 件中 7,877 通過・失敗 2 件・skip 1 件。
  失敗 2 件は precache テストのみで、原因は新ファイル
  `js/types/python/codecs-japanese.js` が precache 収載集合に無いこと
  だけである。ブロック側では precache を再生成しない規律のため、
  **統合時に `node scripts/precache.mjs` を再生成すれば解消する**
  （統合側で要実施）。
- 全スイート（TZ=Asia/Tokyo）：7,876 通過・失敗 3 件（precache 2 件＋
  cmd のパス上限テスト 1 件）。cmd の 1 件は裁定済み：当該テストは
  2,000 パスの模擬に単独でも約 7〜10 秒を要し、全スイート並行負荷下で
  内部予算を超えて 1 パスで止まったもの。TZ=Asia/Tokyo の単独実行では
  自ツリー・土台ツリー（ed2b80c）の双方で 41/41 通過し、UTC 全スイート
  でも通過しているため、負荷起因のタイミングフレークと裁定する
  （X1 の変更は Python 種別のみで cmd 種別に触れていない）。

## 9. コミット

自ツリー `work/exp2-x1/` に 1 コミット（土台 ed2b80c の直上、著者
r22fix <fix@local>）。コミットメッセージ：
「拡張フェーズ2・ブロックX1：Python bytes 値モデルの統一・実装と
未検証1,261件の再棚卸し（対応化122／未対応化825／維持314）」。
対象は js/・tests/・本報告書のみ。検証用スクラッチ（scratch-x1/：
導出・差分照合ハーネスと採取結果）は証拠物としてツリー内に残すが
コミットには含めない（従来ブロックの慣例どおり）。
precache は再生成していない（§8 のとおり統合側で実施）。
