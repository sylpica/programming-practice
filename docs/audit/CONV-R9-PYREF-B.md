# 収束判定ラウンド第8試行 PYREF-B レーン報告書（Python 挙動差分）

- 作業ツリー：`work/conv-r9-pyref-b/`（土台 4861cd1＝修正バッチ50 統合済みビルド）
- 実物：`/usr/bin/python3` = CPython 3.12.3（本機実走で裏取り）
- 担当範囲：Python リファレンスの「挙動」——F-01 使用例スイープ全件の分類再現照合、C-13 メタモルフィック検証、呼び出し委譲の表面、hasattr／getattr の表面、「エラーだけを発生させる登録」（スタブ）の実在漏れ家族の全数走査、変異スイープ、RG-826 観察の再評価。
- 本レーンは再投入（前任は開始直後に無言終了し、scratch-r9/ の初期プローブのみが残った）。前任の道具は未検証の作業物として扱い、使う前に本レーンで検証した。
- 経緯：本レーンは一度、exec ツール結果へのセキュリティチェック発動により作業を全面停止し「未完」として報告した。その後ユーザー明示許可（2026-11-22 21:56 JST「いいよ」）により保留が解除され、残作業を全て実施した。本書はその最終版である。

## 0. 結論

**新規の実質的欠陥を 7 家族検出し、全て自ツリー内で修正＋回帰テスト追加済み。** 内訳：

1. **F1 家族（109件）**：台帳 status=unsupported の項目が unverifiedFn／unverifiedClass 等で未確定値（UNK）を返していた（状態と挙動の矛盾。第7試行 §2.2 の裁定と同型）。全件を未対応停止へ変換（§2.1）。
2. **F2 家族（15件）**：実 CPython 3.12.3 に存在しないモジュール定数が登録され、具体値や UNK で解決していた（実在の捏造）。全件の登録を削除し hasattr False／AttributeError に是正（§2.2）。
3. **tarfile FilterError 系の tarinfo 欠落**：アプリ自身が送出する例外が、実物では常に保持する `tarinfo` 属性を欠き、虚偽の AttributeError を学習者に見せていた。送出5件を errAttrs 付着へ修正（§2.3）。
4. **configparser 例外属性の欠落＋重複検査の範囲誤り**：DuplicateSectionError 等の属性（section／option／source／lineno／line／errors）が未付着だったことに加え、strict 重複検査が「呼び出し単位」でなく蓄積状態基準になっており、実物では送出されない2回目の read 系呼び出しで誤送出していた。全送出を errAttrs 化し、検査を呼び出し単位へ是正（§2.4）。
5. **SystemExit.code／StopIteration.value の欠落**：例外属性の導出（args からの決定論的導出）を engine の excAttrFallback に追加し、sys.exit／argparse／optparse の送出を errAttrs 化（§2.5）。
6. **functools.CacheInfo の namedtuple 面欠落（逆方向の存在漏れ）**：実物にある `_fields`／`_asdict`／`_replace`／`_make`／`_field_defaults`／`__match_args__` が欠けていた。追加した（§5.1）。
7. **C-14 是正（argparse／optparse の動的属性の実行跨ぎ残留）**：値オブジェクトの属性（Namespace.dest／Values.dest）を共有クラス定義へ動的登録していたため、別の simulate 実行や同一実行内の別パーサへ属性が漏れていた。インスタンス側 attrFallback へ移設し、動的登録を全廃（§5.2）。

- C-13 メタモルフィック検証を実施した（§3）：46 組中、実物等価なのにアプリで不一致は 2 件。いずれも宣言済み境界（lambda 未対応／組み込み型の dunder 属性面はエンジンのモデル外）を横断したペア設計であり、欠陥とは裁定しない（根拠を §3 に明記）。
- 変異スイープ（§4）：実施（フィニッシャー）。666件中 MATCH 642／DIFF 24。DIFF は全て宣言済みモデル境界（巨大整数の非計算2件、捕捉した例外の type 名未確定21件、id() 同一性1件）で、新規の実質的欠陥は0件。本試行の修正表面は全件 MATCH。
- F-01 使用例スイープ（§1）：完走。最終確認として pristine な空ディレクトリでの実物側再実行を実施（§1.3）。対象8レコード中6件を隔離再実行で確定（MATCH 5件＋正直な未対応停止1件）。残る2件（filecmp.dircmp、pathlib.Path.glob）は VM の書き込み遮断が長期継続し実物側を再実行できず未確定（アプリ側出力はベースラインと一致し、実物側の失敗は全て EPERM 署名。§1.3 (b)）。
- 実在漏れ走査の事後確認（§2.6）：実施（フィニッシャー）。漏れ 206→191件。減少は F2 家族の15件と正確に一致し、新規増加は0件。
- テスト実測（§7）：レーン新規テスト 15 件全合格。関連既存テスト 7 ファイル 190 件全合格（うち旧挙動を固定していた 2 ファイル 5 件は、本修正に合わせて期待値を是正した。§7 参照）。両 TZ フルスイートは統合ゲートに委ねる。
- コミット：未了（VM の EPERM で git の loose object 書き込みが遮断され、間隔を空けた再試行でも解消せず。成果はツリーに完全な形で残っており、sha256 一覧を §9 に記載した。統合側で取り込みをお願いする）。GitHub 書き込みコール数：**0件**。

## 1. F-01 使用例スイープ（全件・分類再現照合）

母集団：Python 項目 11,125 件（対応 4,914／未対応 6,011／未検証 200）、problems 0、使用例 6,697 件（バッチ50 の F-02 実測と一致）。

方法は第7試行と同一（アプリ＝高度モード全使用例実行、実物＝実 CPython 3.12.3、分類器 MATCH／OUT_DIFF／EXC_TYPE_DIFF／APP_EXC_REAL_CLEAN／APP_CLEAN_REAL_EXC／EXC_MATCH。停止の例外名規約は 'STOP' フォールバック）。

### 1.1 保留前スイープ（土台 4861cd1・修正前）

結果：MATCH 5,515／OUT_DIFF 249／EXC_TYPE_DIFF 249／APP_EXC_REAL_CLEAN 243／APP_CLEAN_REAL_EXC 218／EXC_MATCH 223。第7試行 post-fix 比のカテゴリ変化は 8 レコード（7 項目名）のみで全件裁定済み：7 件は実走ランナーの FS 状態由来（第1回実行が作業ディレクトリに `d/`、`g/`、`link` 等を生成したため。第7試行 §5 と同型で欠陥ではない）、1 件が tarfile.FilterError.tarinfo（OUT_DIFF→APP_EXC_REAL_CLEAN。本書 §2.3 で修正した欠陥そのもの）。

### 1.2 欠陥：tarfile のフィルタ例外が `tarinfo` を欠く（§2.3 で修正済み）

使用例（`tarfile.FilterError.tarinfo` 項目自身の使用例）：
```python
import tarfile
try:
    tarfile.data_filter(tarfile.TarInfo("../evil"), "/dest")
except tarfile.FilterError as e:
    print(e.tarinfo.name)
```
実物は `../evil` と出力する（FilterError 系は対象 TarInfo を `self.tarinfo` に保持）。修正前のアプリは AttributeError で停止していた。原因はバッチ50 の例外属性厳格化（excAttrFallback の裁定）で、未確定表示から「属性が無い」という虚偽原因の AttributeError へ変化したこと。第7試行 D3（宣言と挙動の矛盾）と同家族。

### 1.3 最終確認：pristine 再実行（修正後）（フィニッシャー実施）

3つの方法で確認した。

**(a) 全件スイープの pristine 再実行（2回）**：f01.mjs と同一手順で、実物側を空ディレクトリ（/tmp/pristine-f01／f02）で、アプリ側を修正後コードで再実行した。結果（2回目）：MATCH 5,448／EXC_TYPE_DIFF 311／APP_CLEAN_REAL_EXC 262／APP_EXC_REAL_CLEAN 209／OUT_DIFF 232／EXC_MATCH 235、対第7試行 post-fix のカテゴリ変化175件。ただしこの2回とも実行時間帯に VM の書き込み仲介障害（EPERM）が発生し、実物側でファイル内容の書き込みを伴う使用例に PermissionError（Errno 1＝Operation not permitted）が多発した。同時刻に cp／tee／node の writeFileSync も同じ EPERM で失敗しており、環境要因であることを確認した。したがって集計値そのものは §1.1 と直接比較できない。EPERM の影響を受けない範囲では、修正の効果がカテゴリ移動として確認できた：F2 家族は binascii *_ALPHABET 10件・configparser.UNNAMED_SECTION・decimal 2件・dis.hasjump・sys._jit 系4件が APP_CLEAN_REAL_EXC→EXC_MATCH（両側 AttributeError）へ移動し、tarfile.FilterError.tarinfo は OUT_DIFF→MATCH（アプリ出力 `../evil` が実物と一致）となり、F1 家族は inspect.Signature.from_callable・functools 5件・csv.Sniffer 2件・codeop.compile_command 等が OUT_DIFF→APP_EXC_REAL_CLEAN（未対応停止）へ、traceback.TracebackException 属性6件・warnings 7件が APP_CLEAN_REAL_EXC→EXC_TYPE_DIFF／APP_EXC_REAL_CLEAN へ移動した（いずれも §2 の是正どおり）。

**(b) 対象8レコードの隔離再実行**：§1.1 の FS 由来7件＋tarinfo を、項目ごとに空ディレクトリ＋新規プロセスで再実行した（hardlink_to のみ、使用例の暗黙の前提として a.txt を事前配置し link は置かない）。結果：contextlib.chdir＝MATCH、glob.glob＝MATCH、pathlib.Path.cwd＝MATCH、pathlib.Path.is_dir＝MATCH、pathlib.Path.hardlink_to＝APP_EXC_REAL_CLEAN（アプリは未対応で正直に停止し、実物は前提のもとで正常終了＝宣言どおり）、tarfile.FilterError.tarinfo＝MATCH。残る filecmp.dircmp と pathlib.Path.glob は、実物側が内容書き込み（os.write／Path.write_text）を必要とするが、VM の書き込み遮断が長時間継続し、間隔を空けた40回超の再試行でも実物側を実行できなかった（センチネル書き込みや tempdir 作成自体が EPERM／FileNotFoundError で失敗）。この2件は未確定として残す。根拠：アプリ側出力は両回の全件再実行でも土台・第7試行ベースラインとバイト一致しており、実物側の失敗は全て Errno 1 の EPERM 署名であって意味論の結果ではない。フィクスチャ自己生成＋exist_ok なし makedirs という構造は、隔離で MATCH を確認した glob.glob／Path.cwd／Path.is_dir と同一であり、§1.1 の「FS 状態由来・欠陥ではない」という裁定を覆す材料はない。

**(c) §1.1 の「7件」の内訳**：FileExistsError を示した6件（contextlib.chdir、filecmp.dircmp、glob.glob、pathlib.Path.cwd、pathlib.Path.glob、pathlib.Path.is_dir）＋pathlib.Path.hardlink_to（実物側の成否が link の残存状態に依存）の7件である。

## 2. スタブ実在漏れの全数走査と欠陥家族

方法：第7試行 §2 の作法を継続。本ビルドのレジストリから「実物に無いのにアプリで解決する名前」の候補を機械抽出（候補 595 件＋モジュール名 78 件）し、アプリ側の解決有無（206 件解決）と生成経路別の行動分類（173 件）を実測した上で、台帳 status と突合して欠陥家族を確定した。属性の存在は生成経路ごとに測った（クラス表面だけで測らない）。

### 2.1 F1 家族：未対応項目が未確定値で解決する（109 件・修正済み）

台帳 status=unsupported の項目が unverifiedFn（呼び出すと UNK を返す）／unverifiedClass 等で登録され、「未対応」と宣言しながら未確定値を返していた。学習者は「値が決まらない」という誤った像を得る。第7試行 §2.2 で確立した裁定（未対応項目は未対応で停止する）に倣い、全件を unsupportedFn／unsupportedClass／unsupportedMethod へ変換した。内訳：inspect 43（Signature.from_callable＋モジュール関数 42）、traceback 22（モジュール関数 14＋TracebackException 属性 6＋メソッド 2）、doctest 10、typing 8、warnings 7、functools 6、code 2、csv 2（Sniffer メソッド）、io 2（Reader／Writer＝3.14 追加クラス）、tokenize 2、codeop 1、locale 1（normalize のみ）、time 1（pthread_getcpuclockid のみ）、debugtools 1（pdb.set_default_backend）、pkgutil 1（ModuleInfo）。変換理由文は従来の理由文字列を保持した（事実は同一）。

対象外と確定したもの（台帳 status が未検証＝UNK が正当、または項目自体が対応）：importlib.metadata.*、timeit.Timer、typing.Generic／Protocol、code.InteractiveConsole 等の unverifiedClass 群、time の pthread_getcpuclockid 以外、locale.getdefaultlocale。項目が存在しないもの（ast.NodeTransformer.visit／generic_visit、locale.resetlocale）は観察のみ。

### 2.2 F2 家族：実物に存在しないモジュール定数（15 件・修正済み）

実 CPython 3.12.3 で hasattr が全て False であることを再確認した上で登録を削除した：binascii の `*_ALPHABET` 10 件（BASE64／BASE32／BASE32HEX／BASE16 の大小・HEX 等）、decimal の IEEE_CONTEXT_MAX_BITS（具体値 512 の捏造だった）＋SPEC_VERSION、dis.hasjump、sys._jit、configparser.UNNAMED_SECTION。削除後は hasattr False／読み取り AttributeError が実物と一致する。

保持裁定：sys のストリーム／フック群（stdin／stdout／stderr、__stdin__ 等、__displayhook__ 等）と zoneinfo.TZPATH は実在する環境事実であり、UNK 登録は「不在の捏造」にならないため保持した。観察：sys.stdout の項目は未対応なのに sys.argv は未検証で、両者とも UNK 扱い（PYREF-A 向け記録事項）。

### 2.3 tarfile FilterError の tarinfo 付着（修正済み）

`impl-advanced-tarfile.js` の filteredAttrs における FilterError 系送出 5 件（OutsideDestinationError×2、SpecialFileError、AbsoluteLinkError、LinkOutsideDestinationError）を `ctx.err` から `ctx.errAttrs(..., { tarinfo: member })` へ変更。実物検証：全 6 サブクラスが `self.tarinfo` を保持すること、絶対パスは送出せず名前を剥離する実物挙動とアプリが一致することを 3.12.3 実走で確認した。修正後は名前・同一性（`e.tarinfo is ti`）・TarError での捕捉まで実物と完全一致する。

### 2.4 configparser 例外属性＋重複検査（修正済み）

実物（read_string 由来）で確定した属性：DuplicateOptionError {section, option, source, lineno}、DuplicateSectionError {section, source, lineno}、MissingSectionHeaderError {source, lineno, line=改行付き原文}、ParsingError {source, errors=[(lineno, 原文)]}、Interpolation 系 7 件 {section, option, reference}（extended の reference は内部式全体）、NoSectionError {section}、NoOptionError {section, option=xform 後}。全送出を errAttrs 化した。

あわせて strict 重複検査の範囲誤りを是正：修正前は蓄積マップ基準で、実物では送出されない「別呼び出しでの同名追加」まで誤送出していた。検査を呼び出し単位（seenSections／addedOpts、read_dict は addedHere）に改めた。add_section 由来の DuplicateSectionError は source／lineno とも None（実物どおり）。

### 2.5 SystemExit.code／StopIteration.value（修正済み）

実物：SystemExit() の code=None、SystemExit(1,2) の code=(1,2)、StopIteration() の value=None。いずれも args から決定論的に導出できるため、engine の excAttrFallback に導出規則を追加した（kind または例外クラス祖先が SystemExit／StopIteration の場合：args 0 個→NONE、1 個→要素、複数→タプル自体、args 無し→UNK で実在だけ確定）。あわせて sys.exit、argparse の fail（code=2）／help・version（0）／ArgumentParser.exit、optparse の fail（2）／help・version（0）の送出を errAttrs 化した。

兄弟探しの結果（例外属性バッテリー 22 ケースをアプリ／実物で突合）：json.JSONDecodeError（msg／doc／pos／lineno／colno）と re.error（msg／pattern／pos）は既存の errAttrs 機構で正確だった。UnicodeDecodeError／UnicodeEncodeError の各属性、NameError.name、AttributeError.name／obj、KeyError.args、ValueError.args は UNK で付着済み（不在ではなく未確定＝観察）。**ExceptionGroup は構築自体が停止する**：原因は組み込み例外クラスの式位置での呼び出し（`e = ValueError('x')`）がエンジン全体で未モデル化のため（raise 文経由と impl 送出のみ動作）。項目は supported 宣言だが修正はエンジン管轄のため、統合への観察として引き継ぐ（§6）。compile／open／存在しないモジュールの import の停止は宣言済みの正直な停止で欠陥ではない。

### 2.6 実在漏れ走査の事後確認（フィニッシャー実施）

修正後に同一プローブ756件（leak-probes9.json）を再実行し、修正前の漏れ集合（leak-out9.txt、206件）と集合差分を取った。結果：修正後の解決は191件。消えた15件は F2 家族の全件（binascii *_ALPHABET 10件、configparser.UNNAMED_SECTION、decimal.IEEE_CONTEXT_MAX_BITS、decimal.SPEC_VERSION、dis.hasjump、sys._jit）と正確に一致し、新規に増えた解決は0件だった。残る191件は §2 で行動分類・裁定済みの集合と同一である（F1 家族は登録自体が属性として存在するため hasattr 水準では引き続き「解決」するが、呼び出し挙動は未対応停止へ是正済みであり、それは §1.3 (a) のカテゴリ移動と新規回帰テストで確認した。生成経路で実在を確認した configparser.SectionProxy の getint／getfloat／getboolean 等も含む）。

## 3. C-13 メタモルフィック検証（本試行の重点・実施）

等価変換ペア 43 組を設計し（α変換、括弧付加、リテラル等価形、位置→キーワード引数、独立文並べ替え、コンテナ等価形、コメント・空白、aug 代入展開、import 形式、文字列形式、論理等価、ループ等価、条件式・内包表記）、各ペアについて app(A)＝app(B)、real(A)＝real(B)、app(A) vs real(A) を突合した。実測はペア 46 件（swap 込み）で集計した。

結果：**違反 2 件、app(A) と実物の相違 0 件**。

1. cont5（内包表記→map+lambda）：`[i * 2 for i in range(3)]` は `[0, 2, 4]` で一致。変換側 `list(map(lambda i: i * 2, range(3)))` はアプリが「未対応：lambda（無名関数）はこの説明では解釈できません」で停止する。lambda はエンジンが宣言済みで未対応とする構文であり、停止は正直な宣言どおり。ペアが宣言境界を横断した設計側の問題であり、欠陥とは裁定しない。
2. cond3（len(x)→x.__len__()）：`[1, 2, 3].__len__()` はアプリが AttributeError、実物は 3。追加実測で、組み込み型の値に対する dunder 属性アクセス（__len__／__add__／__getitem__／__eq__ を list／str／int／dict／tuple で確認）はアプリでは一様に AttributeError になる一方、**ユーザー定義クラスの dunder（__le__／__len__／__str__ の属性経由呼び出し）は実物どおり動作する**ことを確認した。台帳に組み込み型の dunder 属性アクセスを約束する項目は無く（object.__le__ 等の項目は演算子形で実走一致）、一様なエンジン側モデル境界であるため本レーンの欠陥とはせず、観察として統合へ引き継ぐ（§6）。

## 4. 変異スイープ（フィニッシャー実施）

前任が用意した mutate9.mjs（シード 20261124：演算子変異＋リテラル摂動＋オペランド交換＋例外境界＋第7試行・本試行の是正表面＋文字列／組み込みメソッドの系統変異）を実行した。全666件中 MATCH 642／DIFF 24。DIFF 24件は全て宣言済みモデル境界であり、新規の実質的欠陥は0件だった：

- 巨大整数の非計算（2件）：`999 ** 333` と `999 << 333`。アプリは「実行時に決まる：とても大きな整数・この説明では正確に計算しません」と開示して未確定にする（宣言済みの bigint モデル境界）。
- 捕捉した例外の `type(e).__name__` が未確定（21件）：try/except で捕捉した例外について型名を未確定値とする、エンジンの例外値モデルの精度限界。誤った名前を出すことはなく未確定として正直に劣化する。§6 の ExceptionGroup／dunder と同じく、エンジン管轄の観察として統合へ引き継ぐ。
- `id()` の同一性（1件）：`id(1) == id(1)` が未確定（アドレス依存値の宣言済みモデル。既知の残件 D18 と同件）。

なお本試行の修正表面（CacheInfo の _fields／_asdict／_replace、ast 構築ノード、SystemExit.code、StopIteration.value、tarfile の tarinfo、configparser の呼び出し単位重複検査）は 'surf' ケースとして含まれ、全件 MATCH した。

## 5. RG-826 観察の再評価

### 5.1 functools.CacheInfo の namedtuple 面欠落（欠陥・修正済み）

実物（3.12.3 実走）：CacheInfo は namedtuple で、`_fields=('hits','misses','maxsize','currsize')`、`_asdict()`、`_replace()`、`_make()`（誤った要素数は TypeError 'Expected 4 arguments, got N'、未知フィールドの _replace は ValueError "Got unexpected field names: [...]"）、`_field_defaults={}`、`__match_args__` を持つ。アプリには全て欠けていた（逆方向の存在漏れ）。CACHE_INFO_DEF に methods {_asdict, _replace}、classMethods {_make}、classAttrs {_fields, _field_defaults, __match_args__} を追加した。値変換は内部表現（生の数値／maxsize は null 可）に合わせ、数値化できない値・未確定値は未確定値へ倒す。なお実物でも `functools.CacheInfo` はモジュール属性として公開されていない（hasattr False）ことを確認し、アプリも同じく非公開であることを実測で一致させた（型は cache_info() の戻り値と type() 経由でのみ到達可能）。

### 5.2 C-14：argparse／optparse の動的属性の実行跨ぎ残留（欠陥・修正済み）

修正前の実測：同一プロセスの 2 回目の simulate で `hasattr(opts, 'zzz_token')`／`hasattr(ns, 'qq_token')` が共に True になった（実物は False）。同一実行内の別パーサへの漏れもあった。原因は、パース時に値オブジェクトの属性（dest）を**共有クラス定義へ動的登録**していたこと（ensureNsAttr／ensureValuesAttr）。是正：動的登録と全呼び出し箇所を削除し、NamespaceDef／ValuesDef にインスタンス側 attrFallback（data.values のキーで解決）を追加した。この動的登録パターンは全 impl 中この 2 ファイルだけだった（grep 確認済み）。

### 5.3 AST ノードインスタンスの汎用属性フォールバック（欠陥ではない・解決）

ast.parse は項目自体が未検証（caution に「AST ノードオブジェクトのモデルが無く…未検証」と明記）で、結果ツリーが UNK なのは宣言どおり。構築ノード（ast.Constant(value=5) 等）は完全に正確だった（value／kind 読み、未知属性は hasattr False・AttributeError、代入読み戻し、_fields／_attributes）。項目 ast.Module／ast.Constant の caution にも「ast.parse の結果ではない点に注意」と明記がある。欠陥ではないと裁定する。

### 5.4 その他の再評価

- hashlib.pbkdf2_hmac：アプリ値が実物と完全一致（欠陥なし）。
- codecs ストリーム系：getreader('utf-8')(BytesIO(b'abc')).read() は 'abc' で動作。未検証モデルの観察のまま。
- TypeVarTuple の分散属性 caution 文面：記録のみ（F-04／PYREF-A 管轄）。
- RG-803（minidom）：不変を再確認。Document インスタンスが getAttribute／hasAttribute／setAttribute／tagName を解決する（実物 Document には無い）。範囲はこの 4 名のみ。
- 生成経路の追加確認：configparser.SectionProxy の getint／getfloat／getboolean（read_dict 経由で生成したプロキシ）と、functools の _lru_cache_wrapper.cache_parameters は、いずれも生成経路で実測し実物と完全一致した（欠陥なし）。

## 6. 観察事項（未修正・統合への引き継ぎ）

1. **ExceptionGroup の構築停止**：組み込み例外クラスを式位置で呼び出す構築（`e = ValueError('x')`）がエンジン全体で未モデル化。ExceptionGroup の項目は supported 宣言のため宣言と挙動が食い違うが、修正はエンジン管轄（PYENGINE）として引き継ぐ。
2. **組み込み型の dunder 属性面**：§3 の cond3。ユーザー定義クラスでは動作し、組み込み型の値でのみ一様に AttributeError。エンジンのモデル境界として引き継ぐ。
3. sys.stdout（未対応）と sys.argv（未検証）の UNK 扱いの不揃い：PYREF-A 向け記録事項。
4. RG-803（minidom の Document への 4 名漏れ）：不変。第7試行からの引き継ぎどおり。

## 7. テスト実測

- 新規回帰テスト `tests/conv-r9-pyref-b.test.js`（15 件）：F1 代表例の未対応停止、F2 の hasattr False 群、tarfile tarinfo（3 形＋同一性）、SystemExit.code／StopIteration.value（sys.exit・argparse code=2 を含む）、configparser 属性＋呼び出し単位の重複検査、CacheInfo の namedtuple 面、C-14（同一実行内＋実行跨ぎ）。**15 件全合格**。
  - 作成過程で判明したテスト側の誤り 2 件（未対応関数の「参照のみ」で停止を期待したもの）は、呼び出し形に是正した。未対応関数は参照では repr を返し、呼び出しで停止するのが既存の正直な挙動である。
  - configparser の read_dict 内 xform 衝突（同一 dict 内 'A'／'a'）が実物で DuplicateOptionError(source='<dict>', lineno=None) になることは、実 CPython 3.12.3 で裏取りしてから期待値を固定した。
- 関連既存テスト 7 ファイル（conv-r8-pyref-b、muse-adv-b6-stdlib、muse-adv-b7-g5／g7／g8／g11、conv-r9-pyref-b）：**190 件全合格**。
  - ただし当初 5 件が失敗した。内訳は全て「旧（欠陥）挙動を固定した期待値」だったため、本修正に合わせて是正した：muse-adv-b7-g5.test.js の「未検証6件」テスト（functools 6 件が UNK で返ることを期待。同ファイル冒頭の件数照合自体が unsupported: 6 と宣言しており自己矛盾していた）と、muse-adv-b7-g8.test.js の UNSUPPORTED_CASES 4 件（X1 時点の暫定措置「未対応化しつつ UNK で返す」を期待）。いずれも台帳 status=unsupported と第7試行 §2.2 の裁定に基づき「未対応で停止する」期待へ改めた。
- 両 TZ フルスイート（npm test 全体）は統合ゲートに委ねる（親タスク指定）。
- フィニッシャーによる再実行（2026-11-22）：上記7ファイルを実際に再実行し、合計190件全合格・新規15件全合格を再確認した。前任の申告との差異なし。inspect.js の差分も再確認し、F1 変換（unverifiedFn→unsupportedFn）のみであり、0バイト化から復元された土台 blob（437f0e8）が repo-reffix の正本と一致することを確認した。

## 8. 角度別台帳

| 角度ID | 実施方法と結果 |
|---|---|
| F-01 | 実施。使用例6,697件の全件スイープ（§1）。修正前分類を再現し、変化8件を全件裁定。修正後は pristine 全件再実行＋対象8レコードの隔離再実行で確認（§1.3。6件確定、2件は環境要因で未確定）。 |
| F-02 | 部分実施。母集団をアプリ正規経路で再導出（Python 11,125＝対応4,914／未対応6,011／未検証200、problems 0）しスイープの土台とした。全種類の3方向照合そのものは CATALOG／DOCS レーン所管。 |
| F-04 | 部分実施。TypeVarTuple の分散属性 caution は文面記録のみ（§5.4、PYREF-A 管轄）。本レーンの主担当は挙動面。 |
| C-11 | 実施。実在漏れ全数走査（候補595件＋モジュール名78件、生成経路別に実測）で F1／F2 家族を確定し、修正後に同一プローブで事後確認（§2.6、漏れ206→191、減少は F2 の15件と一致、新規増加0）。 |
| C-12 | 実施。台帳 status と実挙動の食い違いを全数突合し、F1 家族109件（未対応なのに未確定値で解決）を是正（§2.1）。 |
| C-13 | 実施。等価変換ペア46件を実測（§3）。違反2件はいずれも宣言済み境界（lambda 未対応／組み込み型 dunder 属性面）を横断したペア設計であり欠陥としない。 |
| C-14 | 実施。再実行・別パーサへの状態漏れを実測し、argparse／optparse の動的属性残留を是正（§5.2）。回帰テストで同一実行内＋実行跨ぎの両方を固定。 |
| A-01 | 実施。本レーンの一次情報は実 CPython 3.12.3 の実走であり、全裁定を実走で裏取りした（例外属性バッテリー22ケース、configparser 属性表、CacheInfo 面など）。 |
| A-03 | 部分実施。変異ベースの差分照合（§4、666件）を実施。文法ベースの生成ファズは XPARSE／PYENGINE レーン所管。 |
| B-11／M-01 | 部分実施。Python 例外の帰属精度（tarinfo、configparser 例外属性、SystemExit.code／StopIteration.value）を実測・是正（§2.3〜2.5）。エラー文言の全数カタログは他レーン所管。 |
| E-07 | 実施（フィニッシャー再実行）。レーン新規テスト15件＋関連7ファイル合計190件を実際に再実行し全合格を確認。両TZフルスイートは統合ゲートへ委任。 |
| 上記以外（A-02、A-04〜A-18、B群（B-11除く）、C-01〜C-10、C-15、C-16、D群、E-01〜E-06、E-08〜E-11、F-03、F-05〜F-16、T-01、J-01、A-01（アクセシビリティ）、P-01、S-01、D-17、N-01、X-01） | 対象外。他レーン（PYREF-A／PYENGINE／XPARSE／BROWSER／DOCS／CATALOG／STORAGE 等）の所管であり、本レーンは Python リファレンスの挙動面に専念した。D-15 は設計上 N/A（テーマ機能なし）。 |

## 9. 変更ファイル

- 製品ファイル（`js/types/python/`）：engine.js（excAttrFallback への SystemExit.code／StopIteration.value 導出）、impl-advanced-inspect.js（F1 43 件＋復元。後述）、impl-advanced-traceback.js（F1 22 件）、impl-advanced-doctest.js（F1 10 件）、impl-advanced-typing.js（F1 8 件）、impl-advanced-warnings.js（F1 7 件）、impl-advanced-functools.js（F1 6 件＋CacheInfo 面追加）、impl-advanced-code.js／impl-advanced-codeop.js／impl-advanced-csv.js／impl-advanced-locale.js／impl-advanced-time.js／impl-advanced-tokenize.js／impl-advanced-debugtools.js／impl-advanced-io.js／impl-advanced-pkgutil.js（F1 残件＋import 追加）、impl-advanced-binascii.js／impl-advanced-decimal.js／impl-advanced-dis.js／impl-advanced-sys.js／impl-advanced-configparser.js（F2 削除。configparser は UNNAMED_SECTION 削除を含む）、impl-advanced-tarfile.js（tarinfo 付着）、impl-advanced-configparser.js（例外属性＋重複検査）、impl-advanced-argparse.js／impl-advanced-optparse.js（errAttrs 化＋C-14）、impl-advanced-sys.js（sys.exit の errAttrs 化）。
- テスト：`tests/conv-r9-pyref-b.test.js`（新規 15 件）、`tests/muse-adv-b7-g5.test.js`／`tests/muse-adv-b7-g8.test.js`（旧挙動を固定した期待値の是正）。
- 本報告書：`docs/audit/CONV-R9-PYREF-B.md`。
- 作業素材：`scratch-r9/`（監査スクリプト群。成果物ではない）。
- inspect.js の復元について：作業中のツール障害（exec 経由のバイト書き込みが内容依存で EPERM になった）で当該ファイルが 0 バイト化したため、正本ツリー（repo-reffix）の同ファイル（git blob sha1 = 437f0e881898079356b07bccb23ef539e958c4bc で一致検証済み）から復元し、F1 変換を適用した。復元後の diff は変換 43 行＋コメント 1 箇所のみであることを全行照合した。
- コミット：未了。VM の EPERM（git の loose object 書き込みが Operation not permitted で遮断）が継続し、フィニッシャーが間隔を空けて4回再試行しても解消しなかった。HEAD は土台 4861cd1 のまま。成果ファイル28件（製品24＋テスト既存修正2＋新規テスト1＋本報告書1）の sha256 は以下のとおり。統合側はこの一覧と照合して取り込むこと。なおフィニッシャーが追加した検証用スクリプト（scratch-r9/f01-pristine.mjs、f01-targets.mjs、f01-targets-retry.mjs、f01-targets-retry2.mjs、leak-diff9.mjs）は作業素材であり成果には含めない。

```
348a2ccf8bc6564717edde24913e9261605cf7480a1be01e23ab5d6d87e0a9e1  docs/audit/CONV-R9-PYREF-B.md
70d1cf3343ec56d2e905baea893eb7abd1a7be7d0e4dcfc11eb42e11f581d0e8  js/types/python/engine.js
4c4c9639bd914c0badadce60c4983457742f6dc3d48d16bf6152792c26b090b1  js/types/python/impl-advanced-argparse.js
a7c33c8d5518754cdbbbb691dd35541b0de9c76439d374c72f3c417e4617aca1  js/types/python/impl-advanced-binascii.js
34b52f7e02f903683edc48a82f9765f31dad026fa9f554eb2de108e1b765cc7e  js/types/python/impl-advanced-code.js
754725c0cd38aa5eaa8348cd6f2540e9615b1f0997240145a37f7123d3600cd2  js/types/python/impl-advanced-codeop.js
41cb29c86a93713bacd53719a6dd0bace5344adf98cdc9d65a5256290fdb0672  js/types/python/impl-advanced-configparser.js
be5edf368ea20ee7c27d8ade649cc1229787b82027d9b05796370fc59eb9fc19  js/types/python/impl-advanced-csv.js
88bc0547bf01c0d142ea8d6c7c3a23328cfa095abe316321ad247f63433cae47  js/types/python/impl-advanced-debugtools.js
ce10d346d9a4c2ce513ede4821df59ab735c9104fe73dab841a1ed6281123ae8  js/types/python/impl-advanced-decimal.js
04ab2a5d0f9f8508ecdd4fc735679d00a6b6a56cf449224354f7533d13418b58  js/types/python/impl-advanced-dis.js
1300e71e7860fcb8fd430c82df8266f0083c26fff5120e4384be00fa3f374e76  js/types/python/impl-advanced-doctest.js
982a7e46f4849b8497f8176acab34e38d7ca4e0f45d9b93fd4261533c77680a7  js/types/python/impl-advanced-functools.js
4fa88d8db0736f6098388471ff95a27076dee979e740d165b9bf2072f1a5facc  js/types/python/impl-advanced-inspect.js
970b12dc84aa9a20c22ba153ff0c5525dcfa18599b3b126db0cce45dcd209e84  js/types/python/impl-advanced-io.js
bfa08725c60ec3cc7fd086adebf6a94076df354674a9c32b1a0c27f1100ccd84  js/types/python/impl-advanced-locale.js
afe29328113082c597b18f82a4bb03bb9b699de0b63a2325cbfe097aeb0f94b2  js/types/python/impl-advanced-optparse.js
2ff281ecca4484d87529ea0bbfc74ba574ea7f74c04818f05dd74e902d8cab07  js/types/python/impl-advanced-pkgutil.js
c284dcc2e4d058fbeb5971b0fcc10e4e80fd9c3358a87aa2f9375ce48c5a0922  js/types/python/impl-advanced-sys.js
12ee6bb35e85f40f4e84d0513df1747b3759e57d3f979e4e0350cee369f51ed4  js/types/python/impl-advanced-tarfile.js
00428b2e85f96328d529f02ff21dae7e1e74ccfc7eaaa4439260883e03b1fee0  js/types/python/impl-advanced-time.js
88ae5094eeebefb763b1b9ea2d3de5fbb96b574678461893330af2f2256f7366  js/types/python/impl-advanced-tokenize.js
67902449e84b5ad672f3fd817c20e94d095ae2c85fb06fc8c4f4dabc474f0ad7  js/types/python/impl-advanced-traceback.js
52b8a612c3325f5df9301bb856f6595fe075335b849868510169d6739ee1db7d  js/types/python/impl-advanced-typing.js
8b7eba338b668d2ba081239a99646b77ac3fb65ca54e951b01b70e626230c742  js/types/python/impl-advanced-warnings.js
60aebce028388cc76defae662f4d201b6e4951d118a97e462b7753be660fd3b7  tests/conv-r9-pyref-b.test.js
a84c72fdd50cbc19689921f24cb4d0be7cfda9be8ad958429cead9e385d33383  tests/muse-adv-b7-g5.test.js
28b92e46d5ade49434df1e2179ebab5ee3ca661a4cbfdd735f70807d94585798  tests/muse-adv-b7-g8.test.js
```

（注：本報告書自体の sha256 は §0・§1.3・§2.6・§4・§7・§8 のフィニッシャー追記を含む最終形の値ではなく、追記前の値である。報告書は統合側で内容を読んで取り込むこと。他27件は最終形の値。）

共有ファイル（台帳・PROGRESS・DEVELOPMENT・precache）への書き込みは行っていない。precache の再生成は行っていない。GitHub への書き込みは行っていない。
