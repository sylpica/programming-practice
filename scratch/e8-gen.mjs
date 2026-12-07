// 拡張 E8：CloudFormation リファレンスのプロパティ詳細の完全化ジェネレータ。
//
// 目的：U-50 の深さ（タイプ名＋概要＋主要プロパティ）で収載済みの 1,798 項目に
// ついて、description を「全プロパティ＋全サブプロパティの完全列挙」へ書き換える。
// description 以外の全フィールド（name/category/syntax/example/caution/status/
// returns/source）は現行値のまま一切変更しない。項目の順序も変更しない。
//
// 入力：
//   argv[2] = 固定した公式 Resource Specification JSON のパス（証拠コピー）
//   scratch/e8-docsonly.json = 仕様 JSON に無い docsOnly 12 種別の全プロパティ
//     （公式 TemplateReference から 2026-11-19 に採取。型表記は正規化済み）
//
// 列挙の作法：
//   - プロパティは名前の辞書順。各項目は「名前（型）」、必須は「名前（必須・型）」。
//   - 型表記：PrimitiveType はそのまま、List/Map は List<要素型>/Map<要素型>、
//     プロパティタイプ参照はその短縮名。
//   - リソース直下のプロパティの後に、そのリソース名前空間に定義された全ての
//     プロパティタイプを短縮名の辞書順に「{短縮名}型のサブプロパティ」として続ける
//     （到達可能性は問わない。属性型など未到達の型も落とさないため）。
//   - プロパティ 0 件のリソースタイプ（4 件）は現行の標準文をそのまま維持する。
import fs from "node:fs";
import path from "node:path";
import url from "node:url";

const here = path.dirname(url.fileURLToPath(import.meta.url));
const root = path.join(here, "..");
const dir = path.join(root, "js/types/cloudformation");
const specPath = process.argv[2];
if (!specPath) throw new Error("usage: node scratch/e8-gen.mjs <spec.json>");
const spec = JSON.parse(fs.readFileSync(specPath, "utf8"));
const docsOnly = JSON.parse(
  fs.readFileSync(path.join(here, "e8-docsonly.json"), "utf8"),
).resources;

const HEADER =
  "// 高度モード B8＋拡張 E8：CloudFormation 高度差分（公式ドキュメント掲載 1,798 種別、\n" +
  "// 全プロパティを公式 Resource Specification JSON 272.0.0 で照合し完全収載）。\n";

// --- 現行データの読み込みとシリアライザのバイト同一性検証 -------------------
// 入力パートは manifest ではなくディレクトリ内の実ファイルから発見する
// （manifest の記載と実ファイルが食い違う状態からでも再生成できるように）。
const partFiles = fs
  .readdirSync(dir)
  .filter((f) => /^reference-advanced-part\d+\.js$/.test(f))
  .sort((a, b) => a.localeCompare(b, "en", { numeric: true }));
const currentParts = [];
for (const f of partFiles) {
  const text = fs.readFileSync(path.join(dir, f), "utf8");
  const mod = await import(url.pathToFileURL(path.join(dir, f)));
  currentParts.push({ file: f, text, items: mod.referenceAdvanced });
}
function serializePart(items) {
  return (
    HEADER +
    "\nexport const referenceAdvanced = " +
    JSON.stringify(items, null, 1) +
    ";\n"
  );
}
for (const p of currentParts) {
  // ヘッダー文言だけが変わる前提で、旧ヘッダーを新ヘッダーに置換した形と比較する。
  const oldHeader = p.text.slice(0, p.text.indexOf("\n\n"));
  const rebuilt = serializePart(p.items).replace(HEADER, oldHeader + "\n");
  if (rebuilt !== p.text)
    throw new Error(`serializer mismatch on ${p.file}: 現行ファイルと再構築が一致しない`);
}
console.log("serializer byte-identity: OK for", partFiles.join(", "));

const items = currentParts.flatMap((p) => p.items);
if (items.length !== 1798) throw new Error(`item count ${items.length} != 1798`);

// --- 列挙の構築 -------------------------------------------------------------
function renderSpecType(def, owner) {
  if (def.PrimitiveType) return def.PrimitiveType;
  if (def.Type === "List")
    return `List<${def.ItemType ?? def.PrimitiveItemType}>`;
  if (def.Type === "Map")
    return `Map<${def.ItemType ?? def.PrimitiveItemType}>`;
  if (def.Type) return def.Type;
  throw new Error(`unresolvable property def at ${owner}: ${JSON.stringify(def)}`);
}
const byName = (a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0);
function fmtList(list) {
  return list
    .map(([n, r, t]) => (r ? `${n}（必須・${t}）` : `${n}（${t}）`))
    .join("、");
}
function buildDescription(name, props, propTypes) {
  // props: [[name, required, type]...]（辞書順）, propTypes: [[short, list]...]（辞書順）
  if (props.length === 0 && propTypes.length === 0) return null;
  let d = `${name} を作成するリソースタイプです。`;
  if (props.length > 0)
    d += `全プロパティ（全${props.length}件）：${fmtList(props)}。`;
  for (const [short, sub] of propTypes) {
    if (sub.length === 0) d += `${short}型のサブプロパティ（全0件）。`;
    else d += `${short}型のサブプロパティ（全${sub.length}件）：${fmtList(sub)}。`;
  }
  return d;
}

const RT = spec.ResourceTypes;
const PT = spec.PropertyTypes;
let stats = { spec: 0, docsOnly: 0, zeroKept: 0, entries: 0, subTypes: 0 };
const newItems = items.map((it) => {
  const name = it.name;
  let desc;
  if (RT[name]) {
    stats.spec++;
    const props = Object.entries(RT[name].Properties ?? {})
      .map(([n, def]) => [n, def.Required === true, renderSpecType(def, `${name}.${n}`)])
      .sort(byName);
    const propTypes = Object.keys(PT)
      .filter((k) => k.startsWith(name + "."))
      .map((k) => {
        const short = k.slice(name.length + 1);
        const sub = Object.entries(PT[k].Properties ?? {})
          .map(([n, def]) => [n, def.Required === true, renderSpecType(def, `${k}.${n}`)])
          .sort(byName);
        return [short, sub];
      })
      .sort(byName);
    // 仕様には名前空間に属さない大域のプロパティタイプ "Tag" が 1 件だけ存在し、
    // 多数のリソースが Type/ItemType = "Tag" で参照する（実測 1,063 参照）。
    // 名前空間内のいずれかの定義が Tag を参照するリソースには、Tag の
    // サブプロパティも列挙に含める。
    const referencesTag = (defs) =>
      defs.some((d) => d.Type === "Tag" || d.ItemType === "Tag");
    const allDefs = [
      ...Object.values(RT[name].Properties ?? {}),
      ...propTypes.flatMap(([short]) =>
        Object.values(PT[`${name}.${short}`].Properties ?? {}),
      ),
    ];
    if (referencesTag(allDefs) && !propTypes.some(([s]) => s === "Tag")) {
      const tagSub = Object.entries(PT.Tag.Properties ?? {})
        .map(([n, def]) => [n, def.Required === true, renderSpecType(def, `Tag.${n}`)])
        .sort(byName);
      propTypes.push(["Tag", tagSub]);
      propTypes.sort(byName);
      stats.tagGlobalAdded = (stats.tagGlobalAdded ?? 0) + 1;
    }
    stats.entries += props.length + propTypes.reduce((a, [, s]) => a + s.length, 0);
    stats.subTypes += propTypes.length;
    desc = buildDescription(name, props, propTypes);
  } else if (docsOnly[name]) {
    stats.docsOnly++;
    const d = docsOnly[name];
    const props = [...d.properties].sort(byName);
    const propTypes = Object.entries(d.propertyTypes)
      .map(([short, sub]) => [short, [...sub].sort(byName)])
      .sort(byName);
    stats.entries += props.length + propTypes.reduce((a, [, s]) => a + s.length, 0);
    stats.subTypes += propTypes.length;
    desc = buildDescription(name, props, propTypes);
  } else {
    throw new Error(`item in neither spec nor docsOnly: ${name}`);
  }
  if (desc === null) {
    stats.zeroKept++;
    return it; // プロパティ 0 件：現行の標準文を維持
  }
  return { ...it, description: desc };
});
console.log("stats:", JSON.stringify(stats));

// --- パート分割（現行の順序のまま、1ファイル上限 470,000 バイト） -----------
const CAP = 470000;
const EMPTY_BYTES = Buffer.byteLength(serializePart([]));
const blockOf = (it) => {
  const s = JSON.stringify([it], null, 1);
  return s.slice(2, s.length - 2); // 外側の "[\n" と "\n]" を除いた項目ブロック
};
const chunks = [];
let cur = [];
let curBytes = EMPTY_BYTES;
for (const it of newItems) {
  const b = Buffer.byteLength(blockOf(it)) + 2; // ",\n" 区切り相当
  if (cur.length > 0 && curBytes + b > CAP) {
    chunks.push(cur);
    cur = [];
    curBytes = EMPTY_BYTES;
  }
  cur.push(it);
  curBytes += b;
}
if (cur.length) chunks.push(cur);
console.log("parts:", chunks.map((c) => c.length).join("/"), "items");

const newPartNames = chunks.map((_, i) => `reference-advanced-part${i + 1}.js`);
chunks.forEach((chunk, i) => {
  const text = serializePart(chunk);
  const bytes = Buffer.byteLength(text);
  if (bytes > CAP) throw new Error(`part ${i + 1} exceeds cap: ${bytes}`);
  fs.writeFileSync(path.join(dir, newPartNames[i]), text);
  console.log(`wrote ${newPartNames[i]}: ${chunk.length} items, ${bytes} bytes`);
});
// 旧パートが余る場合は削除（今回は増える見込みだが安全のため）
for (const f of partFiles)
  if (!newPartNames.includes(f)) fs.unlinkSync(path.join(dir, f));

// --- 集約ファイルと manifest の追随 ------------------------------------------
const agg =
  HEADER +
  newPartNames
    .map((f, i) => `import { referenceAdvanced as part${i + 1} } from "./${f}";`)
    .join("\n") +
  "\n\nexport const referenceAdvanced = [\n" +
  newPartNames.map((_, i) => `  ...part${i + 1}`).join(",\n") +
  "\n];\n";
fs.writeFileSync(path.join(dir, "reference-advanced.js"), agg);

const manifestPath = path.join(dir, "advanced-manifest.js");
let manifestText = fs.readFileSync(manifestPath, "utf8");
manifestText = manifestText.replace(
  /\/\/ 高度モード B8：CloudFormation 高度差分（公式ドキュメント掲載 1,798 種別、\n\/\/ 主要プロパティは公式 Resource Specification JSON 272\.0\.0 で照合）。/,
  HEADER.trimEnd(),
);
const partsLiteral =
  "[\n" +
  newPartNames.map((f) => `  "${f}"`).join(",\n") +
  "\n ]";
manifestText = manifestText.replace(
  /"referenceParts": \[[^\]]*\]/,
  `"referenceParts": ${partsLiteral}`,
);
if (!manifestText.includes(newPartNames[newPartNames.length - 1]))
  throw new Error("manifest referenceParts replacement failed");
fs.writeFileSync(manifestPath, manifestText);
console.log("aggregator + manifest updated:", newPartNames.join(", "));
