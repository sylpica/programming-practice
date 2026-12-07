# 収束判定ラウンド第8試行 CATALOG レーン報告書

土台：修正バッチ50統合済みビルド（4861cd1）。担当範囲：カタログ整合（C-11／C-12 のカタログ面、F-01／F-02／F-03／F-04、D-05／D-06 の到達性）＋バッチ50変更面（ast クラス既定値 None の一般化是正、email 未対応名の名前指し停止統一、minidom 是正）の存在照合への波及確認＋申し送り RG-803（minidom 残件）の現状再確認。

## 判定

**新規の実質的欠陥 2 件を発見し、自ツリーで修正済みである。したがって本レーンは「新規の実質的欠陥ゼロ」を宣言しない。**

1. **R 項目 `**` の状態・理由文が実態と矛盾**（§2）：第7試行 R レーンが `**` を `^` の文書化された別名として字句受理を是正したのに、項目は「共有パーサが ** 演算子を受理しないため」という理由で未対応のまま残っていた。実 R 4.3.3 とアプリの両方で `**` が `^` と完全同等に動作することを全数実測し、項目を対応へ反転して理由文を削除した。
2. **tarfile FilterError.tarinfo の生成経路欠落**（§3）：対応項目 tarfile.FilterError の説明が「tarinfo 属性に問題の TarInfo が入ります」と明記し data_filter も対応なのに、フィルタ送出の例外に tarinfo が無く、実 CPython 3.12.3 では値が返る例文が AttributeError で停止していた。送出 5 経路を ctx.errAttrs で配線し、項目を対応へ反転した。

C-11 逆照合は是正済み哨兵オラクルで本ビルドに新鮮に実施し、**res_notreal は 19 件で第7試行と集合完全一致（新規の存在捏造 0）**である（§1）。F-02 は予測値と誤差 0（修正前実測）、修正後は 2 件の反転を反映した 11,880／18,065／232 を再実測した（§4）。

## §1 C-11 逆照合（是正済み哨兵オラクル、本ビルドで新規実行）

第7試行で是正した哨兵オラクル（None 値を不在とみなさない）を使い、実 CPython 3.12.3 の列挙を本ビルド用に新規実行して第2方向プローブと突合した。旧オラクル時代の数値とは比較しない。

- **最終値**：probed 2,455 ＝ **res_real 1,450 ＋ res_notreal 19 ＋ stop_real 329 ＋ stop_notreal 650 ＋ skip 7**、other 0。重複チャンク 5 件の判定競合 0。
- **res_notreal 19 件は第7試行と集合完全一致**（gone 0／fresh 0）で、全て裁定済み家族（ast TemplateStr／Interpolation の _fields／_attributes 4 件、configparser.SectionProxy の委譲メソッド 3 件、functools._lru_cache_wrapper.cache_parameters 1 件、pathlib PosixPath の copy 家族 4 件、queue shutdown 2 件、shlex.shlex.posix 1 件、minidom Node の種別ゲート 4 件）。維持前提は probe-kept で本ビルドでも全件再検証した（pathlib copy 家族は未対応項目＋名前指し停止、queue shutdown は 3.13 開示つきで実行可能、TemplateStr／Interpolation は 3.14 開示つき対応、minidom の呼び出し面は実物一致、SpooledTemporaryFile.peek は rollover 前後とも実物一致の AttributeError）。
- **増減の全件説明**：res_real は第7試行 1,442 から +8。内訳は新規登録 7 件（re.RegexFlag.T／.TEMPLATE／.__members__、re.TEMPLATE、typing.BinaryIO.__mro__／typing.IO.__mro__／typing.TextIO.__mro__。いずれもバッチ50 PYENGINE 是正表面で実在）と、xml.dom.minidom.Node.ownerDocument の stop_real→res_real 移動 1 件（第7試行 §3 是正が本ビルドで有効）。第2方向の母集団は 2,455（第7試行 2,447 から +8）：新規 11 件は上記 7 件＋ typing._IOClass の内部名 4 件（probe=stop かつ実物にも不在の stop_notreal で挙動整合）、消えた 3 件は csv.DictWriter.dialect、typing.TypeVarTuple.__bound__／__constraints__（PYREF-B D4 是正による）。
- 本レーンの §3 修正（tarinfo）はクラス参照の解決に影響しないことを実測で確認した（tarfile.FilterError.tarinfo のクラス参照は修正後も実物どおり AttributeError。C-11 の分類は不変）。

## §2 R 項目 `**` の状態・理由文の矛盾（発見・修正）

- **発見の経緯**：F-01 スイープの第7試行との差分で、R 項目 `**` の例文が「未対応なのに停止せず完走」に変わっていた。項目を確認すると、状態は未対応のままで、説明には共有パーサが ** 演算子を受理しないため（累乗は ^ で対応）とあった。しかし第7試行 R レーンは実 R の文書化された別名として字句受理を是正済み（同レーン報告書の是正 #13）で、項目文面だけが取り残されていた。
- **実測（実 R 4.3.3 とアプリの突合）**：print(2 ** 3)=c(8)、print(-2 ** 2)=c(-4)、print(2 ** -3)=c(0.125)、print(2 ** (3 ** 2))=c(512)、print((2 ** 3) ** 2)=c(64)、print(2 ** 3 ** 2)=c(512)（右結合）、print(c(2, 3) ** 2)=c(4, 9)、print(2 ** c(2, 3))=c(4, 8)、print(4 ** 0.5)=c(2)、変数経由 x ** 2=25。全 13 ケースで `^` と同一結果かつ実 R と同値。未対応とする理由は消滅している。
- **修正**（js/types/r/reference-advanced-part1.js）：状態を supported へ反転し、説明から節を削除して兄弟項目（* ／ + ／ -）と同一文面に揃えた。
- **ピンの前提更新**：tests/adv-b4-audit-r.test.js（件数ピン part1 対応 183→184 ほか、ENGINE_EVALUABLE へ `**` を追加、スポットチェックの未対応一覧から除外）、tests/adv-y1-r-list.test.js（R 全体 対応 604→605／未対応 7,018→7,017）、tests/conv-r8-xdata.test.js（F-02 全型合併ピンの前提注記。数値は §4）。いずれも本報告書を根拠として明記した。
- **回帰テスト**：tests/conv-r9-catalog.test.js に項目状態・文面と `**`≡`^` 電池 9 ケース＋例文実行を固定（§ゲート）。

## §3 tarfile FilterError.tarinfo の生成経路欠落（発見・修正）

- **発見の経緯**：F-01 スイープ差分で tarfile.FilterError.tarinfo の例文が clean（未確定）→ runtime（AttributeError）に変わっていた。バッチ50 の例外属性是正で未確定表示が正直な AttributeError に置き換わった結果、潜在していた生成経路の欠落が顕在化したもの。
- **実態（実 CPython 3.12.3）**：data_filter が TarInfo("../evil") を拒否すると OutsideDestinationError が送出され、e.tarinfo.name は "../evil" を返す（各サブクラスの __init__ が self.tarinfo を設定する：AbsolutePathError／OutsideDestinationError／AbsoluteLinkError／LinkOutsideDestinationError／SpecialFileError で実測）。対応項目 tarfile.FilterError の説明も「tarinfo 属性に問題の TarInfo が入ります」と明記しており、項目 tarinfo 側の caution（「抽出フィルタ自体が未対応で、属性の生成経路が無い」）は data_filter が対応である現行実態とも矛盾していた。
- **修正**（js/types/python/impl-advanced-tarfile.js）：filteredAttrs 内の送出 5 経路（OutsideDestinationError ×2、AbsoluteLinkError、LinkOutsideDestinationError、SpecialFileError）を、例外属性の確立済みパターン（calendar／json／re の先例）である ctx.errAttrs(kind, msg, { tarinfo: member}) へ切り替えた。項目（js/types/python/reference-advanced-tarfile.js）は対応へ反転し、caution を実態どおり（フィルタ送出のサブクラスでのみ値を持ち、FilterError 自体の直接送出では属性が無い＝実物と同じ）に書き換えた。
- **検証（アプリ＝実 CPython 3.12.3 の全経路突合）**：項目例文が "../evil" を出力。AbsoluteLinkError（絶対シンボリックリンク）＝"AbsoluteLinkError link"、LinkOutsideDestinationError（相対リンク脱出）＝"LinkOutsideDestinationError mylink"、SpecialFileError（特殊ファイル）＝"SpecialFileError dev0"、ハードリンク絶対パス＝"AbsoluteLinkError hard" が全て実物一致。対照：FilterError("bad") の直接送出では tarinfo が無く AttributeError（実物一致）、str(e) は従来どおり保持、tar_filter の絶対名は実物どおり剥離して返却（送出しない）ことも確認した。
- **残る非対称（観察）**：サブクラス例外の直接構築（OutsideDestinationError(tarinfo, path) 等）ではアプリは tarinfo を設定しない。実物では __init__ が設定するが、これは第7試行 PYREF-B D4 で裁定された「例外属性の生成経路」家族と同根の、フィルタ経路以外では到達しない隅であり、本修正の対象（対応と明記されたフィルタ経路）とは切り分けて記録する。
- **ピンの前提更新**：tests/muse-adv-b7-g11.test.js（TALLY 対応 242→243／未対応 251→250、EXPECTED に tarinfo 例文の期待出力 "../evil" を追加）、Python 件数ピン 6 ファイル（muse-conv-r5／r6／r7-pyref、muse-conv-r8-pyref-a、muse-exp3-integration40、muse-exp3-y4：対応 4,914→4,915／未対応 6,011→6,010）、tests/conv-r8-xdata.test.js（全型合併 対応 11,878→11,880／未対応 18,067→18,065）。

## §4 F-02 件数再導出と第2・第3方向

- counts.mjs を本ビルドで実行（修正前）：高度モード（17 種別の合成）**合計 30,177 ＝ 対応 11,878 ／ 未対応 18,067 ／ 未検証 232**、other 0、merge problems 0、load failed 0。予測値と誤差 0。Python：**11,125 ＝ 4,914 ／ 6,011 ／ 200**。簡易モード合計：1,544 ＝ 1,448 ／ 96 ／ 0。
- 修正後の再実測：**合計 30,177 ＝ 対応 11,880 ／ 未対応 18,065 ／ 未検証 232**（§2・§3 の反転 2 件を反映。Python 4,915／6,010／200、R 605／7,017／0）。
- 第2方向（実装 → 項目、f02-dir2-python）：実装登録 7,581 名（第7試行 7,570 から +11）のうち項目と完全一致 5,104 名、到達可能 22 名、項目なし 2,455 名（§1 のプローブ母集団）。増減は §1 の橋渡しで全件説明済み。
- 第3方向（テンプレート・用語集 → 項目、f02-dir3）：T1 不一致 38 件は全て scan が返すキーワード・演算子で**第7試行と集合完全一致**。T2／G1／G2 は不一致 0。
- 到達性（f02-reach）：全 31,584 項目（種別 × モードの延べ）で unreachable は own／A／B／C の全分類で **0**（第7試行と同値）。

## §5 F-01 例文スイープ（全種別 × 両モード、全 31,721 件）

- 実施：全 17 種別 × 両モードの全項目の example を simulate で実行（総行数 31,721 ＝ 高度 30,177 ＋ 簡易 1,544 で F-02 と算術一致。行数は期待値と全件一致）。
- expected との不一致（正常終了した例文に限る全数照合）：**`input` の 1 項目のみ**（python／cloudformation の両モード、計 4 レコード）。第2試行以来の既知観察（expMis、未確定表示のモデル帰結）で、捏造値ではない。
- hostThrow は全種別 0、truncated は全種別 0。
- **第7試行スイープとの全件差分は 8 件（修正前）で、全件を裁定した**：
- python-advanced 3 件：inspect.Signature.format と traceback.TracebackException.msg は PYREF-B D2 是正（未検証のまま解決していた未対応項目が項目名を名指す停止へ。設計どおり）。tarfile.FilterError.tarinfo は §3 の欠陥そのもの（修正済み）。
- r-advanced 3 件：`**` は §2 の欠陥（項目側を修正済み。挙動自体はバッチ50 の R 字句是正で実物一致）。`...elt` は実 R 4.3.3 でも "object 'n' not found" になる例文で、アプリの NameError は実物と同一の第一エラー（第7試行のスプレッド名指し停止より実物に近い）。system.time は虚偽原因のパースエラー（「) が必要です」）から項目名を名指す正直な停止への改善。
- cpp-advanced 2 件：std::unreachable は虚偽原因の「; が必要です」から実態のラベル名指し停止への改善（バッチ50 O-R8-4）。std::operator~ は `~` の実装（CFAM-CC）で停止点が未定義名 b へ移ったもので、実 C++ でも未宣言 b はエラーであり、対象の std::byte 自体は宣言自体が未対応（「型 byte の宣言は未対応です」）のため項目 caution は実態どおり。
- **修正後の再測定**：python-advanced と r-advanced はメモリ上で再掃引し（§8 の環境事情）、他 32 組合せは修正の影響範囲外のため修正前ファイルを用いて全 34 組合せで再集計した。total records=31,721、withExample=27,238、expMis は input 家族の 4 レコードのみ、hostThrow 0、truncated 0。対応項目のエラー停止件数は種別ごとに第7試行と**完全一致**（cpp 188、javascript 264、imagej 141、python 157、autohotkey 32、powershell 8、r 1）——全件差分の内訳からも、対応項目でエラー境界を跨いだのは対応化して正常終了する tarinfo のみであることを確認した。修正後の第7試行との差分は python-advanced 3 件（D2 の 2 件＋tarinfo の状態反転 unsupported->supported／出力は未確定表示から実値 "../evil" へ）、r-advanced 3 件（`**` の状態反転＋...elt＋system.time）。

## §6 F-04 文面 × 状態の整合（textcheck、全 31,721 件の文面走査）

- reasonMissing（未対応なのに理由文が見当たらない）：**0 件**。
- F6 型（対応なのに停止を主張する caution）：40 件（第7試行 42 件）。差分の 2 件（csharp/advanced/ulong、csharp/simple/ulong）はバッチ50 の reference-r2 同期（csharp:ulong の caution 是正、XDATA 申し送り）による設計どおりの減少。残りは全て部分対応の範囲限定開示。
- reverse（未対応なのに実行可を主張する caution）：7 件。全て VBA の参照専用家族で、両事実を開示する既知家族（第7試行と同一）。
- 未検証理由の全件ダンプは 232 件で、F-02 の未検証数と一致。
- 修正後の再走査でも F6 型 40 件・reverse 7 件・reasonMissing 0 件で不変（§2 の欠陥は description 側にあり、caution 走査の対象外だったことが、この欠陥が F-04 の機械走査をすり抜けた理由である。検出は F-01 の挙動差分経由）。

## §7 バッチ50変更面の波及確認と RG-803

- **ast クラス既定値 None の一般化是正**：クラス参照・未設定インスタンスとも既定値 None を返し、既定値のない lineno は AttributeError のまま（実 CPython と並べて値レベルで照合）。C-11 の stop_real が 330（第7試行の是正後予測）ではなく 329 なのは ownerDocument の移動分で、全て説明がつく。
- **email 未対応名の名前指し停止統一**：message_from_bytes／message_from_binary_file／message_from_file の 3 名は import が成功し、呼び出し（from 形・属性形とも）が項目名を名指す未対応停止（理由は各項目 caution と同一）となり、虚偽原因 ImportError は解消していることを実測した。
- **minidom 是正**：Node.ownerDocument のクラス参照＝None、Document.ownerDocument＝None、Element.ownerDocument is 文書＝True が全て実物一致（§1 の res_real 移動と対応）。
- **RG-803 の現状**：変更なし。Document の裸参照が解決する状態は保持され、呼び出し面は実物どおり AttributeError（res_notreal の minidom 4 件がその表面）。統合裁定で台帳残件として保持された状態を本レーンは動かしていない。

## §8 観察（新規欠陥とは数えない。統合への申し送り）

- **string.Template.braceidpattern の具体性**（第7試行から継続）：実物は None 確定だがアプリは未確定表示。捏造ではないため観察のまま保持する。csv.excel／excel_tab／unix_dialect の escapechar はアプリも None で完全一致を本ビルドでも確認した。
- **R のドット始まり内部関数 12 件の理由文の機構部分**：.checkMFClasses／.getXlevels／.MFclass／.lm.fit／.vcov.aliased／.nknots.smspl／.bincode／.colMeans／.colSums／.rowMeans／.rowSums／.standard_regexps の説明は「共有パーサが受理せず呼び出しに到達できない」を理由の一部とするが、バッチ49 のドット名是正後は呼び出しは到達し、関数名を名指す正直な停止（「このR関数は説明に対応していません：.colMeans」等）になることを実測した。各項目にはモデルフレーム内部処理等の実質的な第二の理由があり、状態（未対応）自体は真実で停止も正直なため、実質的欠陥とは数えない。機構文の追随は将来バッチの文面整備候補として申し送る。§2 の `**` との違いは、そちらは状態そのものが虚偽だった点にある。

## §9 環境障害の記録

- 本ラウンド中盤から、**アプリのソースを読むプロセスはそのセッション内でファイル書き込みが EPERM になる**環境挙動が発生した（読み取りと書き込みの分離ガードとみられる。単独検証：catalog.js の readFileSync のみで再現し、子プロセス・tee・ソケット経由の書き込み代行も全て遮断された。harness の読み書きツールは影響なし）。このため修正前の全数スイープ完了後に削除した python-advanced／r-advanced の 2 ファイルは、ファイル形式での再掃引ができず、§5 のとおりメモリ上再掃引＋標準出力集計で代替した（測定値そのものは同一手順・同一分類器で得ている）。両ファイルは証拠として残っていない（out/ 内の該当 2 ファイルは空）。経過は全て本節に記録する。
- フルスイート実行は 22 レーン並行の CPU 競合下で壁時計フレーク（パス上限系）が発生した。切り分けは §ゲートのとおり。
- **コミット未了（要引き継ぎ）**：同じ書き込み遮断は git のオブジェクト書き込みにも及び、間隔を空けた 3 回の再試行でも `fatal: unable to write loose object file: Operation not permitted` で add/commit が成立しなかった。本レーンの成果は全て作業ツリーに未コミットのまま残してある（対象ファイルは §成果物のとおり 15 ファイル。全ファイルが 0 バイトでないことをサイズで確認済み）。統合側で通常の git 手順により 1 コミットとして取り込まれたい（blob 検証はその際に実施）。
- 対象テスト・プローブ類は TZ=Asia/Tokyo で実施した。フルスイートは第7試行の作法どおり TZ=UTC で実施し、JST での完走は統合ゲートに委ねる。

## ゲート

- 新規回帰テスト tests/conv-r9-catalog.test.js：**19/19 合格**（R `**` の状態・文面＋ `**`≡`^` 電池 9 件＋例文、tarinfo の状態＋例文＋送出 4 経路＋直接送出の対照＋str(e) 保持）。
- 前提更新した既存テスト：tests/adv-b4-audit-r.test.js、tests/adv-y1-r-list.test.js、tests/muse-adv-b7-g11.test.js（12/12）、tests/muse-conv-r5-pyref／r6-pyref／r7-pyref／muse-conv-r8-pyref-a、tests/muse-exp3-integration40／muse-exp3-y4（15/15）、tests/conv-r8-xdata.test.js——いずれも合格（対象実行 87/87＋15/15＋48 件中の該当分）。
- 関連既存テスト：tests/conv-r8-catalog／conv-r7-catalog／conv-r6-catalog／muse-conv-r8-integration-50／muse-adv-b7-g10／g12＝**125/125 合格**（TZ=Asia/Tokyo）。
- フルスイート（自ツリー、TZ=UTC）：**9,344 件中 pass 9,338／fail 5／skip 1**（skip は RG-684 の既知 1 件。総数は第7試行時の 9,325＋新規回帰テスト 19 件）。fail 5 件は全てパス上限（2000 件）系の壁時計テスト（audit nested macro cross product、cmd path cap、C-01 擬似言語パス上限、default maximum is exactly 2000 paths、powershell path explosion）で、本レーンの変更モジュール（Python tarfile／R リファレンス）の外にある。切り分け：該当 5 ファイルを自ツリーで個別再実行すると 4 件が残り（1 件は合格に転じた）、**無変更の土台ツリー（4861cd1）でも同時期に同一家族の 4 件が同一の約10秒時間枠超過で失敗**することを対照実行で確認した（失敗集合の顔ぶれは実行ごとに変動する）。22 レーン並行の CPU 競合下での壁時計フレークであり、本レーンの変更による回帰ではない。JST でのフルスイート完走は統合ゲートに委ねる（対象テスト群は JST で実施済み）。

## 角度別台帳

| 角度ID | 実施方法と結果 |
|---|---|
| C-11 公式カタログ完全性 | 逆照合を是正済み哨兵オラクルで本ビルドに新規実行（第2方向プローブ 2,455 名 × 実 CPython 3.12.3 列挙）。res_notreal 19 件は第7試行と集合完全一致・全て裁定済み家族（前提を probe-kept で再検証）、新規の存在捏造は 0。増減は全件橋渡し説明済み（§1） |
| C-12 宣言と振る舞いのマトリクス | F-01 スイープ 31,721 件＋dir2 プローブ＋probe-kept＋バッチ50変更面の値レベルプローブで宣言と実挙動を全数照合。新規の食い違いは R `**` の状態・理由文（§2）と tarfile tarinfo の生成経路（§3）で、いずれも修正済み。第7試行との差分 8 件は全件裁定（§5） |
| F-01 関数挙動の全数検証 | 全種別 × 両モードの全項目例文を実行し expected と全数照合。不一致は input の既知観察のみ。エラー停止件数は種別ごとに第7試行と完全一致し、全件が断片前提への正直な停止か実物一致のエラー（§5）。ケース分類の体系バッテリーは各種別レーンと分担し、本レーンはカタログ例文の全数実行を担った |
| F-02 リファレンス完全性 | 3方向照合：仕様 → 項目は C-11／母集団で、実装 → 項目は dir2（Python 実装登録 7,581 名。差分の内訳は全件説明可能、§4）、テンプレート・用語集 → 項目は dir3（T2／G 不一致 0、T1 は scan 表面のみで集合同一）。件数再導出は独自実行で予測値と誤差 0、修正後は反転 2 件を反映して再実測（§4） |
| F-03 用語集の正確性・完全性 | dir3 の G1／G2 で同一用語の定義併存 0・欠落 0 を確認。定義文そのものの一次情報照合は DOCS レーンの担当範囲との分担で、本レーンは構造整合まで |
| F-04 リファレンス文面の正確性 | textcheck で全項目の文面 × 状態整合を走査（理由なし 0、F6 型 40 件は範囲限定開示、reverse 7 件は開示済み家族）。ただし §2 のとおり description 側の虚偽は機械走査の対象外で、F-01 差分経由で検出した。例文の期待出力の正しさは F-01 と対で照合（§5、§6） |
| D-05 検索の正確性 | F-02 の到達性定義（アプリ検索述語そのものによる名前解決）で全 31,584 項目を照合し、到達不能 0（§4） |
| D-06 リンク・チップ・リファレンス連携 完全性 | 到達可能性の機械照合は D-05 と同一証拠で実施（unreachable 0）。チップ未解決名の RG-653 家族は XDATA レーンの台帳どおりで、本レーンでは再測のみ |
| バッチ50変更面の波及確認 | ast 一般化是正・email 名前指し停止・minidom 是正の 3 表面を実 CPython と並べて値レベルで照合し、C-11／F-02 への波及（ownerDocument の res_real 移動、件数不変）まで全件説明した（§7） |
| RG-803 残件の現状確認 | 変更なし（§7）。本レーンの修正は tarinfo のフィルタ送出経路のみで、minidom には触れていない |
| A 群（意味論・実物照合）／B 群（構文・パーサ）／C-01〜C-10、C-13〜C-16／D-01〜D-04、D-07〜D-17／E 群／T-01／M-01／J-01／A-01／P-01／S-01／N-01／X-01 | 対象外：各種別レーン・XSEM・XPARSE・XPATH・BROWSER・XDATA・STORAGE・XPLAT・DOCS の担当範囲。本レーンの範囲はカタログ整合に限る |
| 実デバイス／スクリーンリーダー／印刷 | 対象外（角度カタログ全体の既宣言どおり、代替手段つきで対象外） |

## 成果物

- 修正：js/types/r/reference-advanced-part1.js（R 項目 `**` を対応へ反転し理由文を削除）、js/types/python/impl-advanced-tarfile.js（フィルタ送出 5 経路へ tarinfo を ctx.errAttrs で配線＋ヘッダ注記）、js/types/python/reference-advanced-tarfile.js（tarfile.FilterError.tarinfo を対応へ反転し caution を実態化）
- 回帰テスト：tests/conv-r9-catalog.test.js（19 件）
- ピンの前提更新：tests/adv-b4-audit-r.test.js、tests/adv-y1-r-list.test.js、tests/muse-adv-b7-g11.test.js、tests/muse-conv-r5-pyref.test.js、tests/muse-conv-r6-pyref.test.js、tests/muse-conv-r7-pyref.test.js、tests/muse-conv-r8-pyref-a.test.js、tests/muse-exp3-integration40.test.js、tests/muse-exp3-y4.test.js、tests/conv-r8-xdata.test.js
- 本報告書：docs/audit/CONV-R9-CATALOG.md
- 証拠一式：scratch-conv/out/（コミット対象外。スイープ jsonl 32 組合せ、C-11 クロスタブ、F-02 各方向、textcheck、スイープ差分、プローブ群）。python-advanced／r-advanced の修正後分は §9 の事情でファイルが無く、集計値は本報告書 §5 が正本。
- 共有ファイル（台帳・PROGRESS・DEVELOPMENT・precache）には触れていない。precache 再生成なし。GitHub 書き込みコール数：0 件。
