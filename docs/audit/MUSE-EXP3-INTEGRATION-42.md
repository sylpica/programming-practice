# 統合報告書：修正バッチ42（MUSE-EXP3-INTEGRATION-42）

日時：2026-11-21 JST。担当：統合担当（Muse）。対象：拡張フェーズ3の残り3ブロック（Y3＝C++ 残部／Y3B＝C++ 述語形アルゴリズム／Y2＝C# 残部）の正本ツリー（repo-reffix、branch batch17-integration、統合前 HEAD b882e57）への統合と、統合側裁定（std::bind_back のディスパッチ名指し停止化）。GitHub への書き込みは行っていない（ローカルコミットのみ）。

## 1. 取り込み方法と和集合の証明

- cherry-pick を Y3（ced4b2b）→ Y3B（cab256d）→ Y2（3ecdae0）の順に適用した。Y3 と Y3B は土台 6a12e5c に対する直線の積み重ねであり競合なし。Y2 も共有ファイル js/core/c-family.js と tests/adv-b5-catalog.test.js が自動マージされ、競合は発生しなかった。
- 各 cherry-pick の差分統計はブロック側と完全一致した：Y3＝17ファイル・追加 2,548／削除 532、Y3B＝9ファイル・追加 1,474／削除 200、Y2＝12ファイル・追加 2,838／削除 272。統合差分の全体は30ファイル・追加 7,302／削除 1,446（ファイル数の重なりは8件：c-family.js の3系統共有、muse-lane-a8 テストの Y3／Y3B 共有、C++ リファレンス分冊5件の Y3／Y3B 共有）。
- 共有ファイル c-family.js の和集合は差分の分解で証明した：統合後の同ファイルについて、Y3B 系統のファイルに対する差分は追加 439／削除 36 で Y2 自身の差分と完全一致し、Y2 系統のファイルに対する差分は追加 3,015／削除 604 で Y3 と Y3B の合成差分（6a12e5c→cab256d）と完全一致した。すなわち統合ファイルは「Y3B の内容＋Y2 の変更」と「Y2 の内容＋Y3／Y3B の変更」の双方に正確に等しい。
- 単独系統のファイル20件（C++ リファレンス分冊8件・library-advanced.js・advanced-engine.js・advanced-manifest.js・a8 テスト・Y3／Y3B のテストと報告書、C# の advanced-engine.js・reference-advanced.js・Y2 のテストと報告書）はブロック側ツリーとバイト一致した。
- 項目単位では、アプリ自身の方法（getDefinition → loadAdvanced → mergeCatalog → countByStatus）による合成カタログの項目比較で、統合後の C++ が Y3B ツリーと、C# が Y2 ツリーと完全一致し、他の15種別はバッチ41時点（672331c 系）と完全一致することを確認した。

## 2. 統合側裁定

### 2.1 std::bind_back のディスパッチ名指し停止化

- Y3B の実測により、std::bind_back は検証環境の標準ライブラリ（libstdc++ 13.3）では古典形でも存在しない（GCC 14 以降）ため、カタログは未対応のまま据え置かれた。しかしエンジン側には Y3B が実装した規格どおりの合成が残っており、状態とディスパッチが不一致だった（修正バッチ40で解消した RG-705 と同型）。
- 統合前にプローブで実測した：統合前は `bind_back(plus{}, 5)(10)` が 15 を出力して完走し、`not_fn(bind_back(...))` の合成でも実行された。統合後は構築側・適用側の双方で「std::bind_back は検証環境の標準ライブラリ（libstdc++ 13）では未実装のため未対応です」と項目固有の理由を付けて名指し停止し、出力は出ない。
- 実装箇所は js/core/c-family.js の2箇所：構築ディスパッチ（cppCall の bind_front／bind_back／bind 共有分岐の手前）と適用ディスパッチ（applyFunobj の bind_back ケースのガード）。後者は構築側の停止で通常は到達不能だが、バッチ40の先例どおり多層に停止する。規格どおりの合成実装は休眠として残置した。
- 対照確認：bind_front（15 を出力）、bind（7 を出力）、not_fn(bind_front(...)) の合成（2 を出力）は従来どおり実行できる。新規回帰テスト tests/muse-exp3-integration42.test.js（4件）で、直接形と合成形の停止、カタログ状態（未対応のまま）と C++／C# の F-02 件数、対照3件の動作を固定した。

### 2.2 PRG-5 ピンの追従

- tests/muse-fix-batch9-docs.test.js の PRG-5 ピンは、テスト自身の規約どおり修正バッチ41から42へ追従させた。数値列は基礎側の実測と一致しており、照合内容の変更はない（RG-718 に記録）。

### 2.3 触れていないもの

- RG-645（Power Fx の Blank() 等値・暗黙変換）、ImageJ doFit の NaN 乖離（RG-708）、PowerShell の $? 模型、TimeSpan の From 系への正確ティック一律付与、transform_reduce と accumulate の非対称は、本バッチでは一切変更していない。いずれも収束ラウンドの判断事項として維持する。

## 3. F-02 の独立再導出（アプリ自身の方法）

統合後の合成リファレンス（全17種別、problems 0、算術閉鎖）：

- 全体：総数 30,169（不変）／対応 11,913（バッチ41時点 11,623 から +290）／未対応 18,027（同 −290）／未検証 229（不変）。期待値と完全一致した。
- C++：4,948件＝対応 1,231（997 から +234＝Y3 の174＋Y3B の60）／未対応 3,717／未検証 0。
- C#：493件＝対応 468（412 から +56）／未対応 25／未検証 0。
- 台帳の件数は項目単位の実測で確定した：RG-715（Y3）＝174件（状態変更174・全件 caution 更新を伴う。例の置換22件は内数）、RG-716（Y3B）＝84件（状態変更60＋caution のみ変更24）、RG-717（Y2）＝56件（状態変更56・全件 caution 更新を伴う）、RG-718（統合側裁定）＝2件（bind_back 停止1＋PRG-5 ピン追従1）。累計は 27,049件／718グループ（RG-01〜RG-718）。

## 4. ゲート結果

- 全スイート（`npm test` ＝ `node --test tests/*.test.js`）：最終ツリーで UTC／Asia/Tokyo の両環境とも **8,137件・pass 8,136・fail 0・skip 1**（skip は adv-b4-r-data2 物理照合 RG-684 の既知分のみ）。タイミング系の失敗は両環境とも発生しなかった。内訳の増加はバッチ41時点の8,085件から +52件（Y3 10＋Y3B 21＋Y2 17＋統合側回帰テスト4）。
- native-audit（dotnet を PATH に通し stdin を閉じて実行）：**all_passed: true**（checks 356、C# ネイティブ実行 59/59・skip 0、Python 実行 217、C/C++ の stdout はシミュレータと一致）。
- precache：全記録編集の後に `node scripts/precache.mjs` で再生成し `--check` を通過。新規ファイル js/types/cpp/library-advanced.js と js/types/cpp/advanced-engine.js の収載を確認した。
- 記録整合：台帳（REG-H）・PROGRESS 冒頭ヘッダ（PRG-H）・最新状態 bullet（PRG-5）・DEVELOPMENT 冒頭（DEV-H）の各照合テストを含む全件が通過した。

## 5. 書き込みコール数

- GitHub への書き込みコール数：0件（ローカルコミットのみ）。
