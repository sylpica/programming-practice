# 拡張統合バッチ12 統合報告（MUSE-EXP-INTEGRATION-12）

- 実施日： 2026-11-19（JST）
- 土台： 修正バッチ33 統合ツリー（39eb30c、台帳 RG-696 まで）
- 対象： 拡張フェーズ第11ブロック E7（C++ 高度差分の未対応の対応化）の成果コミット 1031b4f（ブロック側コピー `work/exp-e7-cpp/`、土台 df9ca59 の直接の子）を正本ツリーへ統合する。E7 の報告書は `docs/audit/EXP-E7-CPP.md`（反転計画の証跡 `docs/audit/EXP-E7-flip-plan.json`）。
- 結論： cherry-pick はコンフリクトなく完了し（正本側の取り込みコミット 52f57bb、14ファイル。対象オブジェクトが正本側に無かったため E7 作業ツリーから fetch（detached HEAD のため `HEAD` 指定）して取り込んだ。E7 の土台 df9ca59 と正本 39eb30c は E8・E9・E10・E11 の4統合分ずれているが、E7 の変更は C++ 種別データ（reference-advanced-part1..8）、共用コード（js/core/c-family.js）、E7 ブロックテストと既存テスト2ファイルの前提修正、E7 報告書・反転計画ファイルに閉じており、E8（CloudFormation）・E9（R）・E10（Python）・E11（基礎エンジン／VBA／ImageJ）の変更範囲と重ならない）、台帳へ RG-697（2,510件）を新設した。アサーションの削除・弱体化は行っていない（E7 側の前提修正は §2 のとおり統合側で diff を照合し、正当な追随と裁定した）。なお本統合は、前任の統合担当が cherry-pick と precache 再生成まで終えたところで報告なく終了したため、記録作業と最終ゲートを後任が引き継いで完了させたものである（引き継ぎ時点でワーキングツリーの変更は precache.js の再生成差分のみであり、台帳・PROGRESS・DEVELOPMENT・本報告書は未着手だったことを確認した）。
- 台帳： RG-697 を新設。本バッチ後の累計は 17,409 件／697 グループ（RG-01〜RG-697）。
- 番号付け： E7 報告書の申し送りは台帳登録を「RG-693／修正バッチ30」としているが、その番号は E8 統合で使用済みのため、本統合では RG-697／修正バッチ34 として登録した（E7 報告書側の番号は履歴として変更しない）。

## 1. 変更ファイル

E7 取り込み分（cherry-pick、14ファイル）：

| ファイル | 変更 |
|---|---|
| docs/audit/EXP-E7-CPP.md | E7 報告書（新規） |
| docs/audit/EXP-E7-flip-plan.json | 反転計画の証跡（新規） |
| js/core/c-family.js | cppScalarCall へ特殊関数群（25種＋変種＋expm1／log1p／fma／lerp）を追加、std::format の整形、ストリームマニピュレータの書式状態、std::ranges・走査の実装 |
| js/types/cpp/reference-advanced-part1.js〜part8.js | 対応化244件のステータス反転と caution の実態化、残置2,259件の理由具体化 |
| tests/adv-e7-cpp.test.js | 新規ブロックテスト（11件、データ駆動） |
| tests/muse-lane-a8-regressions.test.js／tests/muse-advanced-cpp-scalar.test.js | 既存テストの前提修正2ファイル（§2 で照合済み） |

統合側の追加変更：

| ファイル | 変更 |
|---|---|
| docs/audit/muse/consolidated-residual-register.md | RG-697 を新設し累計を 17,409件／697グループへ更新 |
| PROGRESS.md | 「現在の状態（修正バッチ34 時点）」bullet を追加し、最終更新ヘッダを「修正バッチ34までを反映」へ更新 |
| docs/DEVELOPMENT.md | 冒頭の適用済み RG 範囲を RG-697 へ更新し、修正バッチ34の段落を追加 |
| precache.js | `node scripts/precache.mjs` で再生成し `--check` 合格を確認（前任が再生成済みだったものを統合側で検証） |
| docs/audit/MUSE-EXP-INTEGRATION-12.md | 本報告書（新規） |

## 2. 統合内容（E7 の処置）

対象は C++ 高度差分 4,915件（対応 288／未対応 4,627／未検証 0、スコープ上限 U-48 は不変）である。母数はアプリ自身の合成経路で実測され（起点 df9ca59 時点）、対象 4,627件の caution 文言による再分類（値モデル未実装（一律文言）2,036／コンパイル時評価 831／型・概念 604／環境依存 544／ranges 汎用文言 約200／書式エンジンなし（一律文言）155／ポインタ・実メモリ 153／特殊関数 75／契約 1）に基づき、特殊関数→書式→ranges の実施可能部分→その他の優先順位で対応化した。

- **対応化244件**：特殊関数 75（cppreference の数学特殊関数25種を js/core/c-family.js の cppScalarCall に実装。Γ関数は Lanczos 近似＋反射公式、ベッセル関数は級数展開と Hankel 型漸近展開の併用、楕円積分は Carlson の対称積分、ζ関数は Euler–Maclaurin 展開＋関数等式、fma は BigInt による厳密演算（単一丸め）、lerp は cppreference の possible implementation の分岐を再現）／cmath の f・l 変種 100（f 変種は引数・結果を float 精度に丸め、l 変種は double 精度で計算し、その旨を各項目の caution に明記。l 変種の example は long double 宣言がエンジンの既存制限で停止するため double 宣言に書き換えた）／cmath 新規 4（expm1／log1p／fma／lerp）／整数ユーティリティ 3（gcd／lcm は BigInt の Euclid 法、結果が安全整数を超える場合は名指しで停止。midpoint は libstdc++ の実装を再現）／cmp_* 6（符号付き／符号なしの数学的比較。浮動小数点型の引数は停止）／std::format・formatted_size 2（書式文字列の解釈、位置引数・自動番号付けの混在検出、fill/align/sign/#/0/width（ネスト置換フィールド含む）/precision/type の整形。型消去 API は未対応のまま理由を具体化）／ストリームマニピュレータ 30（引数なし25＋引数付き5。ストリームごとに書式状態を保持し << の出力整形に反映。幅は1回限り消費、internal は符号・接頭辞の後ろに充填）／std::ranges 21（sort／stable_sort／reverse／fill／find／adjacent_find／find_first_of／count／equal／is_permutation／min_element／max_element／min／max／is_sorted／binary_search／lower_bound／upper_bound／replace／nth_element／partial_sort。比較関数・射影を指定する形式は名指しで停止）／走査 2（exclusive_scan／inclusive_scan。二項演算指定形は停止）／std::ends 1。
- **残置4,383件の理由具体化**：一律文言だった 2,259件の理由を具体化し、残置の最終分類は クラス値モデル未実装（クラス名を明記）1,396／コンパイル時評価 831／型・概念 604／環境依存ほか 592／その他（個別文言：ヘッダ単位の基盤未実装、書式系・ranges の個別理由、ポインタ・実メモリ、complex 値モデル、リテラル演算子等）960 となった。汎用の「値モデル未実装」「書式エンジンなし」「レンジ未対応」文言は残存ゼロを実測確認した。std::complex は型宣言自体がエンジンの既存制限で停止するため関連項目は全て未対応（理由を統一）、ポインタ出力引数を取る frexp／modf／remquo 系（各 f/l 変種含む9件）は未対応のまま理由を具体化した。
- **照合の実施と結果**：判定は実 g++ 13.3.0（-std=c++20 -O0）との機械比較である。特殊関数は 25種＋変種＋境界ケースの 1,330ケースを一括実行しアプリの表示（%g 6桁）と機械比較、std::format は書式指定の網羅グリッド＋エラーケースの 381ケース、ストリームマニピュレータは状態の持続を含む 27ケース、std::ranges は 25ケース（走査は個別確認）を実行し機械比較した。対応化244件は全 example をエンジンで実走し（ブロックテスト tests/adv-e7-cpp.test.js にデータ駆動で組み込み）、caution／example／status の整合を反転計画ファイルとの突合で全件検証し、誤対応化ゼロを確認した。実測で確定した libstdc++ の仕様（std::assoc_legendre は Condon–Shortley 位相を含まないが std::sph_legendre は含む、std::ellint_3／comp_ellint_3 は分母が (1 − ν·sin²θ) の約束、comp_ellint_1(±1) は NaN、std::format の既定浮動小数点表記は to_chars の最短表現規則で候補同士で短い方を選び同点では fixed を優先、{:=8} と型 'n' は format_error、{:.0f} は半偶数丸め、{:c} の範囲は −128〜127、符号指定は全ての整数基数に適用、hexfloat では精度が無視される等）を実装に反映した。find_last／contains／starts_with は g++ 13.3 の libstdc++ に存在しないため照合不能で除外し、minmax／minmax_element は構造体返しのため値モデル外として除外した。std::print 系は g++ 13.3 に <print> 自体が存在せず照合不能のため未対応（理由具体化）。
- **不一致54件の裁定**：特殊関数照合 1,330ケースの不一致54件は全件が裁定済みカテゴリであり、真の数値誤りはゼロである。(1) beta の符号（3件）：libstdc++ の beta は符号を返さない（beta(−0.5, 1.5) = +π）。アプリは標準の定義どおり符号付き（−π）を維持し項目 caution に明記した。(2) laguerre／assoc_laguerre の x<0（20件）：libstdc++ は std::domain_error を投げるが、アプリは cppreference の定義（多項式）どおりの値を返し caution に明記した。(3) ellint_3 の主値領域（15件＋comp_ellint_3 の ν>1 で6件）：特異点が積分区間に含まれる場合は libstdc++ も domain_error を投げるため、アプリも名指しで停止し挙動分類は一致する。(4) NaN の符号表示（"-nan"）・±0 の表示・丸め境界1件：いずれも既存の表示整形（cppGText）の特性で数値そのものは一致する。format 照合 381ケースは実質不一致ゼロ（1件は {:c} の非 ASCII バイトをテキスト読みした際のエンコーディング由来の見かけの差で、バイト値 214 は一致）。マニピュレータ 27ケース・ranges 25ケースは不一致ゼロ。
- **精度開示**：cyl_bessel_j/y の転回点付近（ν≈x で大きい場合）と cyl_bessel_k の非整数・中規模 x では、漸近・級数の経路により表示の末尾桁が実機と異なる場合が稀にある（E3 の cmath と同種の精度開示。各項目の caution に明記）。NaN の符号表示と ±0 の表示は既存の表示整形の特性（数値は一致）。マニピュレータと同名の変数を宣言したプログラムでは std:: 形式のマニピュレータが使えない（変換層が std:: を取り除くため判別できない。制限として caution に明記）。setiosflags／resetiosflags は数値マスク形式のみ対応し、項目側の例が std::ios_base:: 連鎖形を使うため項目自体は未対応のまま（理由具体化）。<cstdio> の fprintf／sprintf／snprintf は本ブロックでは実装しなかった（printf は従来どおり対応。理由は項目側で具体化済み）。
- **既存テストの前提修正の照合**：E7 側の前提修正（報告書 §5 は「3ファイル」とするが、実コミットの内訳は既存テスト2ファイルの修正＋新規ブロックテスト1ファイルである）を統合側で diff 照合した。(1) tests/muse-lane-a8-regressions.test.js：std::ranges::sort の名指し停止ピンを正の検証（{3,1,2} → "123"）へ置換（他の連鎖停止 views::iota／execution::par／filesystem::path は従来どおり停止）、C++ 合成件数の固定を実測（対応 565／未対応 4,383、総数 4,948 は不変）へ更新、l 変種の example ピン3件（std::acosl／asinl／atanhl）を対応化に伴う double 宣言形へ置換。(2) tests/muse-advanced-cpp-scalar.test.js：B8 の honest-stops が固定していた std::erf(1.0) の停止ピンを削除し、正の確認（erf(1.0) → "0.842701"）を追加。(3) tests/adv-e7-cpp.test.js は新規ブロックテスト（11件）。いずれも E7 で挙動が意図的に変わった固定の実測への是正（batch 21／E4／E6 の先例と同種）であり、停止ピンを正の検証へ置き換えたもので、アサーションの削除・弱体化は無いと裁定した。
- **共用コードの影響確認**：E7 は js/core/c-family.js（cppScalarCall への特殊関数群の追加等）と変換層に触れているため、C／C#／JS を含む全スイートの通過をもって既存挙動への影響が無いことを確認した（§4 参照）。簡易モードの挙動は変更していない（モードは参照カバレッジ側のみに効く既存設計どおり）。

## 3. F-02 合成突合せ

アプリ自身の合成経路（`js/types/registry.js` の全17種別定義へ `loadAdvanced` → `mergeCatalog` → `countByStatus` を適用）で統合ツリーを実測した。

- 合成リファレンス総数： **25,266件**（バッチ33時点から不変。新規項目の追加は無くステータスの反転と文言の具体化のみ）。内訳は対応 10,626（+244）／未対応 13,337（−244）／未検証 1,303（不変）で、いずれも想定値と一致する。
- C++（全体 4,948件）：対応 565／未対応 4,383／未検証 0。高度差分（4,915件）は対応 532／未対応 4,383 で、E7 報告書の合成値と一致する。
- 合成 problems は全種別で0、failed のある種別は無し（異常0）。

## 4. ゲート

記録編集（台帳・PROGRESS・DEVELOPMENT・precache）の完了後に実施した。

- `npm test`（CI と同一コマンド）：総数 **7,749件**（修正バッチ33の 7,738件＋E7 由来の新規11件（tests/adv-e7-cpp.test.js）と一致）。結果は TZ=UTC **pass 7,748・fail 0・skip 1**、TZ=Asia/Tokyo **pass 7,748・fail 0・skip 1** で、両環境ともフレークなしの全通過であった。スキップ1件は修正バッチ21で明示された adv-b4-r-data2 の物理照合スキップであり、E7・本統合とは無関係である。
- native-audit： **all_passed**（356 checks、C# ネイティブ実行 59/59・スキップ0。dotnet（`~/dotnet`、8.0.428）を PATH に通した完全形で、stdin を閉じて実行）。
- precache：統合ツリーで再生成し `--check` 合格（E7 は新規 js ファイルを追加していないためファイル集合は不変で、再生成差分は内容変更に伴うハッシュ等の追随のみ）。
- ブロック側ゲートの経緯（台帳 RG-697 にも記録）：ブロック側の自ツリー全スイートは UTC／JST 両環境とも 7,703件中 pass 7,702／fail 0／skip 1 であった。初回 UTC 実行では5件失敗し、うち4件は E7 で前提が変わった既存の固定テスト（上記の前提修正で同定・是正済み）、残り1件は是正後の全スイート再実行（UTC・JST）で再現せず、本 VM の負荷下フレークとしてブロック側で裁定した（統合ツリーの最終ゲートでは両環境とも再現しなかった）。

## 5. 残存事項

- 未対応4,383件の理由分類は RG-697 と E7 報告書 §2・§4 のとおり（クラス値モデル未実装 1,396／コンパイル時評価 831／型・概念 604／環境依存ほか 592／その他個別文言 960）。収束判定は拡張完了後の統合ビルドで行う（本統合自体は収束判定ではない）。
- 既知の制限（項目 caution に開示済み）：Bessel 転回点付近等の末尾桁差の可能性、マニピュレータ同名変数の制限、<cstdio> の fprintf／sprintf／snprintf は未実装（printf は従来どおり対応）。
- 実ブラウザ確認は収束フェーズ送り。
