/* 修正バッチ191・UIレーンのテスト。
 * 対象: js/types/imagej/index.js の data 入口検証とパス結果 images、
 * 追加テンプレート2件の実行、index.html／js/app.js の配線の存在確認。
 * app.js／index.html の DOM 挙動そのものはブラウザ検証（統括担当）で、
 * ここでは Node で確認できる範囲だけを扱う。テンプレート総数などの
 * 件数ピンは書かない（統括が更新する）。 */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { definition } from "../js/types/imagej/index.js";

const dataImage = (data, extra = {}) => ({
  title: "t.png",
  w: 4,
  h: 3,
  bit: 8,
  channels: 1,
  slices: 1,
  frames: 1,
  slice: 1,
  buckets: null,
  thr: null,
  pix: {},
  kind: "グレースケール",
  data,
  ...extra,
});
const DATA = [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 110];
const dataModel = (data, extra) => ({
  images: [dataImage(data, extra)],
});

test("fix191: data つき画像は simulate を通り、パスの images に data が返る", async () => {
  const r = await definition.simulate(
    'print("ok");',
    structuredClone(dataModel([...DATA])),
  );
  assert.ok(!r.error, JSON.stringify(r.error));
  assert.equal(r.paths.length, 1);
  const p = r.paths[0];
  assert.ok(!p.error, JSON.stringify(p.error));
  assert.equal(p.images.length, 1);
  assert.equal(p.images[0].title, "t.png");
  assert.equal(p.images[0].w, 4);
  assert.equal(p.images[0].h, 3);
  assert.equal(p.images[0].bit, 8);
  assert.deepEqual(p.images[0].data, DATA);
});

test("fix191: data を持たないモデル画像はパスの images に含まれない", async () => {
  const r = await definition.simulate(
    'print("ok");',
    structuredClone(definition.model.defaults),
  );
  assert.ok(!r.error, JSON.stringify(r.error));
  assert.deepEqual(r.paths[0].images, []);
});

test("fix191: data が配列でない場合は名指しのモデルエラーになる", async () => {
  const r = await definition.simulate(
    'print("ok");',
    dataModel("not-an-array"),
  );
  assert.ok(r.error, "モデルエラーになるはず");
  assert.match(r.error.message, /images\[0\]\.data は配列/);
  assert.deepEqual(r.paths, []);
});

test("fix191: data の長さが w×h と違う場合は名指しのモデルエラーになる", async () => {
  const r = await definition.simulate('print("ok");', dataModel([1, 2, 3]));
  assert.ok(r.error, "モデルエラーになるはず");
  assert.match(r.error.message, /images\[0\]\.data の長さ（3）が w×h（12）と一致しません/);
  assert.deepEqual(r.paths, []);
});

test("fix191: data に有限でない値がある場合は名指しのモデルエラーになる", async () => {
  for (const bad of [Number.NaN, Infinity, -Infinity]) {
    const data = [...DATA];
    data[5] = bad;
    const r = await definition.simulate('print("ok");', dataModel(data));
    assert.ok(r.error, `モデルエラーになるはず: ${bad}`);
    assert.match(r.error.message, /images\[0\]\.data には有限の数値だけ/);
    assert.deepEqual(r.paths, []);
  }
});

test("fix191: w／h が数値でない場合は長さ検証をせず data を受け付ける", async () => {
  const model = dataModel([...DATA]);
  delete model.images[0].w;
  delete model.images[0].h;
  const r = await definition.simulate('print("ok");', model);
  assert.ok(!r.error, JSON.stringify(r.error));
});

const templateByTitle = (title) =>
  definition.templates.find((t) => t.title === title);

test("fix191: テンプレート(a)反転して二値化がモデル画像でエラーなく実行できる", async () => {
  const t = templateByTitle("取り込んだ画像を反転して二値化する");
  assert.ok(t, "テンプレート(a)が存在するはず");
  const r = await definition.simulate(
    t.code,
    structuredClone(definition.model.defaults),
  );
  assert.ok(!r.error, JSON.stringify(r.error));
  assert.ok(r.paths.length >= 1);
  assert.ok(!r.paths[0].error, JSON.stringify(r.paths[0].error));
});

test("fix191: テンプレート(a)は data つき画像でも実行でき、結果画像が二値化される", async () => {
  const t = templateByTitle("取り込んだ画像を反転して二値化する");
  const r = await definition.simulate(
    t.code,
    structuredClone(dataModel([...DATA])),
  );
  assert.ok(!r.error, JSON.stringify(r.error));
  assert.ok(!r.paths[0].error, JSON.stringify(r.paths[0].error));
  assert.equal(r.paths[0].images.length, 1);
  for (const v of r.paths[0].images[0].data)
    assert.ok(v === 0 || v === 255, `二値化後の画素は 0/255 のはず: ${v}`);
});

test("fix191: テンプレート(b)画素ループで data の画素が実際に反転する", async () => {
  const t = templateByTitle("画素を1つずつ反転する");
  assert.ok(t, "テンプレート(b)が存在するはず");
  const r = await definition.simulate(
    t.code,
    structuredClone(dataModel([...DATA])),
  );
  assert.ok(!r.error, JSON.stringify(r.error));
  assert.ok(!r.paths[0].error, JSON.stringify(r.paths[0].error));
  assert.equal(r.paths[0].images.length, 1);
  assert.deepEqual(
    r.paths[0].images[0].data,
    DATA.map((v) => 255 - v),
  );
});

test("fix191: テンプレート(b)は専用モデル（data つき）を持ち、そのまま実行できる", async () => {
  const t = templateByTitle("画素を1つずつ反転する");
  assert.ok(t.model, "テンプレート(b)に専用モデルがあるはず");
  const src = t.model.images[0];
  assert.ok(Array.isArray(src.data), "専用モデルの画像は data を持つはず");
  assert.equal(src.data.length, src.w * src.h);
  const before = [...src.data];
  const r = await definition.simulate(t.code, structuredClone(t.model));
  assert.ok(!r.error, JSON.stringify(r.error));
  assert.ok(!r.paths[0].error, JSON.stringify(r.paths[0].error));
  assert.deepEqual(
    r.paths[0].images[0].data,
    before.map((v) => 255 - v),
  );
});

test("fix191: 追加テンプレートの prep は取り込み／サンプル画像の手順を明示する", () => {
  for (const title of [
    "取り込んだ画像を反転して二値化する",
    "画素を1つずつ反転する",
  ]) {
    const t = templateByTitle(title);
    assert.ok(t, `テンプレートが存在するはず: ${title}`);
    assert.match(t.intro, /取り込むか|サンプル画像/);
    assert.ok(t.level, `レベルが割り当てられているはず: ${title}`);
  }
});

test("fix191: index.html に画像パネルと高さ設定の配線がある", () => {
  const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
  for (const id of [
    "panelImage",
    "ijFile",
    "ijSample",
    "ijClear",
    "ijStatus",
    "ijBefore",
    "ijResultList",
    "layoutImageHeight",
    "layoutImageHeightValue",
    "layoutImageHeightAuto",
  ])
    assert.ok(html.includes(`id="${id}"`), `index.html に #${id} があるはず`);
  const chartAt = html.indexOf('id="panelChart"');
  const imageAt = html.indexOf('id="panelImage"');
  assert.ok(chartAt !== -1 && imageAt > chartAt, "panelImage は panelChart の直後");
  assert.match(html, /\(R\+G\+B\)\/3/);
});

test("fix191: app.js に画像取り込みとレイアウトの配線がある", () => {
  const src = fs.readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
  for (const needle of [
    "ijImage",
    "ijImportedImage",
    "renderImages",
    '"--image-h"',
    'key: "image"',
    "image: 280",
    "image: 160",
  ])
    assert.ok(src.includes(needle), `app.js に ${needle} があるはず`);
});

test("fix191: layout.js に image の高さキーが登録されている", async () => {
  const layout = await import("../js/core/layout.js");
  assert.ok(layout.PANEL_HEIGHT_KEYS.includes("image"));
  assert.deepEqual(layout.PANEL_HEIGHT_RANGES.image, { min: 160, max: 2000 });
  assert.equal(layout.defaultLayoutSettings().panelHeightsPx.image, null);
  for (const preset of Object.values(layout.LAYOUT_PRESETS))
    assert.ok("image" in preset.panelHeightsPx, "各 preset に image キーがあるはず");
  // 旧設定（image キー無し）は壊れず image: null へ正規化される。
  const old = layout.normalizeLayoutSettings({
    slots: { side: ["used"], bottom: ["trace", "final"] },
    sideWidthPct: null,
    panelHeightsPx: { editor: null, trace: 300, final: null, chart: 400 },
  });
  assert.equal(old.panelHeightsPx.image, null);
  assert.equal(old.panelHeightsPx.trace, 300);
  assert.equal(old.panelHeightsPx.chart, 400);
  // 範囲外の image は標準（null）へ畳まれる。
  const bad = layout.normalizeLayoutSettings({
    panelHeightsPx: { image: 100 },
  });
  assert.equal(bad.panelHeightsPx.image, null);
  const good = layout.normalizeLayoutSettings({
    panelHeightsPx: { image: 480 },
  });
  assert.equal(good.panelHeightsPx.image, 480);
});
