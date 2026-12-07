// 拡張 E8：CloudFormation リファレンスのプロパティ詳細の完全化の固定テスト。
// 仕様 JSON そのものはリポジトリ外（証拠保管）ため、ここでは生成済みデータの
// 形式不変条件（件数の自己整合・辞書順・契約キー）と、仕様 272.0.0 から採取した
// 代表値（スポット値・総列挙数 44,055）を固定する。全件照合は
// scratch/e8-verify.py（統合前のブロック検証）で実施済み。
import { test } from "node:test";
import assert from "node:assert/strict";
import { referenceAdvanced } from "../js/types/cloudformation/reference-advanced.js";

const KEYS = [
  "name",
  "category",
  "syntax",
  "description",
  "example",
  "caution",
  "status",
  "returns",
  "source",
];
const byName = new Map(referenceAdvanced.map((i) => [i.name, i]));

// description を「全プロパティ」部と「サブプロパティ」部へ分解する。
// 戻り値：{ main: [[名前, 必須か, 型]...], segments: Map<型名, [...]>, total }
function parseEnumeration(item) {
  const d = item.description;
  const prefix = `${item.name} を作成するリソースタイプです。`;
  assert.ok(d.startsWith(prefix), `${item.name}: 冒頭文が不正`);
  let rest = d.slice(prefix.length);
  const out = { main: [], segments: new Map(), total: 0 };
  const entry = (s) => {
    const m = s.match(/^(.+?)（(必須・)?(.+?)）$/);
    assert.ok(m, `${item.name}: 列挙項目の形式が不正: ${s}`);
    return [m[1], Boolean(m[2]), m[3]];
  };
  const main = rest.match(/^全プロパティ（全(\d+)件）：([^。]*)。/);
  assert.ok(main, `${item.name}: 全プロパティ部が無い`);
  out.main = main[2].split("、").map(entry);
  assert.equal(out.main.length, Number(main[1]), `${item.name}: 全プロパティ件数`);
  out.total += out.main.length;
  rest = rest.slice(main[0].length);
  while (rest.length) {
    let m = rest.match(/^([^。]+?)型のサブプロパティ（全(\d+)件）：([^。]*)。/);
    if (m) {
      const sub = m[3].split("、").map(entry);
      assert.equal(sub.length, Number(m[2]), `${item.name}/${m[1]}: 件数`);
      out.segments.set(m[1], sub);
      out.total += sub.length;
      rest = rest.slice(m[0].length);
      continue;
    }
    m = rest.match(/^([^。]+?)型のサブプロパティ（全0件）。/);
    assert.ok(m, `${item.name}: サブプロパティ部の形式が不正: ${rest.slice(0, 60)}`);
    out.segments.set(m[1], []);
    rest = rest.slice(m[0].length);
  }
  return out;
}

test("E8: 1,798 件・全件 supported・契約キーは 9 個のみ", () => {
  assert.equal(referenceAdvanced.length, 1798);
  for (const item of referenceAdvanced) {
    assert.deepEqual(Object.keys(item), KEYS, item.name);
    assert.equal(item.status, "supported", item.name);
  }
});

test("E8: 全項目の列挙が自己整合（件数・辞書順）で、総列挙数は 44,055", () => {
  let grand = 0;
  for (const item of referenceAdvanced) {
    if (item.description.endsWith("このリソースタイプにはプロパティがありません。")) {
      continue; // プロパティ 0 件の 4 件は標準文を維持
    }
    const { main, segments, total } = parseEnumeration(item);
    const names = main.map((e) => e[0]);
    assert.deepEqual(names, [...names].sort(), `${item.name}: 直下プロパティが辞書順でない`);
    const segNames = [...segments.keys()];
    assert.deepEqual(segNames, [...segNames].sort(), `${item.name}: 型が辞書順でない`);
    for (const [t, sub] of segments) {
      const sn = sub.map((e) => e[0]);
      assert.deepEqual(sn, [...sn].sort(), `${item.name}/${t}: サブプロパティが辞書順でない`);
    }
    grand += total;
  }
  // 修正バッチ47で追随：収束R5 XFUNC D-5 が公式仕様 JSON との全件照合で、
  // 実在しない合体型名 CmafIngestFrameCaptureOutputSettings（1ブロック）を
  // 実在する2型 CmafIngestOutputSettings／FrameCaptureOutputSettings
  // （各 NameModifier 1件）へ分離したため総列挙数は +1 の 44,055 が正。
  // あわせて統合側で両ブロックを辞書順の位置へ並べ替えた。
  // CONV-R6-XFUNC で追随：AppStream の2件（AppBlock／Application）は
  // Tag ブロックの実構造が TagItems 参照（1件）＋TagItems ブロック
  // （2件）であり、各 +1 件のため総列挙数は 44,057 が正（レジストリ
  // スキーマと公式文書で確認）。なお D-5 の合体型名は仕様 v272 には
  // 実在し、v273 で2型へ分離されたものである（来歴の訂正は
  // docs/audit/CONV-R6-XFUNC.md を参照）。
  // CONV-R8-XFUNC-CFN で再訂正：2026-11-22 に一次情報を全て再取得して
  // 照合し直したところ、TagItems という構造は公式仕様 JSON（v272／
  // v273 とも）、一括レジストリスキーマ（1,908 ファイルの全件検索で
  // 出現 0 件）、公式文書（AppBlock ページの構文は "Tags": [ Tag, ... ]）
  // のいずれにも存在しなかった。レジストリスキーマの AppStream Tag
  // 定義は oneOf［{Key・Value とも必須}／{TagKey・TagValue とも必須}］
  // であり、カタログの単一構造表記は正典形の Key・Value（とも必須）
  // が正しい。よって 2 件の Tag ブロックを標準形へ戻し、TagItems
  // ブロックを除去したため、総列挙数は 44,055 が正（CONV-R6 の
  // 追随は誤りだった。詳細は docs/audit/CONV-R8-XFUNC-CFN.md）。
  assert.equal(grand, 44055);
});

test("E8: プロパティ 0 件は 4 件のみで標準文のまま", () => {
  const zero = referenceAdvanced.filter((i) =>
    i.description.endsWith("このリソースタイプにはプロパティがありません。"),
  );
  assert.deepEqual(
    zero.map((i) => i.name).sort(),
    [
      "AWS::ApplicationSignals::Discovery",
      "AWS::CloudFormation::WaitConditionHandle",
      "AWS::DevOpsGuru::LogAnomalyDetectionIntegration",
      "AWS::Route53::DelegationSet",
    ],
  );
});

test("E8: スポット値（仕様 272.0.0 由来）", () => {
  const ec2 = parseEnumeration(byName.get("AWS::EC2::Instance"));
  assert.equal(ec2.main.length, 41);
  assert.ok(ec2.main.some(([n, , t]) => n === "IamInstanceProfile" && t === "String"));
  // 大域プロパティタイプ Tag（Key/Value とも必須・String）が付く
  assert.deepEqual(ec2.segments.get("Tag"), [
    ["Key", true, "String"],
    ["Value", true, "String"],
  ]);
  // 最大項目：QuickSight::Dashboard の総列挙数
  const qs = parseEnumeration(byName.get("AWS::QuickSight::Dashboard"));
  assert.equal(qs.total, 1969);
  // ネストした型のセグメント
  const s3 = parseEnumeration(byName.get("AWS::S3::Bucket"));
  assert.ok(s3.segments.has("VersioningConfiguration"));
  // 空のプロパティタイプは（全0件）として残る
  const dl = parseEnumeration(byName.get("AWS::LakeFormation::DataLakeSettings"));
  assert.deepEqual(dl.segments.get("Admins"), []);
});

test("E8: docsOnly 項目（DeviceFarm::Project）も完全列挙", () => {
  const p = parseEnumeration(byName.get("AWS::DeviceFarm::Project"));
  assert.equal(p.main.length, 4);
  assert.deepEqual(p.segments.get("VpcConfig"), [
    ["SecurityGroupIds", true, "List<String>"],
    ["SubnetIds", true, "List<String>"],
    ["VpcId", true, "String"],
  ]);
  assert.deepEqual(p.segments.get("Tag"), [
    ["Key", true, "String"],
    ["Value", true, "String"],
  ]);
});
