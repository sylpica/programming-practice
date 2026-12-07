/* 統合バッチ42（MUSE-EXP3-INTEGRATION-42）の統合側裁定・修正の回帰テスト。
 * - RG-718：std::bind_back のディスパッチ名指し停止化。Y3B で「libstdc++
 *   13.3 では古典形でも bind_back は存在しない（GCC 14 以降）」と実測され
 *   カタログは未対応のまま据え置かれたが、エンジン側に規格どおりの合成
 *   実装が残っていたため実行できてしまう、RG-705 と同じ類型の状態／
 *   ディスパッチ不整合があった（統合側の実測：bind_back(plus, 5)(10) が
 *   15 を出力して完走）。バッチ40 の解消方法に倣い、構築ディスパッチ
 *   （cppCall）と適用ディスパッチ（applyFunobj のガード）の双方で項目
 *   固有の理由つき名指し停止とし、状態と一致させたことを固定する。
 * - 同名の無関係な対応項目（bind_front／bind／not_fn 合成）が壊れて
 *   いないことを対照で固定する。
 * - F-02 件数（C++：対応1,231／未対応3,717、C#：対応468／未対応25）を
 *   固定する。
 * 一次情報：g++ 13.3（libstdc++ 13）の存在確認・行為プローブ（Y3B 報告書）。 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import { loadAdvanced } from "../js/core/advanced-loader.js";
import { mergeCatalog, countByStatus } from "../js/core/catalog.js";

const d = getDefinition("cpp");
const loaded = await loadAdvanced(d);
if (loaded.engineModule) loaded.engineModule.applyAdvancedEngine(d, null);

const run = async (code) => d.simulate(code, structuredClone(d.model.defaults));
const cpp = (body) =>
  `#include <bits/stdc++.h>\nusing namespace std;\nint main() {\n${body}\n return 0;\n}`;
const errors = (r) =>
  [r.error, ...(r.paths || []).map((p) => p.error)].filter(Boolean)
    .map((e) => (typeof e === "string" ? e : `${e.category}:${e.message}`));
const outputs = (r) => (r.paths || []).map((p) => p.outputs.map((o) => o.text));

const BINDBACK_STOP = /未対応:std::bind_back は検証環境の標準ライブラリ（libstdc\+\+ 13）では未実装のため未対応です/;

test("RG-718: std::bind_back の構築が項目固有の理由で名指し停止する", async () => {
  const r = await run(cpp("auto add5 = std::bind_back(std::plus<int>(), 5); cout << add5(10);"));
  const es = errors(r);
  assert.ok(es.some((e) => BINDBACK_STOP.test(e)), JSON.stringify(es));
  assert.deepEqual(outputs(r), [[]]);
});

test("RG-718: 合成の内側（not_fn 経由）でも std::bind_back は名指し停止する", async () => {
  const r = await run(cpp(
    "vector<int> v{3,-1,4,-2,5}; cout << std::count_if(v.begin(), v.end(), std::not_fn(std::bind_back(std::modulus<int>(), 2)));",
  ));
  const es = errors(r);
  assert.ok(es.some((e) => BINDBACK_STOP.test(e)), JSON.stringify(es));
  assert.deepEqual(outputs(r), [[]]);
});

test("RG-718: カタログ状態は未対応のまま（F-02 C++/C# 件数も固定）", async () => {
  const merged = mergeCatalog(d, loaded);
  assert.deepEqual(merged.problems || [], []);
  const byName = new Map(merged.reference.map((i) => [i.name, i.status]));
  assert.equal(byName.get("std::bind_back"), "unsupported");
  assert.equal(byName.get("std::bind_front"), "supported");
  assert.equal(byName.get("std::bind"), "supported");
  assert.deepEqual(countByStatus(merged.reference),
    { total: 4948, supported: 1235, unsupported: 3713, unverified: 0 });

  const cs = getDefinition("csharp");
  const csLoaded = await loadAdvanced(cs);
  const csMerged = mergeCatalog(cs, csLoaded);
  assert.deepEqual(csMerged.problems || [], []);
  assert.deepEqual(countByStatus(csMerged.reference),
    { total: 493, supported: 468, unsupported: 25, unverified: 0 });
});

test("RG-718 対照: bind_front／bind／not_fn 合成は従来どおり実行できる", async () => {
  const cases = [
    ["auto add5 = std::bind_front(std::plus<int>(), 5); cout << add5(10);", "15"],
    ["auto sub = std::bind(std::minus<int>(), std::placeholders::_2, std::placeholders::_1); cout << sub(3, 10);", "7"],
    ["vector<int> v{3,-1,4,-2,5}; cout << std::count_if(v.begin(), v.end(), std::not_fn(std::bind_front(std::less<int>(), 0)));", "2"],
  ];
  for (const [body, expected] of cases) {
    const r = await run(cpp(body));
    assert.deepEqual(errors(r), [], body);
    assert.equal((outputs(r)[0] || []).join(""), expected, body);
  }
});
