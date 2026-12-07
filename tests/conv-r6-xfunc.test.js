/* CONV-R6-XFUNC（収束判定ラウンド第5試行 XFUNC レーン）の回帰テスト。
 *
 * 是正対象:
 * 1. CloudFormation の Tag サブブロックが全リソース一律に
 *    「Key（必須・String）、Value（必須・String）」とテンプレート化され、
 *    128 ブロックで必須フラグ（AppStream 2件は構造そのもの）を過大に
 *    主張していた。公式仕様 JSON は Tag 型を定義しない（既知の欠落）ため、
 *    一括レジストリスキーマ（CloudformationSchema.zip）をオラクルに
 *    全 1,020 ブロックを照合し、文書スポットチェック 5/5 一致で裏付けた。
 *    - Value が任意の 71 件 → Value（String）
 *    - Key・Value とも任意の 55 件 → Key（String）、Value（String）
 *    - AppStream AppBlock／Application は Tag = { TagItems } 参照が実構造
 *      → Tag ブロックを TagItems（TagItems）1件に改め、TagItems ブロック
 *      （Key・Value とも必須）を追加。総列挙数は 44,055 → 44,057
 *      （E8 テスト側で追随済み）。
 *      【CONV-R8-XFUNC-CFN で訂正】この TagItems 構造は誤りだった。
 *      2026-11-22 の一次情報再取得（公式仕様 JSON v272／v273、一括
 *      レジストリスキーマ 1,908 ファイル全件、公式文書 AppBlock
 *      ページ）では TagItems はどこにも存在せず、AppStream の Tag は
 *      Key・Value（とも必須）が正。2件は標準形へ差し戻し済みで、
 *      下記の AppStream テストは訂正後の形を固定する。総列挙数は
 *      44,055 へ戻した（E8 テスト側で再追随済み）。
 *    スキーマに Tag 定義が無い DeviceFarm 6件は標準形のまま（Project は
 *    公式文書で両方必須を確認済み。他5件は未検証の観察として報告書に記録）。
 * 2. Power Fx で単一列テーブルのスカラー行が、rowEval の外では Value 列
 *    レコードとして扱われていなかった（CONV-R5-XFUNC D-2 と同根の未踏査面）。
 *    - First／Last／Index の戻り値が素のスカラーで .Value が
 *      「プロパティがありません」になった
 *    - LookUp の戻り値と絞り込み式（第3引数）のスコープで Value が壊れた
 *    - Remove／Update／UpdateIf が単一列コレクションに無言で何もしなかった
 *    - ColumnNames が単一列テーブルに空を返した
 *    - DropColumns／RenameColumns が Value 列を認識しなかった
 *    rowEval と同じ正規化（スカラー行 → {Value: 行}）を各消費点へ適用した。
 */
import test from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import { loadAdvanced } from "../js/core/advanced-loader.js";
import { mergeCatalog } from "../js/core/catalog.js";
import { referenceAdvanced as cfnReference } from "../js/types/cloudformation/reference-advanced.js";

async function activate(id) {
  const definition = getDefinition(id);
  const loaded = await loadAdvanced(definition);
  const merged = mergeCatalog(
    { reference: definition.reference, templates: definition.templates, glossary: definition.glossary || [] },
    loaded,
  );
  definition.__catalogReference = merged.reference;
  const engineModule = loaded.engineModule;
  if (engineModule && typeof engineModule.applyAdvancedEngine === "function") {
    const hooked = engineModule.applyAdvancedEngine(definition, merged);
    if (hooked && hooked !== definition) {
      if (typeof hooked.scan === "function") definition.scan = hooked.scan;
      if (typeof hooked.simulate === "function") definition.simulate = hooked.simulate;
    }
  }
  return { definition, merged };
}

// ---------- CloudFormation Tag 家族 ----------

const TAG_STD = "Tag型のサブプロパティ（全2件）：Key（必須・String）、Value（必須・String）";
const TAG_VALUE_OPTIONAL = "Tag型のサブプロパティ（全2件）：Key（必須・String）、Value（String）";
const TAG_BOTH_OPTIONAL = "Tag型のサブプロパティ（全2件）：Key（String）、Value（String）";
// CONV-R8-XFUNC-CFN 訂正：かつてここにあった TAG_APPSTREAM／
// TAG_ITEMS_BLOCK（TagItems 構造のピン）は、一次情報の再取得で
// 実在しない構造だったと判明したため撤去した。AppStream 2件の
// Tag ブロックは標準形 TAG_STD でなければならない。

// レジストリスキーマ照合（CONV-R6-XFUNC）で Value が任意と確定した 71 件
const VALUE_OPTIONAL = ["AWS::ACMPCA::CertificateAuthority", "AWS::AccessAnalyzer::Analyzer", "AWS::AppStream::Fleet", "AWS::CloudFront::AnycastIpList", "AWS::EC2::NetworkInsightsAccessScope", "AWS::EC2::NetworkInsightsAccessScopeAnalysis", "AWS::EC2::NetworkInsightsAnalysis", "AWS::EC2::NetworkInsightsPath", "AWS::EC2::PrefixList", "AWS::ECS::Daemon", "AWS::ECS::Gateway", "AWS::ElastiCache::GlobalReplicationGroup", "AWS::ElastiCache::ServerlessCache", "AWS::ElastiCache::User", "AWS::ElastiCache::UserGroup", "AWS::ElasticLoadBalancingV2::LoadBalancer", "AWS::Glue::Integration", "AWS::Glue::IntegrationResourceProperty", "AWS::KinesisFirehose::DeliveryStream", "AWS::Lambda::CapacityProvider", "AWS::Lambda::CodeSigningConfig", "AWS::Lambda::EventSourceMapping", "AWS::Lambda::Function", "AWS::Lambda::MicrovmImage", "AWS::Lambda::NetworkConnector", "AWS::Lightsail::Bucket", "AWS::Lightsail::Certificate", "AWS::Lightsail::Container", "AWS::Lightsail::Database", "AWS::Lightsail::DatabaseSnapshot", "AWS::Lightsail::Disk", "AWS::Lightsail::DiskSnapshot", "AWS::Lightsail::Distribution", "AWS::Lightsail::Domain", "AWS::Lightsail::Instance", "AWS::Lightsail::InstanceSnapshot", "AWS::Lightsail::LoadBalancer", "AWS::MemoryDB::ACL", "AWS::MemoryDB::User", "AWS::Neptune::DBCluster", "AWS::Neptune::GlobalCluster", "AWS::NeptuneGraph::Graph", "AWS::ODB::CloudAutonomousVmCluster", "AWS::ODB::CloudExadataInfrastructure", "AWS::ODB::CloudVmCluster", "AWS::ODB::OdbNetwork", "AWS::ODB::OdbPeeringConnection", "AWS::RDS::CustomDBEngineVersion", "AWS::RDS::DBCluster", "AWS::RDS::DBClusterParameterGroup", "AWS::RDS::DBInstance", "AWS::RDS::DBParameterGroup", "AWS::RDS::DBProxyTargetGroup", "AWS::RDS::DBShardGroup", "AWS::RDS::DBSubnetGroup", "AWS::RDS::EventSubscription", "AWS::RDS::GlobalCluster", "AWS::RDS::Integration", "AWS::RDS::OptionGroup", "AWS::RTBFabric::InboundExternalLink", "AWS::RTBFabric::Link", "AWS::RTBFabric::LinkRoutingRule", "AWS::RTBFabric::OutboundExternalLink", "AWS::RTBFabric::RequesterGateway", "AWS::RTBFabric::ResponderGateway", "AWS::Redshift::Integration", "AWS::Timestream::InfluxDBCluster", "AWS::Timestream::InfluxDBInstance", "AWS::VpcLattice::DomainVerification", "AWS::VpcLattice::ResourceConfiguration", "AWS::VpcLattice::ResourceGateway"];
// Key・Value とも任意と確定した 55 件
const BOTH_OPTIONAL = ["AWS::ApiGateway::DomainName", "AWS::ApiGateway::DomainNameV2", "AWS::AppConfig::Deployment", "AWS::AppConfig::DeploymentStrategy", "AWS::AppRunner::AutoScalingConfiguration", "AWS::AppRunner::ObservabilityConfiguration", "AWS::AppRunner::Service", "AWS::AppRunner::VpcConnector", "AWS::AppRunner::VpcIngressConnection", "AWS::Backup::Framework", "AWS::Backup::ReportPlan", "AWS::ControlTower::EnabledBaseline", "AWS::ControlTower::LandingZone", "AWS::Detective::Graph", "AWS::EC2::CarrierGateway", "AWS::EC2::LocalGatewayRouteTable", "AWS::EC2::LocalGatewayRouteTableVPCAssociation", "AWS::EC2::LocalGatewayRouteTableVirtualInterfaceGroupAssociation", "AWS::EC2::LocalGatewayVirtualInterface", "AWS::EC2::LocalGatewayVirtualInterfaceGroup", "AWS::EC2::TransitGatewayConnect", "AWS::EC2::TransitGatewayConnectPeer", "AWS::EC2::TransitGatewayMulticastDomain", "AWS::EC2::TransitGatewayPeeringAttachment", "AWS::ECS::CapacityProvider", "AWS::ECS::Cluster", "AWS::ECS::DaemonTaskDefinition", "AWS::ECS::Service", "AWS::ECS::TaskDefinition", "AWS::ECS::TaskSet", "AWS::Events::Rule", "AWS::GameLift::GameServerGroup", "AWS::GroundStation::Config", "AWS::InternetMonitor::Monitor", "AWS::IoTWireless::Destination", "AWS::IoTWireless::DeviceProfile", "AWS::IoTWireless::FuotaTask", "AWS::IoTWireless::MulticastGroup", "AWS::IoTWireless::PartnerAccount", "AWS::IoTWireless::ServiceProfile", "AWS::IoTWireless::TaskDefinition", "AWS::IoTWireless::WirelessDevice", "AWS::IoTWireless::WirelessGateway", "AWS::MediaPackageV2::Channel", "AWS::MediaPackageV2::ChannelGroup", "AWS::MediaPackageV2::OriginEndpoint", "AWS::ResourceGroups::Group", "AWS::SSM::Document", "AWS::Signer::SigningProfile", "AWS::Timestream::Database", "AWS::Timestream::Table", "AWS::WAFv2::IPSet", "AWS::WAFv2::RegexPatternSet", "AWS::WAFv2::RuleGroup", "AWS::WAFv2::WebACL"];
const TAG_BLOCK_RE = /(?<![A-Za-z])Tag型のサブプロパティ（全\d+件）：[^。]*/;
function tagBlockOf(item) {
  const m = TAG_BLOCK_RE.exec(item.description || "");
  return m ? m[0] : null;
}

test("CFN Tag: 例外表の 126 件はスキーマどおりの必須フラグで、陳腐化した例外が無い", () => {
  const byName = new Map(cfnReference.map((i) => [i.name, i]));
  for (const n of VALUE_OPTIONAL) assert.equal(tagBlockOf(byName.get(n)), TAG_VALUE_OPTIONAL, n);
  for (const n of BOTH_OPTIONAL) assert.equal(tagBlockOf(byName.get(n)), TAG_BOTH_OPTIONAL, n);
  // 例外表に無い Tag ブロックは全て標準形（両方必須）でなければならない
  const exceptions = new Set([...VALUE_OPTIONAL, ...BOTH_OPTIONAL]);
  let tagBlocks = 0;
  for (const item of cfnReference) {
    const b = tagBlockOf(item);
    if (!b) continue;
    tagBlocks++;
    if (exceptions.has(item.name)) continue;
    assert.equal(b, TAG_STD, item.name);
  }
  assert.equal(tagBlocks, 1020);
});

test("CFN Tag: AppStream 2件は標準形（Key・Value とも必須）で TagItems 構造は無い（CONV-R8 訂正）", () => {
  // 証拠（2026-11-22 再取得）：公式仕様 JSON v273 の全文検索で
  // TagItems は 0 件、レジストリスキーマ 1,908 ファイルでも 0 件、
  // 公式文書 AppBlock ページの構文は "Tags": [ Tag, ... ]。
  // レジストリの Tag 定義は oneOf［{Key, Value}／{TagKey, TagValue}］
  // （いずれも両方必須）であり、正典形は Key・Value。
  const byName = new Map(cfnReference.map((i) => [i.name, i]));
  for (const n of ["AWS::AppStream::AppBlock", "AWS::AppStream::Application"]) {
    const item = byName.get(n);
    assert.equal(tagBlockOf(item), TAG_STD, n);
    assert.ok(!(item.description || "").includes("TagItems"), n);
  }
});

test("CFN MediaLive (D-5 保持): 合体名は無く、2型は NameModifier のみで分離されている", () => {
  const byName = new Map(cfnReference.map((i) => [i.name, i]));
  const ch = byName.get("AWS::MediaLive::Channel");
  assert.ok(ch);
  assert.ok(!(ch.description || "").includes("CmafIngestFrameCaptureOutputSettings"));
  assert.ok((ch.description || "").includes("CmafIngestOutputSettings型のサブプロパティ（全1件）：NameModifier（String）"));
  assert.ok((ch.description || "").includes("FrameCaptureOutputSettings型のサブプロパティ（全1件）：NameModifier（String）"));
});

// ---------- Power Fx スカラー行のレコード正規化 (D-6) ----------

async function fxValue(d, expr) {
  const r = await d.simulate("Set(__r, " + expr + ")", structuredClone(d.model.defaults));
  assert.ok(!r.error, JSON.stringify(r.error));
  assert.ok(!r.paths[0].error, JSON.stringify(r.paths[0].error));
  return r.paths[0].model.variables.__r;
}
async function fxRun(d, code) {
  const r = await d.simulate(code, structuredClone(d.model.defaults));
  assert.ok(!r.error, JSON.stringify(r.error));
  assert.ok(!r.paths[0].error, JSON.stringify(r.paths[0].error));
  return r.paths[0].model.variables.__r;
}

test("Power Fx: First／Last／Index は単一列テーブルの行をレコードで返す", async () => {
  const { definition: d } = await activate("powerapps");
  assert.deepEqual(await fxValue(d, "First([10, 20, 30])"), { Value: 10 });
  assert.equal(await fxValue(d, "First([10, 20, 30]).Value"), 10);
  assert.equal(await fxValue(d, "Last([10, 20, 30]).Value"), 30);
  assert.equal(await fxValue(d, "Index([10, 20, 30], 2).Value"), 20);
  assert.equal(await fxValue(d, "First(Filter([1, 2, 3], Value > 1)).Value"), 2);
  assert.equal(await fxValue(d, "First(Sort([3, 1, 2], Value)).Value"), 1);
  // レコード行は従来どおり素通し
  assert.equal(await fxValue(d, "First(Table({a: 1}, {a: 2})).a"), 1);
  assert.equal(await fxValue(d, "First(Table({Value: 1}, {Value: 2})).Value"), 1);
});

test("Power Fx: LookUp はレコードを返し、絞り込み式でも Value が使える", async () => {
  const { definition: d } = await activate("powerapps");
  assert.deepEqual(await fxValue(d, "LookUp([1, 2, 3], Value > 1)"), { Value: 2 });
  assert.equal(await fxValue(d, "LookUp([1, 2, 3], Value > 1).Value"), 2);
  assert.equal(await fxValue(d, "LookUp([1, 2, 3], Value > 1, Value * 10)"), 20);
  assert.equal(await fxValue(d, "LookUp(Table({v: 1}, {v: 2}), v > 1).v"), 2);
});

test("Power Fx: Remove／Update／UpdateIf は単一列コレクションにも作用する", async () => {
  const { definition: d } = await activate("powerapps");
  assert.equal(
    await fxRun(d, 'ClearCollect(C, [1, 2, 3]); Remove(C, First(C)); Set(__r, CountRows(C))'),
    2,
  );
  assert.equal(
    await fxRun(d, 'ClearCollect(C, [1, 2, 3]); Remove(C, {Value: 2}); Set(__r, Concat(C, Text(Value) & ","))'),
    "1,3,",
  );
  assert.equal(
    await fxRun(d, 'ClearCollect(C, [1, 2, 3]); Update(C, First(C), {Value: 9}); Set(__r, Concat(C, Text(Value) & ","))'),
    "9,2,3,",
  );
  assert.equal(
    await fxRun(d, 'ClearCollect(C, [1, 2, 3]); UpdateIf(C, Value > 1, {Value: 0}); Set(__r, Concat(C, Text(Value) & ","))'),
    "1,0,0,",
  );
  // レコード行コレクションの従来動作も保持
  assert.equal(
    await fxRun(d, 'ClearCollect(C, Table({v: 1}, {v: 2})); Update(C, First(C), {v: 9}); Set(__r, Concat(C, Text(v) & ","))'),
    "9,2,",
  );
});

test("Power Fx: ColumnNames／DropColumns／RenameColumns は Value 列を認識する", async () => {
  const { definition: d } = await activate("powerapps");
  assert.deepEqual(await fxValue(d, "ColumnNames([1, 2, 3])"), [{ Value: "Value" }]);
  assert.deepEqual(await fxValue(d, "ColumnNames(Table({a: 1}, {a: 2}))"), [{ Value: "a" }]);
  assert.deepEqual(await fxValue(d, "ColumnNames(Table({a: 1}, {b: 2}))"), [{ Value: "a" }, { Value: "b" }]);
  assert.deepEqual(await fxValue(d, 'DropColumns([1, 2, 3], "Value")'), [{}, {}, {}]);
  assert.equal(await fxValue(d, 'First(RenameColumns([1, 2, 3], "Value", "V")).V'), 1);
});

// ---------- 保持ピン（本ラウンドで再確認した裁定済み挙動） ----------

test("WDL: contains は大小区別、startsWith／indexOf は大小不区別（Learn の非対称仕様）", async () => {
  const { definition: d } = await activate("powerautomatecloud");
  const value = async (code) => {
    const r = await d.simulate(code, structuredClone(d.model.defaults));
    assert.ok(!r.error, JSON.stringify(r.error));
    assert.ok(!r.paths[0].error, JSON.stringify(r.paths[0].error));
    return r.paths[0].vars["結果"];
  };
  assert.equal(await value("contains('hello', 'ELL')"), false);
  assert.equal(await value("startsWith('hello', 'HE')"), true);
  assert.equal(await value("endsWith('hello', 'LO')"), true);
  assert.equal(await value("indexOf('hello', 'ELL')"), 1);
});

test("Power Fx: DateAdd の単位は文字列指定で月末クランプ（項目文面の宣言どおり）", async () => {
  const { definition: d } = await activate("powerapps");
  assert.equal(await fxValue(d, 'DateAdd(Date(2024, 1, 31), 1, "Months")'), "2024-02-29");
  assert.equal(await fxValue(d, 'DateDiff(Date(2024, 1, 1), Date(2024, 1, 11), "Days")'), 10);
});
