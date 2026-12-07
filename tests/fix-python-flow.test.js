// FIX-PYTHON-FLOW（ユーザー報告 2026-11-19「Python のテンプレートを入れて
// 分析しても『コードの動き』がほぼ必ず失敗する」）の根本原因と再発防止。
//
// 根本原因: 高度モードでは実行のたびに作り直される Worker 内で高度
// エンジンの有効化（loadAdvanced）が必要だが、Python は reference
// part が186件あり、従来の逐次 import では有効化だけで約6.4秒
// （Node 実測）かかり、実行本体のウォッチドッグ 2,500ms に常時
// 到達して結果が返らなかった。対策は3点:
//   1. advanced-loader: part 等の読み込みを並行化（集約順序は不変）。
//   2. worker: 有効化済みキーを保持し、"activated" 合図を返す。
//   3. app.js: Worker を種類＋モードで再利用し、ウォッチドッグを
//      読み込み用（30,000ms）と実行本体用（2,500ms・従来値）に分離。
// 仕様上の上限（分岐パス2,000件・打ち切り理由の表示）は変更していない。
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {
  definitions,
  advancedOnlyDefinitions,
  getDefinition,
} from "../js/types/registry.js";
import {
  loadAdvanced,
  clearAdvancedCache,
} from "../js/core/advanced-loader.js";
import { mergeCatalog } from "../js/core/catalog.js";

const readSource = (rel) =>
  fs.readFileSync(new URL(rel, import.meta.url), "utf8");

// --- 1. ローダ並行化の等価性（Python・最大規模の種別で固定する） ---
test("loader: 並行読み込みでも Python 高度カタログは逐次参照と完全一致する", async () => {
  clearAdvancedCache();
  const d = getDefinition("python");
  const loaded = await loadAdvanced(d);
  assert.deepEqual(loaded.failed, []);
  assert.deepEqual(loaded.missing, []);
  const { advancedManifest } = await import(
    "../js/types/python/advanced-manifest.js"
  );
  const seqRef = [],
    seqOvr = [];
  for (const f of advancedManifest.referenceParts) {
    const m = await import("../js/types/python/" + f);
    if (Array.isArray(m.referenceAdvanced)) seqRef.push(...m.referenceAdvanced);
    if (Array.isArray(m.referenceOverrides)) seqOvr.push(...m.referenceOverrides);
  }
  const names = (a) => a.map((x) => x.name);
  assert.deepEqual(names(loaded.referenceAdvanced), names(seqRef));
  assert.deepEqual(names(loaded.referenceOverrides), names(seqOvr));
  // 統合バッチ46 裁定(A)：os.path.sep／extsep／altsep の3件追加で 10904→10907（実測）。
  // 収束R5 PY-REF：io.SEEK_SET／SEEK_CUR／SEEK_END の3件追加で 10907→10910（実測）。
  // 修正バッチ58：Python リファレンス新規29件（全て supported、実 CPython
  // 3.12.3 検証済み）の追加で 10910→10939。
  // 修正バッチ60：第16試行 CATALOG 裁定による inspect 3型14件（全て
  // supported、実 CPython 3.12.3 検証済み）の追加で 10939→10953。
  // 修正バッチ61：inspect 関数2件（unsupported）の追加で 10953→10955。
  assert.equal(loaded.referenceAdvanced.length, 10955);
});

// --- 2. ローダの構造（逐次 await へ戻さない） ---
test("loader: referenceParts は Promise.all で並行に読み、集約はその後に行う", () => {
  const src = readSource("../js/core/advanced-loader.js");
  assert.match(src, /Promise\.all\(\(manifest\.referenceParts \|\| \[\]\)\.map\(/);
  assert.ok(
    !/for \(const file of manifest\.referenceParts/.test(src),
    "part の逐次 for-await ループが残っていないこと",
  );
});

// --- 3. Worker プロトコル（ソース抽出で固定する） ---
test("worker: 有効化キーを保持し、実行前に activated 合図を返す", () => {
  const src = readSource("../js/worker.js");
  assert.match(src, /let activatedKey = null;/);
  assert.match(src, /activatedKey !== key/);
  assert.match(src, /phase: "activated"/);
  // activated は結果より前に送られる（メイン側が上限を切り替える前提）。
  const phaseAt = src.indexOf('phase: "activated"');
  const resultAt = src.indexOf("result: await definition.simulate");
  assert.ok(phaseAt >= 0 && resultAt > phaseAt);
});

test("app: Worker は種類＋モードのキーが同じ間は再利用され、実行中のみ作り直す", () => {
  const src = readSource("../js/app.js");
  assert.match(src, /workerKey = null/);
  assert.match(src, /if \(!worker \|\| workerKey !== key \|\| workerBusy\)/);
  // 従来の「実行のたびに無条件で terminate して作り直す」形に戻っていない。
  assert.ok(
    !/clearTimeout\(watchdog\);\n  worker\?\.terminate\(\);\n  let id = \+\+request;/.test(
      src,
    ),
  );
});

test("app: ウォッチドッグは読み込み用と実行本体用に分かれ、実行本体はバッチ72裁定値 120000ms", () => {
  const src = readSource("../js/app.js");
  // バッチ72（UC-G01-R29-01 裁定）：2,500ms ではエンジンが決定的に
  // 完走する正規プログラム（実測：Python 10分岐列挙 2,052ms／負荷下の
  // VBA 2,000パス到達 約47秒）がブラウザ側で打ち切られていたため、
  // 最後の砦としての役割に限定して 120,000ms へ引き上げた。
  assert.match(src, /const RUN_WATCHDOG_MS = 120000,/);
  assert.match(src, /ACTIVATION_WATCHDOG_MS = 30000/);
  assert.match(src, /data\.phase === "activated"/);
  assert.match(src, /armWatchdog\(RUN_WATCHDOG_MS\)/);
  assert.match(
    src,
    /armWatchdog\(advancedRun \? ACTIVATION_WATCHDOG_MS : RUN_WATCHDOG_MS\)/,
  );
});

// --- 4. 全種別×全テンプレート×両カタログ（基礎／合成）の実行経路（ユーザー報告の再現固定） ---
// バッチ52: 簡易／高度モードの廃止に伴い、旧「両モード」の反復は
// 「基礎カタログのみ／合成カタログ（高度データ合成後）」の反復として読み替えた。
// 意図的にエラーを示すテンプレート（実行時エラーの見本）は、パス側の
// エラー表示が正しい挙動として固定されている（fixtures の oracle と同じ）。
const INTENTIONAL_ERROR_TEMPLATES = new Set([
  "c/c-error",
  "cpp/cpp-error",
  "csharp/csharp-error",
]);

async function activateAdvanced(definition) {
  const loaded = await loadAdvanced(definition);
  assert.ok(loaded, `${definition.id}: loadAdvanced が結果を返す`);
  assert.deepEqual(
    loaded.failed,
    [],
    `${definition.id}: 高度データの読み込み失敗がない`,
  );
  const merged = mergeCatalog(
    {
      reference: definition.reference,
      templates: definition.templates,
      glossary: definition.glossary || [],
    },
    loaded,
  );
  definition.__catalogReference = merged.reference;
  const em = loaded.engineModule;
  if (em && typeof em.applyAdvancedEngine === "function") {
    const h = em.applyAdvancedEngine(definition, merged);
    if (h && h !== definition) {
      if (typeof h.scan === "function") definition.scan = h.scan;
      if (typeof h.simulate === "function") definition.simulate = h.simulate;
    }
  }
  return merged.templates;
}

test("flow: 全種別の全テンプレートが基礎・合成の両カタログで『コードの動き』まで通る", async () => {
  const all = [...definitions, ...advancedOnlyDefinitions];
  let checked = 0;
  for (const mode of ["base", "merged"]) {
    for (const d of all) {
      let templates = d.templates;
      if (mode === "merged") templates = await activateAdvanced(d);
      else d.__catalogReference = d.reference;
      for (const t of templates) {
        const model = t.model
          ? structuredClone(t.model)
          : structuredClone(d.model.defaults);
        const r = await d.simulate(t.code, model);
        const label = `${d.id}/${mode}/${t.id}`;
        assert.ok(!r.error, `${label}: 先頭エラー ${r.error?.message || ""}`);
        assert.ok(r.paths?.length >= 1, `${label}: パスが1件以上ある`);
        const pathErrs = r.paths.filter((p) => p.error);
        if (INTENTIONAL_ERROR_TEMPLATES.has(`${d.id}/${t.id}`)) {
          assert.ok(
            pathErrs.length >= 1,
            `${label}: 見本エラーが表示される（意図した挙動）`,
          );
        } else {
          assert.deepEqual(
            pathErrs.map((p) => p.error.message),
            [],
            `${label}: パス側エラーがない`,
          );
        }
        checked++;
      }
    }
  }
  assert.ok(checked >= 300, `検査したテンプレート実行は ${checked} 件`);
});

// --- 5. Worker 実体での Python 高度テンプレート実行（プロトコル実測） ---
test("worker: 実 Worker 経由で Python 高度テンプレートが activated→結果の順で返る", async () => {
  const messages = [];
  globalThis.self = {
    postMessage: (m) => messages.push(m),
    onmessage: null,
  };
  await import("../js/worker.js");
  const handler = globalThis.self.onmessage;
  assert.equal(typeof handler, "function");
  const d = getDefinition("python");
  const tpl = d.templates[0];
  await handler({
    data: {
      id: 1,
      typeId: "python",
      code: tpl.code,
      model: structuredClone(d.model.defaults),
    },
  });
  // 同じキーでの2回目（有効化は再実行されない）も結果が返る。
  await handler({
    data: {
      id: 2,
      typeId: "python",
      code: tpl.code,
      model: structuredClone(d.model.defaults),
    },
  });
  const kinds = messages.map((m) => (m.phase ? `phase:${m.phase}` : "result"));
  assert.deepEqual(kinds, [
    "phase:activated",
    "result",
    "phase:activated",
    "result",
  ]);
  for (const m of messages.filter((x) => x.result)) {
    assert.ok(!m.result.error, m.result.error?.message || "");
    assert.ok(m.result.paths.length >= 1);
  }
});
