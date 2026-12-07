# 拡張フェーズ2 ブロックX7 報告書（未対応の横断スイープ：C# 残置＋小種別）

- 作業ツリー：`~/workspace/programming-practice-audit/work/exp2-x7/`（正本 `repo-reffix/` HEAD ed2b80c のコピー。このツリー内でのみ作業し、共有ファイル・台帳・precache には触れていない）
- 検証方法：C# は `~/dotnet`（SDK 8.0.428）の実コンパイル・実走で全期待値を採取。JavaScript は実 Node で確認。PowerShell／AutoHotkey／cmd／UI.Vision／Power Automate Cloud（WDL）／Power Apps は実機がないため、公式一次資料と実エンジンの停止理由の照合による棚卸しであり、その旨を本報告書で開示する。
- 結果要約：C# の未対応 138 件のうち 57 件を実 .NET 照合の上で対応化（対応 355→412、未対応 138→81）。小種別（PowerShell／AHK／cmd／UI.Vision／WDL／Power Apps／JS）と C++ スマートポインタは、再棚卸しの結果いずれも反転 0 件が正しいと裁定し、理由を具体化して残置した。

## 1. F-02 件数（独立導出）

導出方法：データモジュールのみからカタログを再合成し status を数える独立スクリプト（アプリの合成パス不使用）で、開始時（土台 ed2b80c）と終了時（本ツリー）を実測した。

| 種別 | 開始時（対応／未対応／未検証） | 終了時（対応／未対応／未検証） | 変化 |
|---|---|---|---|
| csharp（総数493） | 355／138／0 | **412／81／0** | 対応 +57 |
| powershell（369） | 152／189／28 | 152／189／28 | なし（§4） |
| autohotkey（431） | 124／307／0 | 124／307／0 | なし（§4） |
| cmd（331） | 62／269／0 | 62／269／0 | なし（§4） |
| uivision（133） | 89／44／0 | 89／44／0 | なし（§4） |
| powerautomatecloud（137） | 116／21／0 | 116／21／0 | なし（§4） |
| powerapps（221） | 165／52／4 | 165／52／4 | なし（§4） |
| javascript（528） | 360／162／6 | 360／162／6 | なし（§4） |
| cpp（4,948） | 565／4,383／0 | 565／4,383／0 | なし（§5） |

高度カタログ（440件）単体のピンは `tests/adv-b5-catalog.test.js` を {supported: 302, unsupported: 138} → {supported: 359, unsupported: 81} へ更新した。

## 2. C# 対応化 57 件と根拠

起点は台帳 RG-689 の分類で最大だった「生成経路」（宣言・new が作れないため値を使えない）59 件のうち、値モデルを正直に実装できた 57 件。「代表項目のみ」の範囲キャップ（ユーザー決定）は拡大していない：解禁したのは文位置の宣言と new 式のみで、メソッド引数型・戻り値型・修飾名（System.Collections.Generic.List 等）は従来どおり名指し停止のままである。収束ラウンド1の C# 是正（CSN-1〜6）とは矛盾しない（同ラウンドの対象は TryParse・静的定数等で、本ブロックの生成経路と重ならない）。

### 2.1 生成経路の解禁（基盤）

- 対象5型（List／Dictionary／HashSet／Queue／Stack）＋StringBuilder の文位置宣言と new を受理。コレクション初期化子（要素列挙・Dictionary のペア形／添字形）も受理。入れ子ジェネリック（List<List<int>> 等）と複数宣言子、foreach のジェネリックな反復変数型（KeyValuePair<string, int> 等）もあわせて受理した。
- out 引数を持つ Try 系（TryGetValue／TryDequeue／TryPeek／TryPop）は、未割り当てのローカル変数を渡す正規の形が動くよう、委譲前の全引数読み取りから末尾の変数引数だけを除外した（int.TryParse の既存の扱いと同型）。
- Enumerable.Cast／OfType のため、メンバー直後の `<型引数>(` の形だけを傍受して型引数を保持する構文受理を追加（後ろに `(` が続かない `<` は比較として不干渉）。

### 2.2 StringBuilder（16件）

dotnet 実走で採取した規則をそのまま実装した。

- 容量：既定16、SB(5)→5、SB("abc")→16、SB(文字列, cap)→max(cap, 長さ)（例外なし）、負の容量は ArgumentOutOfRangeException。
- 成長：必要量 > Capacity のとき Capacity = max(2×Capacity, 必要量)。EnsureCapacity(n) はちょうど n にする（倍化しない）。Length 延長は '\0' 埋め＋同じ成長、Capacity の setter は Length 未満で ArgumentOutOfRangeException。
- Chars の範囲外は get が IndexOutOfRangeException、set が ArgumentOutOfRangeException（非対称を実走で確認し再現）。
- Equals は**内容のみ**を比較する（Capacity が異なっても内容が同じなら True）。カタログの旧 caution は Learn の記述に沿って「Capacity と MaxCapacity も比較」としていたが、実ランタイムと相違するため実測優先で caution を訂正した。
- AppendLine の改行はモデル内一貫性のため "\n"。AppendFormat は既存の string.Format 機構を再利用（整列・書式指定子も動作、不正インデックスは FormatException）。Insert(char, int) のオーバーロードは実在しない（CS1503 を実測）ため受理しない。

### 2.3 Dictionary（14件、Comparer を除く）

- 容量モデルは HashHelpers の素数表を実走で境界検証して実装：EnsureCapacity(10)→11、(100)→**107**（101 ではない）、ctor(10)→11、Add の成長は Count==容量で GetPrime(2×容量)（3→7→17→37→89 の遷移列を実測）、TrimExcess は GetPrime(Count) への縮小のみ。
- 列挙順はスロット再利用（LIFO）を再現：a,b,c 追加→b 削除→d 追加で列挙は **a,d,c**（実走どおり）。KeyValuePair の表示は "[a, 1]"。
- Keys／Values は読み取り時点の一覧を List として返す（実物はライブビュー。ビューを List 型変数へ代入する形は実 C# でもコンパイルエラーになるため実挙動と矛盾しない）。この差は caution に明記した。
- 例外：Add 重複→ArgumentException、null キー→ArgumentNullException、添字 get 欠落→KeyNotFoundException（いずれも実走どおり）。

### 2.4 Queue／Stack（各11件）

- 列挙・ToArray・CopyTo の順序は Queue が先頭→末尾、Stack が上→下。Stack のコレクション ctor は反復順に push（{7,8,9}→Pop=9）。Queue のラップアラウンド後も論理順を保持。
- 空の Dequeue／Pop／Peek は InvalidOperationException。Try 系は false＋out=既定値。Queue／Stack に添字アクセスした場合は「インデクサがありません」の CompileError で名指し停止する。

### 2.5 個別の5件

- HashSet.TryGetValue：格納値が out に出る。大文字小文字の異なる文字列は既定比較で不一致（実走どおり）。
- Array.Resize：負→ArgumentOutOfRangeException、null 配列からは新規作成（例外でない）、同サイズは同一参照のまま、サイズ変更時は新配列へコピーし増加分は要素型既定値。なお配列変数への通常代入は write() の cast が型「int[]」等で止まる**土台の既存制限**があるため、書き戻しは write() の cast 後段（変数・メモリ・参照の同期）と同じ格納を直接行った。
- Enumerable.Cast／OfType：変換ではなく型一致を要求する（object 列の Cast<long> は InvalidCastException、int[] の Cast<long> も要素型タグにより InvalidCastException——いずれも実走どおり）。OfType は一致要素のみ残す。null 要素の値型への Cast は NullReferenceException。評価はモデルの LINQ 既存流儀どおり即時（実物は遅延実行。この差は caution に明記）。要素型タグが判明しないボックス化数値（int/long の区別不可）は整数値を受理する緩さが残るため、報告書で開示する。
- List.AsReadOnly：ライブビュー（元リストへの Add が Count に反映）。添字 set・変更系呼び出しは NotSupportedException。モデルでは var で受け取れないため、戻り値をそのまま使う形（チェーン）で扱う旨を caution に明記した。

### 2.6 副次的な是正（カタログ caution）
- 既存対応項目（List 21件・HashSet 16件）の caution に残っていた「List の宣言・new は未対応で、ToList() で得た値に対してのみ使えます。」等の文は、生成経路の解禁により虚偽になったため全て除去した。
- Dictionary.Comparer の caution を「戻り値は比較子（IEqualityComparer）オブジェクトであり、値としてモデル化できないため未対応です。」へ具体化し、実行時の停止も名指し（未対応：Dictionary.Comparer…）に改善した。
- 反転した57件の example は全て型付き宣言形へ書き換え、57件全てがエンジンで実行できることを機械確認した。

### 2.7 実装に伴って是正した実質問題（2件）

- **Array.Resize の ref 検証**：修飾を取り除くモデルの変換のままでは、`ref` なし・`in` の呼び出しが黙って実行されてしまう（実 C# ではどちらも CS1620。dotnet 8.0.428 で実測）。int.TryParse の out 検証（R25-N26）と同型に、トークン段階で第1引数が `ref` で始まることを検証し、違反は CompileError（CS1620）で名指し停止するようにした。
- **生成6型への null 代入**：`List<int> xs = null;` 等が cast の数値前提で「数値型が一致しません」と止まっていた。6型は参照型であり null の初期化・代入は実 C# どおり受理し、その後のメンバーアクセスは NullReferenceException になるよう是正した。

### 2.8 既存テストの裁定更新（ピンの訂正）

本ブロックの対応化で前提が変わった既存ピンを、弱体化ではなく新裁定の固定として書き換えた（いずれも dotnet 実測が根拠）。

- `tests/adv-b5-csharp.test.js`「未対応：生成経路のない型・カルチャ」：StringBuilder／List の2行を未対応の固定から実行の固定へ変更（Random／DateTime／CultureInfo 等の残りは不変）。
- 同「修正2A ref 引数」：Array.Resize の ref 形は実行（長さ3・新要素0）を固定し、in 形は CS1620 の停止を固定するよう変更。
- `tests/muse-fix-batch12-cs.test.js`「RG-369 sibling」：List<int>／List<List<int>>／Dictionary<string, int> の null 初期化3件を名指し停止の固定から実行（== null が True）の固定へ変更。Func／Box／List の配列形／Span 等の名指し停止は不変。
- `tests/adv-b5-catalog.test.js`：高度カタログの分布ピンを {359, 81} へ更新（§1）。

## 3. C# 残置 81 件と理由の具体化

| 分類 | 件数 | 内訳と理由 |
|---|---|---|
| ラムダ／デリゲート必須 | 33 | Array 述語7（Exists／Find／FindAll／FindIndex／ForEach／ConvertAll／TrueForAll）、List 述語9（同系＋RemoveAll）、Enumerable 16（Where／Select／OrderBy 等）、HashSet.RemoveWhere 1。パーサがラムダを名指し停止する設計であり、本ブロックの範囲外。 |
| 実ホスト必須 | 11 | Console の色・カーソル・ウィンドウ・Beep 等。実コンソールがなければ観測できない。 |
| カルチャ・環境依存 | 15 | CultureInfo 13、DateTime.TryParse、Convert.ToDecimal。実行環境のカルチャで結果が変わり、決定的な値として提示できない。 |
| decimal 型不在 | 4 | Decimal.MaxValue／MinValue／Parse／TryParse。96ビットの decimal 型が値モデルに無い。 |
| 型オブジェクト／比較子依存 | 3 | Array.CreateInstance（System.Type が必要）、Convert.ChangeType（型オブジェクト依存）、Dictionary.Comparer（比較子オブジェクトは値としてモデル化できない）。 |
| 実行時値・非決定 | 9 | DateTime.Now／Today／UtcNow（実行時刻）、Random 6。Random はシード付きなら決定的だが、項目の主形は無シード（時刻依存）であり、主形でない形だけを開くのは項目の対応化として正直でないため開かない。 |
| 64ビット精度の壁 | 3 | DateTime.Ticks、TimeSpan.MaxValue／MinValue。§6 参照。 |
| ランダム化・参照同一性 | 3 | String.GetHashCode（プロセスごとにランダム化）、String.Intern／IsInterned（参照同一性とインターンプールは値モデルに無い）。 |

## 4. 小種別の再棚卸し（反転 0 件）

いずれも「決定的・値完結なものだけを開く」保守方針と一次資料・実エンジン照合の結果、残置が正しいと裁定した。PowerShell／AHK／cmd／UI.Vision／WDL／Power Apps は実機がないため、以下の判断は公式一次資料とカタログ caution・エンジン停止理由の照合に基づく（実走照合ではない）。

- **PowerShell（未対応189）**：大半はホスト／セッション／OS／プロセス／ファイルシステム／ネットワーク／セキュリティ文脈に依存するコマンドレットで、値完結でない。言語演算子12件は実エンジンで個別に確認したが、`&&`／`||`／`??=`／`?.`／`?[]`／`::`／リダイレクト等はいずれも理由付きで名指し停止しており（例：文レベルのパイプライン連結の実行基盤がモデルに無い）、言語コア基盤の欠如が理由のため個別には開けない。ConvertTo/From-CliXml は .NET 型適応とシリアル化形式全体に依存し、モデルの値集合では実物出力を一般に再現できない。未検証28件は X6 の領域のため触れていない。
- **JavaScript（未対応162）**：実 Node と実エンジンで確認。モデル境界として「関数値は存在しないためコールバック必須の呼び出しは名指し停止、非同期・GC・動的コード生成・Proxy も名指し停止」が B5 で明記されており、実エンジンでも `[1,2,3].map(x=>x*2)` はアロー関数自体が未対応構文として停止、`.entries()` は「反復子オブジェクトは値として表現できません」、Promise は非同期の理由で停止することを確認した。残りもプロトタイプオブジェクト参照、Atomics／SharedArrayBuffer（共有メモリ）、WeakRef／FinalizationRegistry（GC）、eval／Function（動的コード）等で、全て残置が正しい。未検証6件は X6 の領域。
- **AutoHotkey（307）／cmd（269）**：全件が実キーボード・マウス・画面・ウィンドウ・ファイルシステム・レジストリ・COM・実 OS 管理コマンドに依存するホスト必須系であり、値として完結しない。
- **UI.Vision（44）**：実ブラウザ・デスクトップ・OCR・画像認識に依存する。
- **Power Automate Cloud／WDL（21）**：フロー実行コンテキスト（トリガー・アクション出力・ループ状態）に依存する。caution は既に「ワークフローの実行時ランタイムに依存するため」と具体的である。
- **Power Apps（52）**：デバイス信号・AI サービス・UI 操作・データソース接続に依存する。Color 列挙の caution は「列挙オブジェクトを持たないため。色値そのものは ColorValue／RGBA で作れます」と既に具体的で、残置が正しい。

## 5. C++ スマートポインタ（53件相当）：残置の裁定

X3 の対象外裁定を追認し、**残置**とする。根拠：スマートポインタの canonical な観測可能振る舞い——スコープ終了時の自動破棄、コピー／スコープ終了に伴う use_count の遷移、所有者スコープ終了後の weak_ptr の expired——は RAII のライフタイム機構に依存するが、本エンジンはどの型にもスコープ終了時デストラクタを持たない。get／reset 後の状態表示だけを部分実装すると、教材の代表例（所有者がスコープを抜けた後の expired や use_count の減少）で誤答を返すため、名指し停止より悪い。値として観測できる範囲だけを切り出す実装は正直には成立しない。

## 6. TimeSpan.Parse 最大値境界の表示精度（443ティック）：現状維持

観測として登録されていた TimeSpan 最大値の端数（実値 …4775807 に対するモデルの表示差 443 ティック）は、モデルの TimeSpan 表現（ミリ秒倍精度）では保持できず、正直に解くには BigInt 化など advanced-engine 全体の値表現の変更が必要で、本ブロックの範囲を超える。値を捏造せず、TimeSpan.MaxValue／MinValue は名指し停止のまま**現状維持**とする（E4 の裁定と同じ）。

## 7. 土台の既存制限（本ブロック対象外・開示）

以下は土台 ed2b80c でも再現する既存制限であり、本ブロックの変更による回帰ではない。いずれも対照実測で確認した。

- 配列変数への再代入（`a = new int[3];` 等）は write() の cast で停止する。
- `object[]` の宣言は構文段階で停止する（このため Cast／OfType の例は List<object> 等の表現可能なソースで示した）。
- 暗黙型配列 `new[] { ... }` は引数位置を含め全体で未対応（明示型 `new int[] { ... }` は可）。
- `var` 宣言は全体で未対応（foreach の反復変数位置を除く）。

## 8. ゲート結果

TZ=Asia/Tokyo で実行した。

- 新規テスト `tests/adv-x7-csharp.test.js`：17件全合格。
- 影響する既存テスト：`tests/adv-b5-catalog.test.js`、`tests/adv-b5-csharp.test.js`、`tests/adv-e4-csharp.test.js`、`tests/conv-r1-csharp.test.js`、`tests/conv-r1-c-cpp.test.js`、`tests/muse-fix-batch11-cfamily.test.js`、`tests/muse-fix-batch12-cs.test.js` を個別実行し全合格。
- 全スイート（`node --test tests/*.test.js`、259ファイル）：**7,877件中 7,876 合格・失敗 0**（skip 1件は既存分）。途中経過で観測された失敗は全て裁定済み：(1) adv-b5-csharp の旧裁定ピン3件は §2.8 のとおり新裁定へ訂正（うち Resize の ref なし形は CS1620 の実質是正 §2.7 で再び停止するようになった）。(2) batch11 の RG-359／RG-360（foreach の要素変換・char スカラー停止）は、X7 の collItems ラッパーが型判定を遮っていたことが原因と特定し、ラッパーを透過するよう修正して解消した（回帰ではなく X7 側の欠陥として修正）。(3) batch12 の RG-369 sibling は §2.7 の null 是正＋§2.8 のピン訂正で解消。(4) 中間実行で conv-r1 系4ファイルに発生したモジュール読み込み失敗は、実行中に当該ファイルを編集中だったことによる競合であり、確定ツリーでの再実行では再現しない（土台対照ではなく実行条件の問題として切り分けた）。
- 検証の一次情報：C# の期待値は全て ~/dotnet（SDK 8.0.428）の実コンパイル・実走（容量・成長・例外の型と非対称性・列挙順・CS1620 を含む）。JavaScript の棚卸しは実 Node と実エンジンの停止理由で照合。PowerShell／AHK／cmd／UI.Vision／WDL／Power Apps は実機がないため公式一次資料ベースであり、実走照合ではない（§4 に明記）。
