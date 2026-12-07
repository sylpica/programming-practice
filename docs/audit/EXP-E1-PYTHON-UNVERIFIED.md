# 拡張フェーズ E1：Python 未検証（1,776件）の解消 — ブロック報告書

- 対象ツリー：本ブロック作業コピー（統合元 e6b3c8d）。precache 再生成・台帳・状態ファイルは統合側の担当で本ブロックでは触っていない。
- 照合ランタイム：実 CPython 3.12.3（Linux、`/usr/bin/python3`）。数値はすべて実走実測。
- 実施前裁定の適用：群U1 は「Linux／CPython 3.12.3 に値を固定し、その旨を項目内で開示する」モデル規約。固定できないものは理由明記で残置。

## 1. 結果サマリ

| 区分 | 件数 |
|---|---|
| 処理対象（元・未検証） | 1,776 |
| → 対応へ変更 | **513** |
| → 未対応へ再分類 | 2（pkgutil.ModuleInfo、time.pthread_getcpuclockid） |
| → 未検証のまま残置 | 1,261 |

Python 高度差分全体（10,902件）の状態分布：対応 3,542 → **4,055**／未対応 5,584 → **5,586**／未検証 1,776 → **1,261**。

## 2. 方法（ブロック監査を兼ねる）

1. **全件差分照合**：1,776件全ての例題を実 CPython 3.12.3 とアプリエンジンで実行し、出力・例外クラスを突合。さらに代入変数の repr ダイジェストを付けた厳密照合（UNK のトレース注記・出力を検出）で再分類。
2. **スタブ例題の識別**：例題が import＋コメントのみ、または「〜は未検証」という注記を print するだけの項目は、例題一致を証拠とみなさない。前者は **identity プローブ**（完全名を print して値・型の一致を確認できた40件のみ対応化）、後者は **実挙動プローブ**（項目の意味論を実際に使うコードで両側を照合）を別途実施。
3. **群U1 の実測固定**：errno／stat／sys／locale／platform／sysconfig／site／gc／time／zlib／lzma は実機で値を実測し、固定値＋開示 caution に置換。実在しない名前は実装から除去し、実 CPython と同じく AttributeError になる形で対応化（不在の対応化）。
4. **最終監査**：変更後のツリーで全 1,776 件を再照合し、対応化した 513 件は厳密一致を必須とした（§6）。

## 3. 群U1（プラットフォーム事実）の処理

| モジュール | 対応化 | 内容 |
|---|---:|---|
| errno | 156（全件） | 存在する133定数を実測値に固定、errorcode を実測順序の dict で実装、存在しない22定数を除去（AttributeError 一致） |
| stat | 57（全件） | 32定数を実測固定、22定数を除去、S_ISDOOR／S_ISPORT／S_ISWHT は Linux では常時 False の関数として実装 |
| sys | 68 | version／version_info／hash_info／int_info／thread_info／implementation 等を実測固定（structseq ファクトリ新設）。maxsize と hash_info.modulus はエンジンの整数モデル上限を超えるため未検証のまま（理由明記）。起動・実行時状態に依存する52件は残置 |
| locale | 82 | モデルロケールを C.UTF-8（初期状態）として実測。61定数、localeconv／nl_langinfo／setlocale の状態モデル、format_string の自前％整形（半-even 丸め含め実測一致）等を実装。normalize／getdefaultlocale は残置 |
| platform | 19 | system／machine／python_*／libc_ver 等を実測固定。android_ver／ios_ver／invalidate_caches は 3.13+ のため除去。ホスト名・カーネル文字列を含む7件は残置 |
| sysconfig | 13 | 全1,018個の設定変数を実測埋め込み。get_paths／get_path／get_preferred_scheme 等を実装 |
| site | 2 | PREFIXES／getsitepackages を実測固定。ユーザーホーム依存の7件は残置 |
| gc | 7 | DEBUG_* 定数と callbacks／garbage を固定。GC 実体が無い11件は残置 |
| time | 14＋再分類1 | CLOCK_* 定数を実測固定（Linux に無い6定数は除去）、get_clock_info を実装。pthread_getcpuclockid はエンジンが未対応で停止するため未対応へ再分類。時刻読み取り系20件は残置 |
| zlib | 5 | ZLIB_VERSION／ZLIB_RUNTIME_VERSION を実測値 1.3 に固定。ZLIBNG_VERSION／crc32_combine／adler32_combine は 3.12.3 に無いため除去 |
| lzma | 1 | is_check_supported をモデル liblzma の実測で実装。FILTER_LZMA1 は整数モデル上限超過のため残置 |

## 4. 群U2（証拠ベースで対応化した89件）

- **identity プローブで値・型の一致を確認（40件）**：argparse のフォーマッタ群、importlib.abc／importlib.metadata／importlib.resources.abc のクラス群、importlib.machinery の接尾辞リスト、tracemalloc のクラス群、unittest.mock の AsyncMock／PropertyMock、pstats.Stats、timeit.Timer、xml.dom.Node、email.message.MIMEPart、bdb.Breakpoint.bplist、doctest のランナー群 等（例題はコメントスタブのため、完全名の値・型を別途照合）。
- **例題の出力・実行の差分照合で一致（49件）**：codecs のエラーハンドラ6件（変換動作を再現、例外属性は不達と caution 明記）、hashlib の blake2 定数8件、datetime の fromtimestamp／timestamp（固定 tz／aware の範囲に限定し caution 明記）、numbers.Rational の numerator／denominator（Fraction 経由）、inspect の FrameInfo／Traceback（クラス自体のみ）、code の InteractiveConsole／InteractiveInterpreter（同）、io.text_encoding（文字列引数の範囲）、random.SystemRandom（getstate() が両側 NotImplementedError）等。
- **不在の対応化**：zipfile.ZipInfo.CRC／header_offset（新規インスタンスには存在しない属性で、両側 AttributeError を実測）、ast.AST._field_types（3.13+ の属性、3.12.3 では AttributeError）、WindowsError（Linux では NameError）。
- **実挙動プローブで再検証のうえ対応化（8件、上記の内数）**：abc.ABCMeta、dataclasses.InitVar、enum.EnumType、enum.property、enum.Enum.__format__、types.DynamicClassAttribute、types.EllipsisType、types.NotImplementedType（§5）。

## 5. 自己監査で検出した過大フリップと是正（重要）

当初、注記 print スタブ例題（`print('X は未検証')` とだけ書かれた例題）の項目85件（weakref 20、enum 27、types 22、contextlib 8、abc 3、dataclasses 2、pprint 2、array 1）を、例題の文字列一致だけを根拠に対応化してしまった。例題が項目を実質的に使っていないため証拠として無効と判断し、**85件全てを元の未検証（元の caution）へ差し戻し**、実挙動プローブ（85件分を新規作成し両側実走）で再判定した。結果、8件のみ再対応化し、**77件は未検証のままが正しい**と確定した（weakref は全件 UNK を返す、enum の EnumType メソッド群はクラス値への委譲が無い、types の type 同一性は大半が未モデル、contextlib は with 自動呼び出し・リダイレクトが不達、等を実測で確認）。

## 6. エンジン修正

1. **decimal.localcontext の `__exit__` が元のコンテキストを復元しない不具合**を発見し修正。原因は ContextManager のメソッドディスパッチごとに `self.data` が複製され、`__enter__` で保存した旧コンテキストが `__exit__` に渡らないこと。インスタンス値をキーにした WeakMap で保持するよう変更（実測：prec 7 → 28 に復元、実 CPython と一致）。あわせて項目の例題に import が欠けていた（両側 NameError の空虚一致だった）ため例題を是正。
2. **zoneinfo.ZoneInfo.clear_cache**：モデルにはキャッシュ対象が無く実 CPython でも戻り値 None・副作用なしのため、未検証 diag を出す実装から no-op 実装へ変更。
3. **lzma.is_check_supported**：新規実装時に未インポートの `BOOL` を参照する不具合を混入させたが、ブロック監査（パス数 0 の検出）で発見し `PyAPI.BOOL` に修正して再照合済み。
4. **sys.stdlib_module_names の例題**：集合の表示順は再現不能なため、例題を len／所属判定の決定論的な形へ変更（内容300件は所属プローブで実測一致）。

## 7. 最終監査の結果

- 対応化513件の厳密再照合：**511件が完全一致**。残り2件（decimal.localcontext、enum.Enum.__format__）は例題自体の出力は完全一致し、差分は監査ハーネスの合成ダイジェスト行（代入変数の repr を合成表示する行）でネイティブオブジェクトの repr がアプリ慣習形になる点のみ — ハーネス側の人工物と裁定。
- diag 広域スキャン（「未検証：」注記・UNK の関与）：対応化項目で検出されたのは zlib.crc32_combine／adler32_combine の2件のみで、これは例題の引数側（zlib.crc32、bytes のため未検証）が出す diag であり、当該項目自体のエラー（AttributeError）と出力は実 CPython と一致 — 人工物と裁定。
- 未対応へ再分類した2件は、アプリが未対応で正直に停止することを実走で確認済み。

## 8. 残置 1,261 件の主な理由

- **モデルプラットフォームにモジュール自体が無い**（カタログは 3.15 文書基準、照合系は 3.12.3）：compression.zstd 61、annotationlib 7。caution を「3.14 で追加され 3.12.3 には存在せず実走照合できない」旨に更新済み。
- **bytes の値表現がエンジンに無い**：bz2 10、zlib 残り15、lzma 残り12、io のストリーム群 28、tarfile 17、gzip 2、marshal 2、codecs のストリームクラス群 等。
- **モデル内部への introspection**：inspect 57、importlib 群 約110、unittest 群 約75、xml 群 254（dom 136／expat 59／sax 50／etree 9）、email 群 約110、traceback 23、bdb 25、doctest 26、code 11 等（実フレーム・実パーサ・実ローダが存在しないため）。
- **起動・実行時状態／ホスト事実**：sys 52、time の時刻読み取り 20、site 7、platform 7、gc 11、locale 2。
- **エンジンの整数モデル上限**：sys.maxsize、sys.hash_info.modulus、uuid.UUID.int、lzma.FILTER_LZMA1。
- **実挙動プローブで不達と確定**：weakref 20、enum 24、types 19、contextlib 8、abc 2、dataclasses.dataclass、pprint 2、array.typecodes 等（§5）。
- **builtins の copyright／credits／license（3件）**：実 CPython では固定文面を表示するが、B6 ブロックの裁定で「エンジンでは未定義名として停止」を意図的に採用しテストで固定済み。本ブロックではその裁定を覆さず未検証のまま残置する（基盤エンジンへの _Printer 値の追加は統合側の判断事項として報告する）。

## 9. テスト

- 追加：`tests/muse-e1-python-unverified.test.js`＋`tests/muse-e1-expected.js`（対応化513件の例題を CPython 3.12.3 実走の期待結果と照合。例外クラス一致・UNK 不関与まで検査）。
- 更新：状態分布の pin を実測値へ前進（B6-py1、G1、G3、G6、G7、G8、G9、G10、G11）、各群の F-04 期待表へ対応化項目を追加（G1、G2、G3、G4、G8、G9、G11。例題自体が例外になることが正しい項目は {error} 形式で例外クラスを検証）、G9 の UNK ケース表から固定化された8件を除去、G11 の diag ケースから ZLIB_VERSION を除去、R5 の STILL_UNVERIFIED から get_clock_info を KW_OK へ移動。いずれも主張の削除・弱体化は無し（pin は実測値への前進、期待表は対象拡大）。
- ゲート（自コピーで親と独立に実行）：
  - `TZ=UTC npm test`：7,577 件／pass 7,576／**fail 0**／skip 1
  - `TZ=Asia/Tokyo npm test`：7,577 件／pass 7,576／**fail 0**／skip 1
  - （skip 1件は従来分：adv-b4-r-data2 の物理照合パスの問題で E1 と無関係）

## 10. 統合側への申し送り

- 台帳は次番号 RG-686 から本ブロック分を登録すること（対応化513／再分類2／エンジン修正4点）。
- precache は統合時に再生成すること（本ブロックでは未実施）。
- copyright／credits／license の _Printer 実装は基盤エンジン変更を伴うため、実施可否は統合側で判断されたい（現状は B6 裁定どおり NameError で停止し、項目は未検証）。
