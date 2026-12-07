# 統合報告書：修正バッチ44（収束判定ラウンド第1試行の統合）

- 対象：収束判定ラウンド第1試行（土台 9864d32＝修正バッチ43 に対する10レーンの全面監査）の修正群と統合裁定の正本ツリーへの統合。
- 結論：**収束とは判定しない**。第1試行では新規の実質欠陥が複数発見・修正されたため、本統合ビルドを対象に第2試行を行う。
- 台帳：RG-720〜RG-730 を新設（累計 27,724件／730グループ、RG-01〜RG-730）。
- GitHub 書き込みコール数：**0件**。

## 1. cherry-pick 結果

土台 9864d32 の上に、指定順で10レーンの1コミットずつを全て適用した。

| 順 | レーン | 元コミット | 統合後コミット | 結果 |
|---|---|---|---|---|
| 1 | DOCS | bb8eb26 | cf85c08 | 成功（競合なし） |
| 2 | SMALL | 97a7a1d | f143378 | 成功（競合なし） |
| 3 | STORAGE | 0cd7563 | 066b9a6 | 成功（競合なし） |
| 4 | R-JS | fe99275 | e226ca1 | 成功（競合なし） |
| 5 | CFAM | 3c7a1e0 | 866de2b | 成功（競合なし） |
| 6 | PY-ENGINE | b116f2d | c51157b | 成功（競合なし） |
| 7 | PY-REF | a3217c1 | 3235da2 | **競合1件を意味的に解決**（下記） |
| 8 | VBA-IJ | 91a23e1 | d5b705e | 成功（競合なし） |
| 9 | BROWSER | 2826944 | 4c2fa22 | 成功（競合なし） |
| 10 | CATALOG | b7b4c6e | d3fcb01 | 成功（報告書のみ） |

**競合の解決**：`js/types/python/reference-advanced-codecs.js` の6ハンク（PY-ENGINE と PY-REF が同じ codecs 項目の例文・説明を別々に是正）。F15 の実測（対応項目の全例文掃引）を担った PY-ENGINE 側を正として全6ハンクを採用した。PY-REF 側の変種は、PY-ENGINE の回帰テストが固定するカタログ例文の出力と矛盾し、`codecs.decode` の説明は「モジュールレベルの codecs.encode は bytes のみを返す」という実測事実とも矛盾するため不採用。PY-REF 側の自動マージ分（`codecs.StreamReader.readline` の caution 解消）は保持し、両レーンのテスト（46件）が統合後に合格することを確認した。STORAGE と DOCS の js/app.js は領域が重ならず自動マージされた。

## 2. 統合裁定 (a)〜(f)

### (a) F5-PS：PowerShell の未定義／$null 受け手のメソッド呼び出し — 実施（1件）

parser に `methodCall` ヘルパを新設し、メソッド呼び出しの解釈を解析段階の失敗から受け手評価後へ遅延させた（新しいノード種 `methodcall`）。engine 側の帰属は、兄弟操作（添字等）の既存規則に揃えた：未定義／$null 受け手は「$null の値に対してメソッドを呼び出すことはできません」（RuntimeException）、定義済み受け手は従来どおり「未対応：.NETメソッド呼び出し」の名指し停止、`?.` 連鎖の短絡は維持。設計判断として、引数は評価しない（呼び出し自体が未対応であり、従来の解析段階失敗と同じく引数の副作用を起こさない。ただし $null 判定は受け手評価に基づく）。13ケースの実測ハーネスと回帰テスト（44-a、6件）で固定。既存ピン（exp3-y5 の `$h?.ToString()`、batch4-ps の `5.ToString()`）は不変で合格。

### (b) タブ巻き戻し防止 — 実施（候補1：古いスロットの格納抑制）（1件）

js/app.js に純関数 `adoptStoredCurrentSlot(base, final, stored, activeId, draftKey)` を新設し、save() のパイプライン（mergeDraftsForSave の直後、detectDraftConflicts の前）へ組み込んだ。根本原因は、mergeActivePrevious が未編集スロットについて保存済み版を正しく採用した後、fileDraft が現スロットとトップレベルを DOM スナップショット（復元済みの古い内容）で無条件に上書きしていたこと。対策は、現スロット（freeDraft／byTemplate[draftKey]）とトップレベルのモデル単位について「最終版が base と同一（＝このタブで未編集）かつ保存済み版が base と異なる」場合に保存済み版を採用する。保存キー（programming-practice-v3／-mode-v1／-layout-v1）は不変。conflictNotice は保険として残し、検出は防止後の結果に対して行う。回帰テスト（44-b、6件）で、報告された freeDraft 経路・byTemplate 経路・本当に編集したタブ（自分の版が勝ち、競合通知も従来どおり）・単一タブ・モデル単位の採用・保存済み無し、を固定。STORAGE レーンの既存テスト（18件）も不変で合格。
**残余**：他タブが base に無いテンプレートを「選択」した場合は最終版≠base となり抑制が働かない。この経路は消失が silent ではなく conflictNotice で通知される（防止ではなく通知）。

### (c) CATALOG の Python 所見 — 実施（439件）

#### (i) binascii（14件）

実 CPython 3.12.3 の `dir(binascii)` は14メンバー（Error、Incomplete、a2b_base64、a2b_hex、a2b_qp、a2b_uu、b2a_base64、b2a_hex、b2a_qp、b2a_uu、crc32、crc_hqx、hexlify、unhexlify）であり、統合後の binascii はこの14件のみが対応で完全一致する。架空14件（定数8＋関数6）は未対応へ反転し、caution に「モデル対象の CPython 3.12.3 には存在しないため。修正バッチ44 で実 CPython 3.12.3 の不在を実測し、分類を改めた裁定」と明記。実装側は、定数8件をプレースホルダ登録（UNK）へ（ファイル内 UU／BINHEX_ALPHABET の先例どおり。他モジュールが import する輸出定数は残す）、関数6件を名指し停止へ。あわせて実在関数のキーワード引数を実測で締め付けた（実 3.12.3 はいずれも TypeError：b2a_base64 は newline のみ、a2b_base64 は strict_mode のみ、a2b_hex はキーワード不可＝ignorechars は 3.15）。b2a_base64 の虚偽 caution（「bytes リテラルは未確定値になる」）は実測（`b2a_base64(b'abc')` → `b'YWJj\n'` が実機・アプリ双方で正しい）に基づき除去し、syntax を実シグネチャへ是正。観察（対象外）：b2a_hex は実物が受理する `sep` キーワードをアプリが拒む（従来からの軽微な厳しさ）。

#### (ii) mimetypes.guess_file_type（1件）

実装登録を名指し停止へ変更（「モデル対象の CPython 3.12.3 には存在しないため。3.13 で追加」）。`MimeTypes.guess_file_type` は元々未対応で実装なし（問題なし）。inited／knownfiles の caution から、本項目の不在を持ち込んだ借用文を除去した。

#### (iii) RG-705 再発候補176件（付録A 175件＋decimal.Decimal.from_number）

項目別裁定。当初は全件を名指し停止化したが、全テスト実行で既存ピン11件（G5／G6×2／G8×4／G9／R5-6／G12）と衝突したため、土台の登録形を176件全件について監査し、線引きを是正した。根拠は次のとおり。

- RG-705 の原型（RG-710 の解消4件、RG-718 の bind_back）は「未対応なのに**実実装が具体値（特に誤答）を返す**」もので、処置は当該項目の名指し停止だった。プレースホルダ登録（unverifiedFn／unverifiedClass／diag＋未確定値／classOnlyDef）は具体値を返さず、その「注記つきで未確定値を返して完走する」意味論はバッチ7／X1 以来、複数テスト（G5 の functools 6件、G6 の zoneinfo、G8 の X1 内省系4件、G9 の warnings.warn、R5-6 の未検証61件）で裁定済みの意味論として固定されている。CATALOG 自身も付録A の大半が placeholder 結果であることを明記している。
- よって、**具体値を返していた休眠実装20件のみを名指し停止化**した：decimal.Decimal.from_number、mimetypes.guess_file_type、logging の getChildren（空集合）／findCaller（捏造タプル）／getHandlerByName（無言の None）／getHandlerNames（空集合）、doctest の register_optionflag（捏造した 1<<12）／set_unittest_reportflags（無言の 0）、pdb.get_default_backend（存在しない関数の無言の 'pdb'）、pstats.Stats の strip_dirs／reverse_order（無言の self）、unittest の setUpModule／tearDownModule（モジュール属性として存在しない名前の無言の None）、cmd.Cmd の emptyline（無言の None）／do_help（捏造したヘルプ見出し）、argparse.Action.format_usage（無言の結合文字列）、codecs の StreamReader／StreamWriter 構築（実ストリーム実装）、email.message.EmailMessage.make_mixed（部分的な実実装）、urllib.robotparser.RobotFileParser.request_rate（実実装）。
- **プレースホルダ族156件は従来の意味論を維持**した（inspect 44、traceback 23、types 22、doctest 14、typing 8、warnings 7、functools 6、zoneinfo 5、unittest 断言4、argparse 3、cmd 1、contextlib 2、abc 1、enum 2、io 2、logging 1、pkgutil 1、time 1、pdb 1、code 2、tokenize 2、csv 2、codeop 1、locale 1）。
- あわせて、裁定範囲外の過剰変更1件を復旧した：`argparse.ArgumentParser.format_usage` は付録A 外（付録A は Action 側）で実実装が正しく動作し G12 ピンが固定していたものを、統合側が誤って停止化していた。
- 両族とも回帰テスト 44-c(iii) で固定した。残余として、`abc.ABCMeta.__subclasshook__` はプレースホルダ族に戻したため、未確定値を受け手にする経路では従来どおり完走する（エンジン全体の未確定値意味論であり、休眠実装ではない）。

#### (iv) F12 残差（84件）

CATALOG の定量化は報告書本文で83件だが、抽出集合は84件（差分は wave.WAVE_FORMAT_IEEE_FLOAT で、既に未対応）。統合ツリーで付け合わせた結果、**83件が開示 caution つきの対応、1件が未対応で、未処置の残余はゼロ**。PY-REF の開示是正が集合全体を覆っていた。caution の真実性は実測で裏付けた（例：sys.tracebacklimit は新規インタプリタで hasattr=False であり caution の記述どおり、sys.last_exc はスクリプト文脈で不在、stat.IO_REPARSE_TAG_* は Linux で全て不在）。裁定理由：これらの項目では、属性アクセスの AttributeError そのものが基盤（Linux／CPython 3.12.3）の忠実な挙動であり、捏造値を返していた binascii の架空項目とは性質が異なる。よって「対応＋開示」が正当な終状態であり、件数は動かない。

#### (v) AHK Catch／Finally（1件）

**不整合ではないと裁定し、状態は変更しなかった**。「Try/Catch 未対応」の宣言は簡易モードの semantics.support の記述であり、簡易カタログ（26項目）には Try／Catch／Finally の項目自体が無い（簡易 simulate は「未対応：この構文は説明に対応していません：Try／Catch」で停止することを実測）。高度モードには実ランタイム（runTry／ahkTry）があり、Catch（クラス＋変数／裸）・Else・Finally の動作を実測で確認した。宣言側に合わせて高度側を格下げする根拠はない。

#### (vi) decimal の裸名 NameError 例（163件）

CATALOG 掃引で decimal 147件の例が裸名（Decimal／Context 等）で NameError になっていた。切り分けの結果、**例文側の問題**（断片に import が無く、実 CPython でも同じ NameError）であることを確認した。各例で実際に使われている裸名だけを `from decimal import ...` で補う形に是正し、**147件全件を適用、146件が実機・アプリ双方で完走**した。残る1件は decimal.Decimal.from_number で、未対応化したため双方とも正しく停止する（実機は AttributeError、アプリは名指し停止）。同じ作法で同族の html.parser 16件も是正し、全件が双方で完走した。
**残余（理由つきで台帳に記録）**：gettext.GNUTranslations 5件、tomllib.TOMLDecodeError 5件、base64.decode／encode 2件、codecs.EncodedFile 1件、REPL 組み込み名（copyright／credits／license／quit／exit）5件、WindowsError 1件は、import 補完では実演可能にならない（未対応項目の例、基盤で忠実な NameError 等）ため是正しなかった。

### (d) README R-1〜R-4 と PROGRESS P-1 注記 — 実施（5件）

DOCS レーンの文案どおり適用した。R-1 の合成件数は文案の 30,169 を現行実測 **30,171** へ差し替えた。R-2 の WDL 137件は実測と一致。P-1 は PROGRESS 冒頭へ現行の完了条件（拡張後の統合ビルドでの収束判定ラウンドで新規実質欠陥ゼロ）と「状態の正は末尾 bullet」の注記を1行追加した。

### (e) C# 文言是正 — 実施（2件、局所変更のみ）

- `Double.Parse`／`Single.Parse` の2引数形：引数個数の失敗（虚偽原因）ではなく「未対応のオーバーロード（IFormatProvider 等の追加引数形）」として名指し停止にした。共用の argc ヘルパは変更していない（0引数の場合は従来どおり arity エラー）。
- `Math.Round`／`Floor`／`Ceiling`／`Truncate`／`Abs` の decimal オーバーロード：「引数は数値です」（decimal は数値であり虚偽原因）ではなく「decimal オーバーロードは未対応です」と名指すよう、各メソッドの局所的な判定（isDecimal）にのみ手を入れた。double／int の従来形は不変（実測で確認）。
**残余**：Math.Max／Min／Sign の decimal 形にも同じ虚偽原因が残るが、本裁定の範囲（Round／Floor／Abs 系）外として台帳に記録した。

### (f) R 整数風列名の順序 — 実施せず（開示のみ、2件）

実測で乖離を確認した：`m <- matrix(1:4, nrow=2); df <- cbind(data.frame(x=1:2), m)` で、実 R 4.3.3 は names が c("x", "1", "2")・`df[[2]]` が c(1, 2)、アプリは names が c("1", "2", "x")・`df[[2]]` が c(3, 4)。原因は列ストアが通常の JS オブジェクトで、整数風キーが先頭に並ぶこと。列名による参照（`df$"1"` 等）は実 R と一致することも確認した。順序保持構造への移行は R エンジン全体の表現変更であり、Y1 のリスト値モデルへの波及が避けられないため実施せず、**モデルの限界として cbind／cbind.data.frame の caution に開示を追加**した（アプリ自身が整数風列名を生成する経路が cbind であるため）。names<- で整数風名を混在させる経路でも同じ限界が成り立つ。

## 3. レーン由来の回帰とピンの追随

- **B13-R（data.frame の NULL 列）**：R-JS レーンの部品展開の是正で従来ピンと衝突した。実 R 4.3.3 の実測では `data.frame(x = NULL, y = 1:2)` は "arguments imply differing number of rows: 0, 2" のエラーであり、**従来ピン（NULL は落ちて ncol 1）が実物と矛盾する**ことを統合側でも独立に実測した。レーンの是正（実 R の dataframe.R 原典に基づく）が正しいため、ピンを実物へ追随させた（重複名のユニーク化と `data.frame(x = NULL)` の ncol 0 は不変）。土台ツリーでの対照実行でも、土台＝合格／レーンツリー＝失敗／実 R＝レーン側と一致、を確認した。
- **件数ピンの追随**（いずれも実測に基づく是正への追随で、弱体化ではない）：REF_G7（対応 369→355／未対応 27→41、binascii 反転の G7 群内訳）、バッチ40 F-02 ピンと Y4 F-02 ピン（Python 対応 4,943→4,929／未対応 5,976→5,990、binascii 反転分）、PRG-5 ピン（修正バッチ43→44、テスト自身の規約どおり）。

## 4. F-02 前後

統合ツリーからアプリ自身の方法（loadAdvanced→mergeCatalog→itemStatus）で独立再導出した。

| | 総数 | 対応 | 未対応 | 未検証 |
|---|---|---|---|---|
| バッチ43（統合前） | 30,169 | 11,913 | 18,027 | 229 |
| バッチ44（統合後） | **30,171** | **11,893** | **18,046** | **232** |
| 差分 | +2 | -20 | +19 | +3 |

差分は全て説明できる：総数 +2 は PY-REF の token 項目追加2件。対応 -20 は PY-REF の是正 -6 と (c)(i) binascii の反転 -14。未対応 +19 は PY-REF +5 と binascii 反転 +14。未検証 +3 は PY-REF の是正による。(c)(iii) の裁定は全件が既に未対応だった項目の実装側の是正であり、状態件数は動かしていない。種別別の内訳（統合後）：Python 11,119＝対応 4,929／未対応 5,990／未検証 200、R 7,622＝対応 604／未対応 7,018、C++ 4,948＝対応 1,231／未対応 3,717、C# 493＝対応 468／未対応 25、ImageJ 566＝対応 516／未対応 48／未検証 2、PowerShell 369＝対応 161／未対応 182／未検証 26、WDL 137＝対応 116／未対応 21、その他10種別はバッチ43のアンカーから不変。基礎リファレンスは 1,407件（対応 1,332／参照専用 75）で不変。

## 5. ゲート結果

- `npm test`（TZ=UTC）：**8,279件、pass 8,278、fail 0、skip 1**（skip は既知の RG-684：adv-b4-r-data2 の物理照合）。
- `npm test`（TZ=Asia/Tokyo）：**8,279件、pass 8,278、fail 0、skip 1**（同上）。
- native-audit：**all_passed: true**（356 checks、C# ネイティブ実行 59／59）。
- precache：全変更後に再生成し `--check` 合格。
- 新規回帰テスト：tests/muse-conv-r2-integration44.test.js（23件）。

## 6. 残余・未確認（隠さず列挙）

1. (b) の残余：他タブが base に無いテンプレートを選択した場合の巻き戻しは、防止ではなく conflictNotice の通知になる。
2. (c)(vi) の残余例クラスタ：gettext 5件、tomllib 5件、base64 2件、codecs.EncodedFile 1件、REPL 組み込み名 5件、WindowsError 1件（理由は (c)(vi) 参照）。
3. (e) の残余：Math.Max／Min／Sign の decimal 形の虚偽原因文言。
4. (f) の限界：R の整数風列名の表示順と位置参照（モデル限界として開示済み）。
5. (c)(i) の観察：binascii.b2a_hex が実物の受理する `sep` キーワードを拒む（従来からの軽微な厳しさ）。
6. (c)(iii) の境界：プレースホルダ族と名指し停止族の線引きは「具体値を返すか」と既存ピンの有無に基づく裁定であり、モジュール内の族の混在（例：logging は停止4＋維持1）はこの裁定の帰結として記録する。
7. レーンからの申し送りで本バッチ対象外のもの：RG-645 は確認不能として閉じた（SMALL）。X1（cmd %VAR%）、F13（git 履歴の書き換え）、F14（icon.svg と PNG の正本関係）は利用者判断事項であり触れていない。VBA-IJ の開示済み残余（VarType／TypeName で出所不明の数値が Double になる）は維持。拡張候補（accumulate の演算形、ranges fold の対応化9件、JS アクセサ記述子の理由精度、C# カルチャプロバイダのオーバーロード）は拡張判断として残す。
8. U-41（リポジトリ外の要件文書が全ビューを4つと列挙し、実態は5つ）はリポジトリ外の正本のため未修正で、次回改訂時の追加事項として台帳に記録した。
