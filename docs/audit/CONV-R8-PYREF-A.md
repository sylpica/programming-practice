# 収束判定ラウンド第7試行 PYREF-Aレーン報告書（フィニッシャー完遂分）

- 土台：4f2e237（修正バッチ49）。作業ツリー：`work/conv-r8-pyref-a/`
- 担当範囲：Python 参照面（実在・版ゲート・定数・引数個数・文面）
- 経緯：前任レーンが報告書・コミットなしで無言終了し、未検証の部分作業（変更11ファイル＋新規テスト＋scratch-r8/）を残した。本報告書はフィニッシャーが (1) 部分作業の全変更を実 CPython 3.12.3（/usr/bin/python3、3.12.3 を実在確認）と公式ドキュメントで裏取りして判定し、(2) レーン本来の任務（R7-V 版ゲート再走査・F-12 実在走査・引数個数走査）を完遂した結果である。
- 結論：**新規の実質的欠陥あり**。キーワード引数名の文面捏造2件（K1・K2、本レーンで是正済み）＋版ゲート開示の文面欠陥9件（V1、本レーンで是正済み）。部分作業は11ファイル全件「採用」。F-02 への影響なし（状態の増減ゼロ）。

## 1. 部分作業の判定（全12主張を実測で裏取り）

前任の変更は2群：(a) impl 4ファイルへの `classAttrs` 追加と型是正、(b) 参照文面是正6ファイル＋テストピン追随1ファイル。`classAttrs` は stdlib-registry.js に実在する正規の仕組み（クラス経由の属性読みを解決する登録面）であることを確認したうえで、各主張を実 CPython 3.12.3 で実測した。

| # | ファイル | 変更 | 裏取り（実測・一次情報） | 判定 |
|---|---|---|---|---|
| 1 | impl-advanced-cmd.js | Cmd クラス属性9件を classAttrs へ追加 | 実測：cmd.Cmd の prompt='(Cmd) '、identchars、misc_header、doc_header、doc_leading、undoc_header、ruler='='、lastcmd=''、intro=None が一致 | 採用 |
| 2 | impl-advanced-cmd.js | use_rawinput を BOOL(true) から NUM(1) へ | 実測：type は int、値は 1（bool ではない） | 採用 |
| 3 | impl-advanced-csv.js | Dialect クラス属性7件を classAttrs へ | 実測：delimiter/doublequote/lineterminator/quotechar/quoting/skipinitialspace/escapechar は全て None。strict はクラス属性として存在しないことも確認（追加されていないのが正しい） | 採用 |
| 4 | impl-advanced-logging.js | StreamHandler.terminator='\n' を classAttrs へ | 実測一致 | 採用 |
| 5 | impl-advanced-unittest.js | TestCase の longMessage/maxDiff を classAttrs へ | 実測：longMessage=True、maxDiff=640 | 採用 |
| 6 | reference-advanced-array.js | typecodes の returns を tuple→str へ是正＋未検証の虚偽文面を除去 | 実測：array.typecodes='bBuhHiIlLqQfd' は str | 採用 |
| 7 | reference-advanced-base64.js | a85decode の引数名 ignore_chars→ignorechars | 実測：inspect の実引数名は ignorechars。ignore_chars= で呼ぶと TypeError | 採用 |
| 8 | reference-advanced-codecs.js | codecs.* の caution「ため未検証」陳腐化を是正 | 対象関数は実走検証済みの状態であり、文面が実態と矛盾していた | 採用 |
| 9 | reference-advanced-codecs.js | unregister の版帰属 3.15→3.10＋「未登録時は何も起きない」是正 | 公式 3.12 ドキュメントにも "Added in version 3.10"、未登録時は do nothing と明記 | 採用 |
| 10 | reference-advanced-pathlib.js | is_dir/is_file の follow_symlinks は 3.13 追加である旨を開示 | 実測：3.12.3 の両メソッドは引数なし（follow_symlinks を渡すと TypeError 級） | 採用 |
| 11 | reference-advanced-re.js | re.PatternError が 3.12.3 に不在である開示を追加 | 実測：3.12.3 の re に PatternError は存在しない | 採用 |
| 12 | reference-advanced-zipfile.js | Path.is_symlink の版 3.14→3.12、ZIP_ZSTANDARD 不在開示、ZipFile.mkdir の版 3.14→3.11 | 実測：is_symlink は 3.12.3 に実在（リンクエントリでも常時 False を実測）、ZIP_ZSTANDARD は不在、mkdir は実在 | 採用 |
| — | tests/muse-adv-b7-r2.test.js | codecs caution の期待値を是正後の文面へ追随 | 是正文面そのものが上記 #8 で裏取り済み。証拠は本表 | 採用 |

却下・修正戻しはゼロ。前任の新規テスト tests/muse-conv-r8-pyref-a.test.js（13件）＋追随テストは実走で全件合格（下記 §5）。

### 部分作業の副産物（scratch-r8/）の棚卸し裁定

- classattr_bad.json（312件）：plain-data 型は上記で是正された19件のみ。残り293件（property 136／member_descriptor 120／getset_descriptor 26／_tuplegetter 7／cached_property 4）は、実物ではクラス経由で**記述子オブジェクト自体**が返る型。スポット検証：実物 `array.array.typecode` は getset_descriptor、`collections.ChainMap.parents` は property オブジェクトを返し、アプリはどちらも AttributeError（インスタンス経由は双方一致）。アプリは記述子オブジェクトを値としてモデル化しておらず、これはエンジン全体の既知のモデル境界であって参照面の捏造ではない。観察として記録し、本レーンでは修正しない（修正は記述子オブジェクトの値モデル化＝PYENGINE 管轄）。
- const_diffs.json（34件）：19件は classAttrs 是正で解消。hashlib.blake2 定数8件の UNDET と typing.NewType.__name__/__module__ の UNDET は第5試行裁定どおり保持（未確定≠誤り）。
- `__debug__` の DIFF はプローブ人工物と確定：アプリで `print(__debug__)` を実走し True（実物と一致）。property.__name__ はアプリが「実行時に決まる」を返す introspection 未確定家族（RG-699 観察家族）で欠陥ではない。
- real_exist.json：11,125項目中1,746件が「3.12.3 で解決不能」だが、大半はインスタンス属性・他プラットフォーム定数（errno/os/stat）・対話専用属性（sys.ps1 等）という解決器の人工物（§3 の F-12 で分類）。

## 2. 新規の実質的欠陥（フィニッシャーが発見・是正）

### K1. collections.UserList の syntax が存在しないキーワード名を教えていた（文面捏造級）
- アプリ（是正前）：syntax `UserList(iterable=None)`、caution 空、status supported。
- 実物：inspect 実測で実引数名は **initlist**。`UserList(iterable=[1,2])` は実 CPython 3.12.3 で TypeError（実測）。前任が是正した base64.a85decode（D8）と同族の欠陥。
- 是正：syntax を `UserList(initlist=None)` へ変更し、caution に「キーワードで渡す場合の引数名は、モデル対象の CPython 3.12.3 では initlist です（iterable= と書くと TypeError になります）」を追加。status は supported のまま（位置引数の振る舞いは正しい）。
- 申し送り（エンジン側、本レーンでは不触）：アプリのエンジンは `UserList(initlist=[1,2])` も `iterable=` も両方 TypeError にする（アプリ実走で確認）。実物は initlist= を受理する。エンジン側の振る舞い乖離であり PYREF-B／PYENGINE 管轄として記録する。

### K2. functools.lru_cache の syntax が合成形で、存在しないキーワードを教えていた（文面捏造級）
- アプリ（是正前）：syntax `functools.lru_cache(user_function=None, *, maxsize=128, typed=False)`。
- 一次情報：公式ドキュメントの提示は2形（`@functools.lru_cache(user_function)` の裸デコレータ形と `@functools.lru_cache(maxsize=128, typed=False)`）。実物 3.12.3 では `lru_cache(user_function=...)` は TypeError（実測）。アプリの syntax は2形を合成したもので、実在しないキーワード署名を提示していた。
- 是正：syntax を `functools.lru_cache(maxsize=128, typed=False)` へ変更し、caution に「関数を直接渡す形（@lru_cache と括弧なしで使う形）もあるが、user_function= というキーワード引数は無く、モデル対象の CPython 3.12.3 では TypeError になる」を追記（既存 caution は保持）。

### V1. 版ゲート開示の文面欠陥9件（caution を明示不在開示形へ強化、status は supported 維持）
§3 の再走査で発見。第6試行の維持裁定の根拠「caution に明示の不在開示がある」は、次の9件については文面と食い違っていた（版タグ止まり）。いずれも公式ドキュメントに基づく再現であること自体は正しいため反転はせず、queue.Queue.shutdown／float.from_number の完全形に倣って明示形へ強化した。
- heapq.heappop_max／heappush_max／heappushpop_max／heapreplace_max：caution は短形「3.14 で追加された関数のため、公式ドキュメントの意味論で照合した」のみだった → 「3.14 で追加された関数のため、モデル対象の CPython 3.12.3 には存在せず、呼び出すと AttributeError になります。本アプリでは公式ドキュメントの意味論に基づいて再現しています」へ。heapify_max（「実走できず」clause を持っていた）と fractions.Fraction.from_number（同）も家族内の明示形へ統一した（計7件を同一の物差しに統一）。
- ast.TemplateStr／ast.Interpolation：caution は「3.14 以降で追加されたノード。本アプリでは値として構築・操作できる」＝版タグのみ → 「…モデル対象の CPython 3.12.3 には存在しません（3.12.3 では AttributeError になります）。本アプリでは値として構築・操作できるよう再現しています」へ。
- ast.compare：caution は「3.14 以降の関数。ドキュメントの仕様に基づいて実装している」＝版タグのみ → 明示形へ。

## 3. レーン本来の任務の実施結果

### R7-V 版ゲート再走査（第6試行家族の再走査）
方法：統合リファレンス全項目（items.json、前任 scratch の収穫を F-02 テストで土台と同一と確認のうえ使用）と実 CPython 3.12.3 の実在照合（real_exist.json）を突き合わせ、module 級の「supported かつ 3.12.3 で解決不能」229件を caution 文面の開示形で機械分類し、全件を裁定した。
- 189件：caution に明示の不在開示あり → 維持で正。
- 残りは全件裁定済みで、内訳は次のとおり。(a) 私の正規表現が「存在せず」形を取りこぼしただけで完全形の開示があったもの：queue.Queue.shutdown、unittest.TestCase.assertStartsWith／assertEndsWith／assertNotStartsWith／assertNotEndsWith、ast.AST._field_types、float.from_number、complex.from_number。(b) 明示開示あり（ABS 分類）：configparser 新エラー3件、platform.android_ver／ios_ver／invalidate_caches、sys.abi_info、sys の lazy imports 群、sys._clear_internal_caches／_is_gil_enabled、zlib.ZLIBNG_VERSION／adler32_combine／crc32_combine、importlib.metadata.MetadataNotFound、statistics.kde 系、operator.is_none 系。(c) array.array.clear：公式 3.13 ドキュメントで "Added in version 3.13" を確認＝捏造ではなく、「ローカルの CPython 3.12 では実走できず」の開示あり。(d) inspect.Parameter.kind.description：実物 3.12.3 で kind 値に 'positional-only' が実在する解決器人工物、欠陥なし。(e) 版タグ止まりで開示を欠いていた9件 → §2 V1 で強化（第6試行の「開示あり」という記述はこの9件については不正確だった旨をここに明記する）。
- NONE 分類の module 級は全件、束ね項目の子名前という収穫人工物（collections.somenamedtuple.*、csv.csvreader/csvwriter.*、hashlib.hash/shake.*、re.PatternError.*、zlib.Decompress.*）。

### F-12 実在走査
- 項目総数 11,125件について実在照合を実施。1,746件の「解決不能」は §1 のとおり大半が解決器の人工物（インスタンス属性・他 OS 定数・対話専用属性）であり、捏造の新規検出はゼロ。アプリ側のみ解決する名前の新規リークは本レーン範囲では検出されなかった（スタブ登録の実在リーク一掃は PYREF-B の申し立て範囲）。

### 引数個数・引数名走査（arity）
- 前任の名前差異979件は大半が公式ドキュメント提示形との命名慣習差異（print／isinstance／divmod 等）で欠陥ではない。件数不一致246件は `()` プレースホルダ収穫家族（email／http／locale／mimetypes／urllib／xml／sysconfig 等、説明文が「詳細は公式ドキュメントを参照」と委ねる均一形式）と例外コンストラクタ等の簡略提示であり、第6試行の「arity fidelity 65件＝観察」裁定と同族の記録済み慣習として、母数を実測値として記録する。
- ただし「実物では TypeError になるキーワード名を既定値つきで教える」a85decode 級は実在し、前任データでちょうど5件：a85decode（前任が是正）、pathlib is_dir／is_file（前任が是正）、そして新規2件＝§2 の K1・K2（本レーンで是正）。この級は全件処理済み。

## 4. F-02 への影響
なし。状態の増減ゼロ。Python 11,125 = 対応 4,914／未対応 6,011／未検証 200（回帰テストで実測確認）。K1・K2・V1 はいずれも文面のみの是正で status は不変。

## 5. テスト結果
- レーン回帰テスト（tests/muse-conv-r8-pyref-a.test.js 18件＝前任13＋フィニッシャー5、tests/muse-adv-b7-r2.test.js のピン追随分を含む計29件）：UTC・JST 両方で 29/29 合格。
- フルスイート（UTC、`npm test`）：9,068件／合格 9,061／失敗 6／skip 1。失敗6件は全て環境要因と分類した：パス上限の壁時計フレーク3件（cmd path cap 10.2秒、conv-r4 pathcap 6.8秒、powershell path explosion 10.1秒）、x3 deque（C++ テスト。再走で合格）、B4S-FIX F9（R の数値極端値。「探索上限」停止の署名で、単独再走では自ツリーでも合格）、R25-N4 deep nesting（**未改変の土台ツリー 4f2e237 でも同一に失敗**することを対照実行で確認＝既存の環境条件であり本レーンの回帰ではない）。本レーンの変更面（Python 参照・impl）に起因する失敗はゼロ。

## 6. 角度別台帳
| 角度ID | 実施方法と結果 |
|---|---|
| F-04 文面の正確性（版帰属・シグネチャ・定数・既定値） | 全項目の caution／syntax／returns を実 CPython 3.12.3 実測＋公式ドキュメントで照合。部分作業12主張を全件裏取り（§1）。新規に K1・K2（キーワード名捏造）と V1（開示欠落9件）を検出・是正 |
| R7-V 版ゲート再走査（F-04 の版ゲート特化） | supported×3.12.3不在の229件を全件分類・裁定（§3）。189件は開示あり維持、9件は開示強化、残りは開示あり／人工物と確定 |
| F-12 実在走査 | 11,125件を実物と双方向照合。捏造の新規検出ゼロ。1,746件の解決不能は人工物と分類（§3） |
| 引数個数・引数名（F-04 の引数特化） | 名前差異979件・件数不一致246件を分類し慣習として記録。TypeError 級のキーワード名捏造は5件中残り2件（K1・K2）を是正し全件処理済み |
| 定数の正確性 | const_diffs 34件を棚卸し：19件は classAttrs 是正で解消、blake2／NewType の UNDET は保持裁定を維持（§1） |
| クラス経路の属性実在（classattr 走査） | 312件を型で分類。plain-data 19件は部分作業で是正済み。記述子型293件はモデル境界として裁定記録（§1、スポット検証つき） |
| F-02 完全性 | 件数テストで実測：11,125 = 4,914／6,011／200、土台から不変（§4） |
| F-01 挙動（参照面の範囲内） | 回帰テスト内の例文実走（classAttrs 解決・use_rawinput の型・typecodes の値等）で裏取り。全関数の挙動全数は PYREF-B／PYENGINE の範囲 |
| A-01 一次情報照合 | 版帰属・引数名は公式ドキュメント（3.12／3.13／3.15）と実物の双方で照合（codecs.unregister、array.clear、lru_cache の2形提示等） |
| C-11／C-12（公式カタログ完全性／宣言と振る舞い） | 対象外：CATALOG レーンの担当。本レーンは参照項目の実在・文面に限定し、宣言と振る舞いの突合は F-12 と F-02 件数で部分的に担保 |
| A群の意味論角度（A-02〜A-18）、B群（パーサ）、C群（実行モデル）、D群（UI）、E群（保存・基盤）、F-03（用語集）、T-01、M-01、J-01、A-01（アクセシビリティ）、P-01、S-01、D-17、N-01、X-01 | 対象外：いずれも他レーン（PYENGINE／PYREF-B／XPARSE／BROWSER／DOCS 等）の担当範囲であり、本レーンの参照面（実在・版・定数・引数・文面）には属さない。K1 のエンジン側乖離のように境界で検出したものは申し送りとして記録した |
