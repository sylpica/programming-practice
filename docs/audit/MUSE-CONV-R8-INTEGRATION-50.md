# 統合報告書：修正バッチ50（MUSE-CONV-R8-INTEGRATION-50）

対象：収束判定ラウンド第7試行（土台 4f2e237＝修正バッチ49 への22レーン全面監査）の統合
統合日：2026-11-22（JST）
結論：第7試行は19/22レーンで新規の実質欠陥が見つかったため、**収束とは判定しない**。本バッチで全レーンの是正と統合裁定を統合した。次は本ビルドを対象に第8試行を行う。

## 1. 統合の構成

- コミット済み20レーンを cherry-pick：DOCS 07a2116 → XPLAT fc49194 → BROWSER 838f3a5（報告書のみ）→ SMALL-REST e94256a → XDATA c80efd4 → XPATH b8e56fd → JS ce2c73d → SMALL-PS ce18c32 → XFUNC-FX 8e0bc8c → XFUNC-CFN 459c69b → CFAM-CC 594ddfc → CFAM-CS 1ed0e8f → R 48fd515 → PYREF-A 70979d0 → PYREF-B 84184d1 → CATALOG e0609dc → XPARSE 77822dc → PYENGINE 7682054 → IJ 670db6e → VBA cf7290f。
- 未コミット2レーンをツリーから取り込み：XSEM（js/core/script.js と js/types/powerapps/index.js の差分を3方向適用＋テスト＋報告書）→ b588e1b、STORAGE（js/app.js、index.html、tests/conv-r8-storage.test.js、docs/audit/CONV-R8-STORAGE.md）→ d1b5dfb。STORAGE 取込の後に precache を再生成した。
- 統合裁定の編集（カレンダー kwargs 家族、email 表面、reference-r2.json 同期、R repeat の式位置、XPARSE 観察の是正、記録是正、台帳 RG-804〜RG-826、PROGRESS／DEVELOPMENT のバッチ50節、統合回帰テスト、旧ピンの証拠つき訂正）は統合コミットにまとめた。

## 2. 競合の調停

競合・重なりは5箇所（4ファイル）で、全て両レーンの意図を照合して調停し、関係レーンの回帰テストの合同実行で検証した。

1. **js/core/script.js の CFAM-CS 競合（atom リスト）**：CFAM-CS 報告書 §1 R8-9 の指定どおりの最終形にした（字句ゲートの許可リスト＝c／cpp／csharp、atom 前置リストは c／cpp が sizeof＋~、csharp が ~ のみ）。
2. **単項 ~ の字句ゲートの二重挿入（統合側で発見）**：CFAM-CC と CFAM-CS が別々の位置に ~ のゲートを挿入しており、テキストマージで両方が残った。後段に残った CC のみのゲート（許可リストに csharp を含まない）が C# の ~ を壊すため、重複側を除去し、結合済みのゲート（c／cpp／csharp）を `if (!m)` の直後に保持した。正規表現側の変更（~ をトークンクラスへ追加）は両レーンで同一だった。
3. **js/core/c-family.js の競合2箇所**：typeOf の単項規則は、CFAM-CC の !managed 昇格 if（完結した文）の後に CFAM-CS の managed char if と managed ~ if を並べ、共有の return へ接続した。~ の評価は、CFAM-CC の !managed ブロックに閉じ括弧を補ってから CFAM-CS の managed ブロックを並べ、共有の閉じ括弧で閉じた。合同検証：conv-r8-cfam-cc（6）＋conv-r8-cfam-cs（12）＋conv-r8-js（28）＋conv-r8-xpath（19）＋conv-r8-xsem（16）＋muse-fix-batch2-cfamily＋muse-fix-batch13-cfamily＝134件全合格。両ファイルの ESM パースも確認した。
4. **js/types/r/index.js の競合1箇所**：XPATH の derivedUnknown 行を保持し（土台の unknown(...) 行を置換）、その後ろに R のリスト入力ブロック（sum／mean／median／sd のリスト規則と mean data.frame の NA 警告）を置く併合とした。R のブロックは「sum かつ一部が未確定」の場合にだけ実行されない経路にあるため、derivedUnknown の経路と干渉しない。合同検証：conv-r8-r＋conv-r6-rjs＋conv-r7-rjs＋conv-r6-xsem＋muse-fix-r＋conv-r8-xpath＝153件全合格。
5. **js/types/python/engine.js の競合1箇所**：唯一の差異は PYENGINE が追加した3行の注記（XPARSE の R8-8 と同一文面の移植である旨）で、コード自体は両レーンで同一文面だった。注記を保持して調停した（二重適用なし）。合同検証：conv-r8-xparse（14）＋conv-r8-pyengine（9）で fail 0。

## 3. 統合裁定

### 3.1 DOCS の記録是正2件（実施済み）

- 台帳バッチ49節の導入文の「11レーン」を、一次記録（統合報告書49）の「12レーン」へ是正した。
- 同じく台帳序文と DEVELOPMENT バッチ49節の「競合は1ファイルのみ」を、一次記録の「競合は2件（js/core/script.js の R-JS×SMALL 3方向マージと、js/types/python/impl-advanced-vfs.js の peek 是正の重なり）」へ是正した。
- DOCS の指摘範囲を超えるが、PROGRESS のバッチ49 bullet にも同じ「1ファイルのみ」の文言があったため、同是正をそちらにも適用した（統合側の判断としてここに記録する）。いずれも是正注記つき。
- RG-780／RG-797 内の「（第11レーン）」はレーンの統合順序の序数であり、欠陥レーン数ではないため変更していない。

### 3.2 E8 ピン 44,055（確認済み）

XFUNC-CFN の一次情報証拠（仕様 JSON の md5 と件数の再導出）どおり、テストは 44,055 を主張しており、44,057 への追随自体が誤りだったことをテスト内の証拠コメントが記録している。最終ゲートで当該テストの合格を確認した。

### 3.3 XDATA 申し送り3件

**(a) reference-r2.json の4行同期（実施済み）**：ファイル形式（json.dumps の indent=1 相当）と行ハッシュ（fields をキーソートした JSON の sha256）を再現して照合した。python:str.lower、cloudformation:str.lower、autohotkey:Length、csharp:ulong の4行は caution のみの差分で、sha256 を再計算して同期した。**追加の発見**：XFUNC-FX が文面を同期した powerapps:Value 行の sha256 が旧文面のまま陳腐化していたため、全行の再計算で発見し、再計算して是正した。同期後は全1,327行で不一致0（round3／conv-r7-pyref／batch10-records の同期テストで確認）。

**(b) prweek の対是正（実施済み。申し送りの主張は一部誤り）**：申し送りの主張はそのままでは再現しなかった。実 CPython 3.12.3 の inspect.signature の実測では、prweek の署名は (theweek, width) で **width は必須**であり、申し送りの「実機の署名は width=0」は prmonth（w=0）との混同だった。位置引数の形（例題の形）は従来から実物どおり動作していた（出力 " 1 2 3 4" が実物と一致）。申し送りが引用したエラーは、**キーワード形** `prweek(wk, width=2)` で再現した。真の欠陥は、calendar のメソッド群で (ctx, self, args) と宣言された実装がキーワード引数を黙って落としており、`width=` 等の9形態が虚偽の TypeError で停止していたこと（実物では全て動作する）と、prweek の caution の虚偽文面である。impl-advanced-calendar.js に kwArg／kwInt を導入して Calendar／TextCalendar／HTMLCalendar の全メソッドへ適用し、実測した9形態の出力が実 CPython 3.12.3 と全件一致することを確認した。caution は prmonth の是正形へ揃え、XDATA の引き継ぎ pin を更新し、キーワード形の回帰テストを追加した。width を省略した形は、実物の必須引数の欠落に対応する TypeError 停止のまま保持した（モジュールの intArg 規約と一貫する正直な停止であり、欠陥ではないと裁定）。

**(c) email.message_from_bytes（裁定・実施済み）**：実測では、カタログに未対応で存在する3名（message_from_bytes／message_from_binary_file／message_from_file）が email モジュールの import 表面に露出しておらず、虚偽原因の ImportError（「email にその名前はありません」）になっていた。実 CPython には存在する名前であり、アプリ自身のカタログにも未対応項目として存在する。他モジュールと同じく unsupportedFn で登録し、各項目の caution と同一の理由で名前を名指す未対応停止へ統一した（import は成功し、呼び出しが名前指し停止になる）。

### 3.4 R の repeat の式位置（是正済み）

R レーンが未修正と明記した欠陥（`print(repeat {...})` が構文エラー。カタログ項目 repeat の使用例自体がこの形）を、統合側で是正した。共有パーサ（script.js）に R 限定の式化を実装した：式パーサで repeat／while／for に出会ったら文パーサへ巻き戻して文と同じノードを作り（loopexpr）、評価は文実行系へ委譲して、終了状態がちょうど1つに定まる場合だけその状態を取り込んで値 NULL を返す。本体の中で条件が未確定に分かれる場合は式の値として扱えないため、対象を名指して停止する。本体のエラーは、内側の実行が付けた注記を取り除いてから投げ直し、外側の文のエラーとして一度だけ記録させる。実 R 4.3.3 との差分バッテリー（print(repeat)、代入右辺の repeat／while／for、next、本体のエラー伝播（余分な NULL 出力なし）、c(repeat {break}, 1)）で全件一致した。残存境界：式位置の繰り返しの本体内で return した場合、その効果は外側の文の完了後に効く（戻り値自体は正しい。拘束は当該文の代入が最終状態に残る点のみ）。回帰は tests/muse-conv-r8-integration-50.test.js に固定した。

### 3.5 XPARSE 観察 O-R8-1〜O-R8-4（全件裁定）

- **O-R8-1（C# の using 指令の無言受理2件）→ 是正済み**。根因は c-family.js の transformSource の行変換で、`\w` が数字を含むため `using 123;`（実 C# では CS1001）が消え、位置を問わないためクラス宣言の後ろの using（実 C# では CS1529）も消えていた。C# 専用の規則へ改めた：名前が識別子で始まる using 行だけを、内容のある行が現れる前（ファイル先頭）でのみ取り除き、規則に合わない using 行は残してパーサ側の「using 文」の名前指し停止へ委ねる（C／C++ の行変換は従来どおり）。是正後は `using 123;` とクラス後の using が名前指し停止になり、先頭の正当な using は従来どおり動作する。安全性の確認：C# のテンプレート・例題の生コードに using 行は存在せず（ラッパが付ける "using System;" は包んだソースの1行目で、先頭規則の範囲内）、alias 形の取り除き挙動は従来どおり。
- **O-R8-2（JS の未定義ラベルへの break の無言実行）→ 是正済み**。正しい JS ハーネス（getDefinition('javascript')＋高度カタログ）で再現を確認した：実 Node では未定義ラベルはデッドコードでも parse 時の SyntaxError であり、本アプリではラベル自体が名前指し停止のため、定義済みラベルへの break も存在し得ない。script.js の break／continue 分岐で、同じ行に識別子が続く形を「ラベル付き break（nosuch）」として名前指し停止にした。行をまたぐ場合は通常の break＋独立した文として実 JS と同じ扱い（ASI）。通常の break は不変。
- **O-R8-3（R の `_x <- 1`）→ 解決済みを確認して閉じた**。R レーン自身の字句是正（RG-818 の項目15）で既に解決済みであり、統合側でも受理されないことを確認した。実 R 4.3.3 でもパースエラー（"unexpected symbol"、終了コード1）であることを実測した。XPARSE の候補は並行作業で R レーンの是正を見ずに書かれたものだった。
- **O-R8-4（C のラベル文の停止文言）→ 是正済み**。C ファミリは独自のパーサを持ち（c-family.js）、ラベルは「; が必要です」という真因を指さない文言で停止していた。文頭チェック（using／lock の名前指し停止の隣）にラベルの名前指しを追加し、「ラベル（top:）」の名前指し停止へ改めた。文頭の `id:` は C／C++／C# のいずれでもラベル以外に解釈できない（三項演算子は ? が先行し、C# にアクセス修飾子のセクションはなく、C++ のクラスは丸ごと未対応のままクラス文言で停止することを確認した）。

### 3.6 台帳への登録（RG-804〜RG-826）

第7試行の全レーン結果をレーン単位で登録した（RG-804〜RG-825。件数は各レーン報告書の数え方に拠る）。統合群 RG-826 には、統合裁定の実施内容に加えて、次を残件・観察として登録した。

- VBA の D-R8-1 の Date 形状：誤値 False からエラー13停止へ改善したが、MS-VBAL の仕様値 True とはなお乖離する（残件）。Variant 保持 Currency のオーバーフローはモデル境界の帰結として併記。
- PYREF-B の観察6件：AST ノードインスタンスの汎用属性フォールバック、optparse／argparse の動的属性登録が実行を跨いで残る（C-14）、functools.CacheInfo の `_fields` 欠落（逆方向）、TypeVarTuple の分散項目の caution 開示不足、codecs ストリーム家族の未検証モデル、pbkdf2_hmac の例外粒度。PYREF-B が未実施と明記した C-13（メタモルフィック）は本バッチでは再割当せず、未実施のまま記録した。
- XFUNC-CFN の残件：DeviceFarm の未検証項目6件、レジストリのみに存在する Tag 2件（AWS 側の不整合）、Tag 照合の標準化の申し送り。登録のみで捏造はしていない。
- SMALL-PS の観察申し送り：未対応・未検証パラメータ表の宣言側に限られる捏造候補68件（挙動への影響なし、リファレンス文面への漏れなし）、スイッチ表の誤分類2件、-ErrorAction の粒度、ConvertFrom-Json の日付モデル、try の汎用文言、ヒア文字列の未対応、文の値の代入の停止。
- XDATA の観察2件（reprlib.Repr の属性代入、types.SimpleNamespace の追加属性の状態表示）はいずれも RG-799 の O-B 家族の表面。
- JS／SMALL-REST／STORAGE／XFUNC-FX／PYENGINE の観察・境界（RG-826 (10) に集約）。

### 3.7 記録訂正（BROWSER）

**訂正**：第6試行の BROWSER 報告書にあった「314件のテンプレート走査完了」は誤りだった。実際に走査されていたのは278件（基礎112＋高度166）である。第7試行で、高度テンプレートの真の総数が202件（基礎112＋高度の追加90）であることが判明し、不足分52件を含む真の314件の全件走査が完了した（runOk 52/52 を含む）。あわせて第7試行で、モード不変性のバイト一致の再実行が完走し、9/9 ペアで sameResults: true（両モードとも初回成功）となり、第5試行の「不変」の決着が再確認され、第6試行の留保は解消した。

### 3.8 C-11 オラクルの訂正（今後の前提）

CATALOG の測定で、存在オラクル自体に欠陥があったことが判明した：従来のオラクルは「属性値が None」を「不在」とみなしていた。哨兵方式のオラクルが正であり、今後の C-11 照合は哨兵方式で行う。基準値は res_notreal 19件（全て裁定済み家族で、前提を再検証済み）、res_real は ast 是正後の1,442件。新規の存在捏造は0件。

### 3.9 統合の途中で見つけた旧ピンの誤り

SMALL-REST の AHK 二項 % の是正と同根の誤ピンが旧テストに残っていた：muse-fix-batch7-script の R28-N1 の継続行ケース（`x := 7` の次の行に `% 3`）が、AHK に二項 % がある前提で剰余の計算を期待していた。公式演算子表の証拠コメントつきで、当該ケースを名前指し停止の期待へ訂正した（弱体化ではない。是正の到達状態は SMALL-REST の一次情報裁定どおり）。

## 4. F-02 再実測（統合後の最終形で実測）

正規の方法（全定義＋高度専用定義について loadAdvanced＋mergeCatalog し、countByStatus で集計）で実測した。

- 合成リファレンス総数：**30,177件**（対応 **11,878**／未対応 **18,067**／未検証 **232**、merge problems 0）。
- バッチ49からの差分は ±0 で、本バッチの是正が全て既存項目の挙動・文面だったことと一致する。
- 種類別の錨は全て一致した：Python 11,125＝4,914／6,011／200、ImageJ 566＝516／48／2、R 7,622＝604／7,018／0、C++ 4,948＝1,231／3,717、C# 493＝468／25、C 638＝487／151、CloudFormation 2,024、Power Fx 221、WDL 137、擬似言語 57＝57／0／0。

## 5. ゲート（最終形で実施）

- フルスイート（`npm test`）：UTC／JST の両TZとも **9,325件／pass 9,324／fail 0／skip 1**。
- native-audit（`python3 tests/native-audit.py`、dotnet を PATH に入れ stdin を閉じて実行）：**all_passed: true**（356検査、C# のネイティブ実行 59/59、Python 217）。
- precache：再生成し、`node scripts/precache.mjs --check` に合格した。

統合途中の実行では、記録が未更新だったための記録テスト（REG-H／DEV-H1／DEV-H2／PRG-5）と §3.9 の旧ピンが失敗として現れたが、いずれも記録・ピンの是正で解消し、最終形では両TZとも fail 0 である。パス上限・時間系の失敗は本バッチでは発生しなかった。

## 6. blob 完全性

取り込んだ全20レーンのコミットツリーと統合後の HEAD について、0バイト blob のパス集合を土台 4f2e237 と比較した。土台の0バイト blob は12件で、いずれも旧ラウンドの空エラーログファイル（docs/audit/lane-a8-conv*-work/ 配下）である。全レーンと HEAD の集合はこれと**完全一致**し、新規の0バイト混入は0件だった。未コミット取込2レーン（XSEM／STORAGE）のファイルも完全な形で取り込んだ。

## 7. 台帳累計

- 本バッチの増分：192件（レーン群180件＋統合群12件）。
- 累計：元項目 **28,724件**、統合 **826グループ**（RG-01〜RG-826）。第7試行の登録範囲は RG-804〜RG-826。
- 累計の数え方は宣言ベースを継続する（RG-787 に記録した基礎区間の ±1 の未解決はそのまま）。

## 8. 未解決で残した事項

- 収束は未宣言（第7試行で新規の実質欠陥があったため）。次は本ビルドを対象に第8試行を行う。
- RG-826 に登録した残件・観察（§3.6）：VBA の Date 形状、PYREF-B の観察6件と C-13 の未実施、XFUNC-CFN の残件3件、SMALL-PS の観察申し送り、XDATA の O-B 家族2件、JS／SMALL-REST／STORAGE／XFUNC-FX／PYENGINE の観察・境界、R repeat の式位置の return 境界。
- XSEM レーンが両TZのフルスイート確認を統合ゲートへ委ねた件は、本報告書 §5 のゲートで解消した。
- WDL の評価厳密さ（and／or／if の短絡・遅延評価）は一次情報がなく未確認のまま（第5〜第7試行を通じて保持）。
