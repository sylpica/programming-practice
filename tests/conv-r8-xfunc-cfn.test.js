/* CONV-R8-XFUNC-CFN（収束判定ラウンド第7試行・CloudFormation 専任レーン）の回帰テスト。
 *
 * 本ラウンドの新規欠陥は1件のみ：AppStream AppBlock／Application の
 * Tag サブブロックが、どの一次情報にも存在しない「TagItems」構造で
 * 記述されていた（CONV-R6-XFUNC の是正で混入）。2026-11-22 に
 * 一次情報を全て再取得して照合し直した結果に基づき標準形へ差し戻した。
 * 証拠:
 * - 公式 Resource Specification JSON は v273.0.0 が最新（同日再取得、
 *   md5 0720c81ea69d8eb404119922d7dd8128）。全文検索で TagItems は
 *   0 件。AppStream の Tags は List<Tag>（汎用 Tag＝Key・Value とも必須）。
 * - 一括レジストリスキーマ（CloudformationSchema.zip、同日再取得・
 *   1,908 ファイル）の全件検索でも TagItems は 0 件。AppStream の
 *   Tag 定義は oneOf［{Key, Value}／{TagKey, TagValue}］（各両方必須）。
 * - 公式文書 aws-resource-appstream-appblock の構文は "Tags": [ Tag, ... ]。
 * あわせて本ラウンドで全数再照合した不変条件を固定する:
 * - Tag ブロックは 1,020 件、必須フラグ分布は 両方必須 894／
 *   Key のみ必須 71／両方任意 55（レジストリスキーマ照合・不一致 0）。
 *   スキーマファイル自体が無い DeviceFarm 6件は照合対象外（観察）。
 * - "TagsItems"（仕様 JSON 由来の正規の型名）セグメントは 20 件あり、
 *   捏造された "TagItems" とは別物として保持されなければならない。
 * - 仕様 JSON に無いカタログのみリソース 12 件は、公式文書ページの
 *   実在を確認済みの家族（DeviceFarm 6／GameLiftStreams 2／
 *   IoTManagedIntegrations 3／SageMaker::ExperimentTrialComponent）。
 */
import test from "node:test";
import assert from "node:assert/strict";
import { referenceAdvanced } from "../js/types/cloudformation/reference-advanced.js";

const byName = new Map(referenceAdvanced.map((i) => [i.name, i]));
const TAG_STD = "Tag型のサブプロパティ（全2件）：Key（必須・String）、Value（必須・String）";
const TAG_BLOCK_RE = /(?<![A-Za-z])Tag型のサブプロパティ（全\d+件）：([^。]*)/;

test("R8-CFN: AppStream 2件の Tag は標準形で、TagItems 構造はカタログ全体に存在しない", () => {
  for (const n of ["AWS::AppStream::AppBlock", "AWS::AppStream::Application"]) {
    const item = byName.get(n);
    assert.ok(item, n);
    assert.ok((item.description || "").includes(TAG_STD), n);
    assert.ok(!(item.description || "").includes("TagItems"), n);
  }
  for (const item of referenceAdvanced) {
    assert.ok(!(item.description || "").includes("TagItems"), item.name);
    assert.ok(!(item.description || "").includes("TagItems型"), item.name);
  }
});

test("R8-CFN: Tag ブロックは 1,020 件・必須フラグ分布が照合済みの分布と一致", () => {
  let std = 0, keyOnly = 0, bothOpt = 0, other = 0;
  for (const item of referenceAdvanced) {
    const m = TAG_BLOCK_RE.exec(item.description || "");
    if (!m) continue;
    const body = m[1];
    if (body === "Key（必須・String）、Value（必須・String）") std++;
    else if (body === "Key（必須・String）、Value（String）") keyOnly++;
    else if (body === "Key（String）、Value（String）") bothOpt++;
    else other++;
  }
  assert.equal(std + keyOnly + bothOpt + other, 1020);
  assert.equal(std, 894);
  assert.equal(keyOnly, 71);
  assert.equal(bothOpt, 55);
  assert.equal(other, 0);
});

test("R8-CFN: 正規の TagsItems セグメント 20 件は保持される（TagItems とは別物）", () => {
  let count = 0;
  for (const item of referenceAdvanced) {
    if ((item.description || "").includes("TagsItems型のサブプロパティ")) count++;
  }
  assert.equal(count, 20);
});

test("R8-CFN: カタログのみリソース 12 件（文書実在確認済み家族）が喪失していない", () => {
  const only = [
    "AWS::DeviceFarm::DevicePool", "AWS::DeviceFarm::InstanceProfile",
    "AWS::DeviceFarm::NetworkProfile", "AWS::DeviceFarm::Project",
    "AWS::DeviceFarm::TestGridProject", "AWS::DeviceFarm::VPCEConfiguration",
    "AWS::GameLiftStreams::Application", "AWS::GameLiftStreams::StreamGroup",
    "AWS::IoTManagedIntegrations::CredentialLocker",
    "AWS::IoTManagedIntegrations::ManagedThing",
    "AWS::IoTManagedIntegrations::ProvisioningProfile",
    "AWS::SageMaker::ExperimentTrialComponent",
  ];
  assert.equal(referenceAdvanced.length, 1798);
  for (const n of only) assert.ok(byName.has(n), n);
});
