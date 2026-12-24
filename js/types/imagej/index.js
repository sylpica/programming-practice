import { functions, functionCats } from "./reference-data.js";
import { sourceTemplates } from "./templates-data.js";
import { LIMITS, formatModelValue as formatValue } from "../../core/contract.js";
import { toLearnerError } from "../../core/script.js";
const reference = functions.map((r) => ({
  name: r.name,
  category: functionCats[r.cat] || r.cat,
  syntax: r.sig,
  description: r.desc,
  returns: r.ret || "戻り値なし（処理または引数の変数への書き込み）",
  example: r.ex || "",
  caution: r.note || "",
  supported: true,
}));
const exampleSetup = {
  selectImage:'id=getImageID();',makeSelection:'xs=newArray(0,10,10); ys=newArray(0,0,10);',getResult:'run("Measure");',getResultLabel:'run("Measure");',isNaN:'run("Measure");',
  getFileList:'dir=getDirectory("フォルダ");',"File.append":'name="sample";',"File.exists":'path="/model/sample.tif";',
  showStatus:'i=1; n=3;',showProgress:'i=1; n=3;',lengthOf:'name="sample"; arr=newArray(1,2);',
  indexOf:'name="sample_1";',startsWith:'name="ctrl_1";',endsWith:'name="sample.tif";',replace:'name="sample 1";',split:'name="sample_1";',
  d2s:'mean=1.25;',"Array.sort":'values=newArray(3,1,2);',"Array.copy":'a=newArray(3,1,2);',"Array.getStatistics":'vals=newArray(1,2,3);',
  abs:'a=2; b=5;',"Math.min":'a=2; b=5;',"Math.max":'a=2; b=5;',minOf:'a=2; b=5;',maxOf:'a=2; b=5;',pow:'x=3;',exp:'x=1;',log:'x=2;',atan2:'dy=1; dx=1;',print:'mean=2.5;'
};
for (const r of reference) if (Object.prototype.hasOwnProperty.call(exampleSetup, r.name)) r.example = exampleSetup[r.name] + "\n" + r.example;
reference.find(r=>r.name === "File.exists").example = 'print(File.exists("/model/sample.tif"));';
reference.find(r=>r.name === "open").example = 'open("/model/input/image1.tif");';
const unmodeledReferences = new Set(["getValue", "setColor", "drawLine", "getPixelSize", "getLut", "getDateAndTime", "getLocationAndSize", "getDisplayedArea", "getSelectionCoordinates", "getLine", "getCursorLoc", "Roi.getBounds", "Roi.getCoordinates", "Roi.contains", "Roi.move", "Roi.translate", "Roi.setStrokeWidth", "Roi.setStrokeColor", "Roi.setFillColor", "Roi.setName", "Roi.getName", "Roi.setPosition", "Roi.getPosition", "Roi.getProperty", "Roi.setProperty", "RoiManager.select", "RoiManager.selectByName", "RoiManager.getName", "RoiManager.getIndex", "RoiManager.delete", "setForegroundColor", "File.open", "File.append", "runMacro", "eval", "Math.sinh", "Math.cosh", "Math.tanh"]);
for (const r of reference) {
  // R29-N4（U-45）: この38件（R7-88 で eval を追加）は「意味論を一次情報で確定できなかった（未確認）」
  // ものではなく、実体は未実装（未対応）である。34件は公式 Built-in Macro
  // Functions に定義がある実在関数で説明も確定しており、残り3件
  // （Math.sinh／cosh／tanh）は項目自身が「実物に存在しない」と確定記述して
  // いるため、どちらも「未確認」ではありえない。caution・バッジ・実行時文言の
  // 3表面で分類ラベルを「未対応」に統一する（バッジは app.js の
  // 「参照用 · 操作は未対応」、実行時文言は engine.js の「未対応：〜」）。
  if (unmodeledReferences.has(r.name)) { r.supported=false; r.caution += "このアプリでは未対応として停止する。"; }
  if (["setPixel","setMinAndMax"].includes(r.name)) r.example = r.example.replace(/updateDisplay\(\);?/g, "");
  if (r.name === "getProfile") r.example = "makeLine(0, 0, 100, 0);\nprof=getProfile(); print(prof);"; /* D10: 選択なしでは実 ImageJ でもエラーになるため、直線 ROI を作る前置きを含める */
}
export const definition = {
  id: "imagej",
  name: "ImageJマクロ",
  extensions: [".ijm", ".txt"],
  syntax: { name: "ImageJ Macro", caseSensitive: true, lineComment: "//" },
  reference,
  templates: sourceTemplates.map((t, i) => ({
    id: "ij-" + i,
    title: t.name,
    code: t.code,
    intro: [t.prep, ...t.guide].join(""),
    refs: reference
      .filter((r) => t.code.includes(r.name + "("))
      .map((r) => r.name),
  })),
  glossary: [
    ["モデル画像", "画素値・幅・高さ・階調などを明示した学習用の画像です。"],
    ["ROI", "測定や処理の対象として選択した領域。"],
    [
      "チャンネル",
      "画像を構成する色成分ごとの画像です。カラー画像のRGB成分や、蛍光標識ごとの成分がそれぞれ別のチャンネルになります。",
    ],
    ["Log", "printの出力先です。"],
    [
      "スタック",
      "複数枚のスライスを重ねた画像の集まりです。スライスの枚数がスタックの大きさになります。",
    ],
    [
      "閾値・二値化",
      "画素の明るさを閾値（境目の値）で区切り、白黒2値に分ける処理です。粒子カウントなどの前処理に使います。",
    ],
    [
      "結果表（Results）",
      "測定結果が1行ずつ並ぶ表です。ROIごとの測定値などが記録されます。",
    ],
    [
      "未確定（値）",
      "実行時に決まる値のことです。このアプリでは値を仮定して作らず、未確定のまま扱って、到達可能な分岐をすべて表示します。",
    ],
  ],
  model: {
    kind: "json",
    title: "モデル画像",
    hint: 'imagesのw / h / bitとpix（例："0,0":100）を編集できます。未指定画素の値は捏造しません。bucketsは明示した階調分布のモデルです。',
    defaults: {
      directories: {"画像フォルダを選んでください":"/model/input/","保存先フォルダを選んでください":"/model/output/","フォルダ":"/model/input/"},
      files: {
        "/model/input/image1.tif": {w:32,h:32,bit:8,channels:1,slices:1,frames:1,pix:{"0,0":10}},
        "/model/input/image2.tif": {w:64,h:64,bit:16,channels:1,slices:1,frames:1,pix:{"0,0":20}},
        "/model/input/memo.txt": {text:"モデルのメモ"},
      },
      runtime: {version:"1.54p",argument:""},
      images: [
        {
          title: "demo.tif",
          w: 512,
          h: 512,
          bit: 8,
          channels: 1,
          slices: 1,
          frames: 1,
          slice: 1,
          buckets: [
            [0, 29, 52],
            [30, 99, 13],
            [100, 149, 9],
            [150, 199, 11],
            [200, 255, 15],
          ],
          thr: null,
          pix: { "0,0": 100 },
          spatial: false,
          kind: "グレースケール",
        },
      ],
    },
  },
  semantics: {
    description:
      "ImageJ学習アプリのマクロパーサ・評価器と教材を移植。画像・ROI・測定表を明示したモデル上で説明します。",
    support:
      "実画像の粒子数・外部ファイル・ダイアログの入力値は未確定です。画像フィルタ等はモデル上の近似として表示する項目があります。取り込んだ画像（data を持つ画像）では実画素へ処理を適用し、結果画像を画像パネルに表示します。",
    sources: [
      {
        title: "ImageJ公式マクロ関数",
        url: "https://imagej.net/ij/developer/macro/functions.html",
      },
    ],
  },
  scan(code) {
    let found = [];
    let stripped = code
      .replace(/\/\*[\s\S]*?\*\//g, "")
      .replace(/\/\/[^\n]*/g, "")
      .replace(/"(?:\\.|[^"\\])*"/g, '""');
    // FIX-SH（T5-D01 是正）: 名前照合は「いま有効なカタログ」に対して
    // 行う。機構（app.js／worker.js）が合成カタログを
    // definition.__catalogReference へ差し込んだ場合はそれを使い
    // （高度専用項目も拾う）、未設定の環境では基礎カタログ
    // （従来どおり）。cmd／Python の scan と同じ先例に従う。
    const catalog = definition.__catalogReference || reference;
    for (let match of stripped.matchAll(/([A-Za-z_][\w.]*)\s*\(/g)) {
      if (
        catalog.some((r) => r.name === match[1]) &&
        !found.includes(match[1])
      )
        found.push(match[1]);
    }
    return found;
  },
  async simulate(code, model) {
    try {
      // R31-N13: モデルの images の形状を入口で検証する。images が配列で
      // ない・要素が画像オブジェクトでない・pix／buckets の型が違う場合に、
      // エンジン内部の TypeError を汎用文言（「処理中に予期しないエラーが
      // 発生しました」）で返したり、数値・文字列の要素をデモ画像へ黙って
      // 置き換えたりせず、モデル側を名指して停止する（shell 種類の
      // 「モデルfilesは配列で指定してください」と同方針）。images が
      // 未指定（undefined／null）の場合は従来どおりデモ画像を使う。
      const imagesError = (() => {
        if (!model || typeof model !== "object") return null;
        const images = model.images;
        if (images === undefined || images === null) return null;
        if (!Array.isArray(images))
          return "モデルの images は配列で指定してください";
        for (let idx = 0; idx < images.length; idx++) {
          const im = images[idx];
          if (!im || typeof im !== "object" || Array.isArray(im))
            return `モデルの images[${idx}] は画像オブジェクトで指定してください`;
          if (im.pix !== undefined && im.pix !== null && typeof im.pix !== "object")
            return `モデルの images[${idx}].pix はオブジェクトで指定してください`;
          if (im.buckets !== undefined && im.buckets !== null && !Array.isArray(im.buckets))
            return `モデルの images[${idx}].buckets は配列で指定してください`;
          // バッチ191: data（実画素、行優先）がある画像は形状を入口で検証
          // する。配列でない／長さが w×h と違う／有限でない値がある場合は
          // 名指しでモデルエラーにする（黙って補正・捏造しない）。
          if (im.data !== undefined && im.data !== null) {
            if (!Array.isArray(im.data))
              return `モデルの images[${idx}].data は配列で指定してください`;
            if (typeof im.w === "number" && typeof im.h === "number" && im.data.length !== im.w * im.h)
              return `モデルの images[${idx}].data の長さ（${im.data.length}）が w×h（${im.w * im.h}）と一致しません`;
            if (im.data.some((v) => !Number.isFinite(v)))
              return `モデルの images[${idx}].data には有限の数値だけを指定してください`;
          }
        }
        return null;
      })();
      if (imagesError)
        return {
          paths: [],
          truncated: false,
          limits: LIMITS,
          error: { line: 1, message: imagesError },
        };
      // R32-PLAT-N2(c)（修正バッチ11・fx班）: files にも images と同水準の
      // 入口検証を入れる。files はパス→ファイルオブジェクトの対応表で、
      // スカラー（42／"x" 等）のままエンジンへ渡ると、ファイルを開く
      // テンプレートの実行時に汎用文言（「処理中に予期しないエラーが
      // 発生しました」）に落ちていた。未指定（undefined／null）は
      // images と同じく従来どおり（エンジン側で空の対応表になる）。
      // 結果契約（truncated を含む形）は images のエラー返却と同一にする。
      const filesError = (() => {
        if (!model || typeof model !== "object") return null;
        const files = model.files;
        if (files === undefined || files === null) return null;
        if (typeof files !== "object" || Array.isArray(files))
          return "モデルの files はオブジェクトで指定してください";
        for (const [path, entry] of Object.entries(files)) {
          if (!entry || typeof entry !== "object" || Array.isArray(entry))
            return `モデルの files["${path}"] はオブジェクトで指定してください`;
          if (entry.pix !== undefined && entry.pix !== null && typeof entry.pix !== "object")
            return `モデルの files["${path}"].pix はオブジェクトで指定してください`;
        }
        return null;
      })();
      if (filesError)
        return {
          paths: [],
          truncated: false,
          limits: LIMITS,
          error: { line: 1, message: filesError },
        };
      // R25-N6: 長さ検査を try の内側へ移す。try の外にあると
      // simulate(null) 等で code.length の TypeError がガードつき
      // catch（RG-173）を通らず投げ返されてしまう。
      if (code.length > LIMITS.source)
        return {
          paths: [],
          truncated: false,
          limits: LIMITS,
          error: { line: 1, message: "コードは100000文字以内にしてください" },
        };
      let engine = await import("./engine.js");
      let raw = engine.simRunPaths(code, model);
      let list = raw.single ? [raw.single] : raw.paths;
      let truncated = !!raw.truncated || list.some((r) => r.incomplete);
      let paths = list.map((r, id) => {
        // CONV-R6-XPATH：パスのエラーは、その実行で実際に起きた実行時診断
        // （runtime／rt）だけから取る。simStaticChecks の静的診断は到達しない
        // 分岐・呼ばれない経路の問題まで含むため、完了したパスへ実行エラー
        // として付けると「止まっていないパスが止まった」虚偽表示になる。
        // 静的診断は simRunPaths の statics（プログラム全体への注意）側の情報。
        let error = r.diags.find((d) => d.sev === "err" && (d.runtime || d.rt));
        let trace = r.steps.map((s) => ({
          line: s.line || 1,
          text: s.text,
          kind: /続く可能性|打ち切/.test(s.text) ? "limit" : "step",
          // 収束第2回 A3: trace の refs 照合も scan（FIX-SH）と同様に
          // 「いま有効なカタログ」に対して行う。基礎カタログだけで
          // 照合すると、高度専用関数（Color.toString 等）が実際に
          // 実行されても実行後チップ（表示中のパス）から黙って落ちる。
          refs: (s.used || []).filter((n) =>
            (definition.__catalogReference || reference).some(
              (r) => r.name === n,
            ),
          ),
        }));
        if (error)
          trace.push({
            line: error.line || 1,
            text: error.text + " " + error.cause,
            kind: "error",
            refs: [],
          });
        return {
          id,
          trace,
          outputs: r.log.map((text, i) => ({
            channel: "Log",
            text,
            line: r.logLines?.[i],
          })),
          vars: Object.fromEntries(r.vars.map((v) => [v.name, v.value])),
          groups: [
            { title: "変数", entries: r.vars.map((v) => [v.name, v.value]) },
            {
              title: "画像・測定表",
              entries: [
                ["アクティブ画像", formatValue(r.img)],
                [
                  "画素の変化",
                  formatValue(r.modelState?.images.map((i) => i.pix)),
                ],
                ["測定結果", formatValue(r.modelState?.results)],
                ["モデルファイル", formatValue(r.modelState?.files)],
              ],
            },
          ],
          error: error
            ? { line: error.line || 1, message: error.text }
            : undefined,
          // バッチ191: data を持つ画像だけを結果画像として返す（app.js が
          // #panelImage へ描く）。モデル画像（data なし）は従来どおり
          // 対象外で、パス結果の形は変えない。
          images: (r.modelState?.images || [])
            .filter((i) => Array.isArray(i.data))
            .map((i) => ({ title: i.title, w: i.w, h: i.h, bit: i.bit, data: i.data })),
        };
      });
      return {
        paths,
        truncated,
        limits: LIMITS,
        reasons: truncated ? ["探索またはループの上限"] : [],
      };
    } catch (e) {
      // R31-N13: エラー経路でも共通結果契約どおり truncated を必ず含める
      // （EXTENDING.md の共通結果契約。従来はキー自体が欠落していた）。
      return {
        paths: [],
        truncated: false,
        limits: LIMITS,
        error: {
          line: e.line || 1,
          message: e.text || (e?.category ? e.message : toLearnerError(e).message),
        },
      };
    }
  },
};

// RG-84（R21-N15）: ij-3「関数の定義」のレベルは名前側の分類どおり基礎。
// （以前は実践になっており、名前の【基礎】表記と矛盾していた。名前側の
// 【基礎】は RG-84 で除去済みで、レベルはこの配列が唯一の保持場所。）
["基礎", "基礎", "基礎", "基礎", "基礎", "応用", "応用", "実践", "応用", "応用", "応用", "実践"].forEach((level, i) => { definition.templates[i].level = level; });

// バッチ191: 画素ループテンプレート（ij-11）は画素の実値が前提のため、
// data つきの小さなサンプル画像を持つ専用モデルを持たせる（他種別の
// templates.model 先例・types.test.js の t.model 優先と同じ作法）。
// 既定モデル（data なし）へ直接実行すると未確定画素で停止するのが
// 従来どおりの正しい挙動で、既定モデル自体は変更しない。
{
  const loopTemplate = definition.templates.find(
    (t) => t.title === "画素を1つずつ反転する",
  );
  if (loopTemplate) {
    const w = 32,
      h = 24,
      data = [];
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const dx = x - 11,
          dy = y - 9;
        data.push(
          dx * dx + dy * dy <= 25 ? 255 : Math.round((x / (w - 1)) * 255),
        );
      }
    const model = structuredClone(definition.model.defaults);
    model.images = [
      {
        title: "sample-small.png",
        w,
        h,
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
      },
    ];
    loopTemplate.model = model;
  }
}

import { referenceDetails } from "./reference-details.js";
for (const r of definition.reference) if (referenceDetails[r.name]) Object.assign(r, referenceDetails[r.name]);
