import { LIMITS, formatValue, refsInTrace } from "./core/contract.js";
import {
  definitions,
  advancedOnlyDefinitions,
  getDefinition,
} from "./types/registry.js";
import {
  LAYOUT_PRESETS,
  getLayoutSettings,
  setLayoutSettings,
} from "./core/layout.js";
import {
  itemStatus,
  statusInfo,
  countByStatus,
  mergeCatalog,
} from "./core/catalog.js";
import { referenceLevel, countByLevel } from "./core/ref-levels.js";
import { drawChart } from "./core/chart-render.js";
import { loadAdvanced } from "./core/advanced-loader.js";
let active = getDefinition("vba"),
  templates = active.templates,
  reference = active.reference,
  glossary = active.glossary || [];
// バッチ52: 簡易／高度モードは廃止し単一モード化した（ユーザー決定
// 2026-11-22）。中身は従来の高度モードの全範囲で、カタログは常に
// loadAdvanced＋mergeCatalog で再構築する。旧モードの保存キー
// （programming-practice-mode-v1）はもう読まないため、利用者の
// ブラウザに値が残っていても影響しない（どの値でも壊れない）。
let catalogGeneration = 0,
  // 直近の高度データ読み込みで failed があったか（coverageNote の末尾注記用）。
  catalogFailed = false;
// 収録範囲の開示文。常時表示し、高度データの一部が読み込めなかった
// 場合だけ末尾に注記を付ける。
const COVERAGE_NOTE =
  "広い範囲を収録しています。種類によって収録範囲を限定しているものがあります（Power Automate（デスクトップ）は基礎の15件のまま、C# は代表的な項目のみ）。項目ごとに「対応／未対応／未検証」を表示します。リファレンスは重要度レベル（レベル1＝基礎、レベル2＝主要、レベル3＝その他）で絞り込めます。";
let drafts = {},
  editorPlugin = null,
  storageBlocked = false,
  // R7-50: 起動時に部分的な型破損を検出して原文退避＋整復した場合の通知フラグ。
  recoveredDraftNotice = false,
  // S-N2: 保全書き込みに失敗した原文。save() のたびに再試行し、
  // 全て成功するまで破損データを上書きしない（保全設計は維持する）。
  pendingRecoveries = [];
try {
  let raw = localStorage.getItem("programming-practice-v3");
  if (raw) {
    try {
      let saved = JSON.parse(raw);
      if (
        !saved ||
        typeof saved !== "object" ||
        !saved.drafts ||
        Array.isArray(saved.drafts) ||
        typeof saved.drafts !== "object"
      )
        throw Error("保存形式が不正です");
      // R7-50: 下書き項目単位で型検証する。部分的に壊れた下書き（code が
      // 文字列でない等）は、原文を recovery へ退避し、壊れた項目だけを
      // 取り除いてから使う（原文を残さず自動上書きしない）。
      let sanitized = sanitizeDrafts(saved.drafts);
      drafts = sanitized.drafts;
      if (sanitized.invalid) {
        recoveredDraftNotice = true;
        try {
          localStorage.setItem("programming-practice-recovery-v3", raw);
        } catch {
          storageBlocked = true;
          pendingRecoveries = [
            ...pendingRecoveries,
            { key: "programming-practice-recovery-v3", raw },
          ];
        }
      }
      active = getDefinition(saved.active);
    } catch {
      // CONV-R2-STORAGE (F11): 保存データ全体が読めない場合も、部分破損と
      // 同じく原文を退避したうえで通知する。従来はこの経路だけ通知フラグが
      // 立たず、下書きが無言で空になっていた（CLAUDE-R1 F11 の是正）。
      // 退避の成否にかかわらずフラグを立てるのは部分破損経路と同じ作法で、
      // 退避に失敗した場合は pendingRecoveries が原文を保全し続ける。
      recoveredDraftNotice = true;
      try {
        localStorage.setItem("programming-practice-recovery-v3", raw);
      } catch {
        storageBlocked = true;
        pendingRecoveries.push({
          key: "programming-practice-recovery-v3",
          raw,
        });
      }
    }
  }
} catch {
  storageBlocked = true;
}

if (!Object.keys(drafts).length) {
  try {
    let raw = localStorage.getItem("macro-practice-v2");
    // R22-N27: 構文的に壊れた JSON でも原文を recovery へ保全する。
    // 判定は純関数 parseLegacyV2 に寄せ、パース失敗をここで握り潰さない。
    let migrated = parseLegacyV2(raw);
    if (migrated.kind === "drafts") {
      // R7-50: v2 移行分も v3 と同じ項目単位の型検証を通す。
      let sanitized = sanitizeDrafts(migrated.drafts);
      drafts = sanitized.drafts;
      if (sanitized.invalid) {
        recoveredDraftNotice = true;
        try {
          localStorage.setItem("programming-practice-recovery-v2", raw);
        } catch {
          storageBlocked = true;
          pendingRecoveries = [
            ...pendingRecoveries,
            // バッチ53（ST-03）: parseLegacyV2 の kind:"drafts" 戻り値には
            // raw が含まれない。存在しない migrated.raw（undefined）を
            // 積むと再試行時に文字列 "undefined" が退避先へ書かれてしまう
            // ため、原文はローカル変数 raw を使う。
            { key: "programming-practice-recovery-v2", raw },
          ];
        }
      }
      active = getDefinition(migrated.active);
    } else if (migrated.kind === "recovery") {
      // CONV-R2-STORAGE (F11): v2 全体が読めない場合も、原文退避だけで
      // 終わらせず通知する（v3 全体破損の経路と同じ是正）。
      recoveredDraftNotice = true;
      try {
        localStorage.setItem("programming-practice-recovery-v2", migrated.raw);
      } catch {
        storageBlocked = true;
        pendingRecoveries.push({
          key: "programming-practice-recovery-v2",
          raw: migrated.raw,
        });
      }
    }
  } catch {}
}
if (!drafts.vba) {
  try {
    // S-N3: v1 分岐も v2/v3 と同等に形状検証する。文字列・配列などを
    // 無検証で取り込むと数字キーとして下書きへ混入・永続化するため、
    // 判定は純関数 parseLegacyV1 に寄せる。
    let migrated = parseLegacyV1(localStorage.getItem("vba-practice-v1"));
    if (migrated.kind === "draft") {
      // R7-50: v1 移行分も項目単位の型検証を通す。
      let sanitized = sanitizeDrafts({ vba: migrated.draft });
      if (sanitized.drafts.vba) drafts.vba = sanitized.drafts.vba;
      if (sanitized.invalid) recoveredDraftNotice = true;
    }
  } catch {}
}
// RG-86: 起動時点の下書きスナップショット。save() はこれを基準に
// 「このタブが変更した種類」だけを自分の版で確定し、未変更の種類は
// 保存済み（他タブが書いた）版を採用する。複数タブで開いても、他タブの
// 下書きが丸ごと上書きで無言消失しないようにするための基準点。
let baseDrafts = structuredClone(drafts);
import { decodeFile, MAX_FILE_BYTES } from "./import.js";
const $ = (id) => document.getElementById(id);
const el = (tag, text, cls) => {
  let n = document.createElement(tag);
  if (text !== undefined) n.textContent = text;
  if (cls) n.className = cls;
  return n;
};
let result = null,
  paths = [],
  current = 0,
  templateId = "",
  // RG-57: 下書きの由来テンプレート。編集で templateId が "" に切り離されても
  // draftKey は由来を保持し、下書きをテンプレート別に振り分ける。
  draftKey = "",
  // R22-N25: 利用者が明示的にテンプレートを選んだ直後の changed() では
  // 選択表示と解説を切り離さないための一回限りの保持フラグ。
  // loadTemplate が立て、changed() が消費する。その後の追加編集では
  // フラグがないため従来どおり「なし」へ切り離される。
  preserveTemplateSelection = false,
  // バッチ53（ST-04）: 記録されたテンプレート選択が基礎カタログに無い
  // （高度カタログ由来）場合の復元待ち ID。switchType が基礎一覧だけで
  // 早計に "" へ潰さず保持し、applyCatalog で合成済み一覧と照合して
  // 復元する。save() はこの ID を記録として書き続け、消去しない。
  pendingTemplateId = "",
  // バッチ53（ST-07）: loadTemplate が切り替え先スロット自身の pathId を
  // 一度だけ save() へ渡すための受け渡し。前スロットの pathId を新しい
  // スロットへ引き継がない（未訪問スロットは undefined＝復元なし）。
  pathIdOverrideArmed = false,
  pathIdOverride = undefined,
  timer,
  worker,
  // FIX-PYTHON-FLOW: Worker の再利用キー（種類）と実行中フラグ。
  // キーが同じ間は Worker を作り直さず、高度エンジンの有効化（読み込み）
  // を Worker 内に残す。実行中の再実行だけは従来どおり作り直して打ち切る。
  workerKey = null,
  workerBusy = false,
  request = 0,
  watchdog;
function getModel() {
  if (active.model.kind !== "sheet") {
    try {
      return JSON.parse($("modelJson").value);
    } catch {
      throw Error("モデル状態のJSONが不正です");
    }
  }
  let model = {};
  for (let input of $("sheet").querySelectorAll("input")) {
    let t = input.value;
    if (t === "?")
      model[input.dataset.cell] = {
        kind: "unknown",
        source: `モデルシート ${input.dataset.cell} の値による`,
      };
    else if (t === "") model[input.dataset.cell] = { kind: "empty" };
    else if (t.startsWith("'")) model[input.dataset.cell] = t.slice(1);
    else if (/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(t)) {
      // バッチ53（BROWSER#2）: 1e309 等は Number() で Infinity になるが、
      // Excel セル／VBA Double に非有限値は存在しない（上限超過の手入力は
      // 数値にならず文字列として扱われる）。有限でない場合は文字列のまま
      // 保持し、Infinity を Double 値として流入させない。
      const n = Number(t);
      model[input.dataset.cell] = Number.isFinite(n) ? n : t;
    }
    else model[input.dataset.cell] = t;
  }
  return model;
}
function fillSheet(model = active.model.defaults) {
  $("modelTitle").textContent = active.model.title;
  $("modelHint").textContent =
    active.model.hint || "モデルだけを変更します。外部サービスは操作しません。";
  $("sheetWrap").hidden = active.model.kind !== "sheet";
  $("modelJson").hidden = active.model.kind === "sheet";
  if (active.model.kind !== "sheet") {
    $("modelJson").value = JSON.stringify(model, null, 2);
    return;
  }
  $("sheet").replaceChildren();
  for (let row = 1; row <= 5; row++) {
    let tr = el("tr");
    tr.append(el("th", String(row)));
    for (let col of ["A", "B", "C"]) {
      let td = el("td"),
        input = el("input");
      input.dataset.cell = col + row;
      input.setAttribute("aria-label", `セル ${col + row}`);
      input.value = model[col + row] ?? "";
      input.addEventListener("input", changed);
      td.append(input);
      tr.append(td);
    }
    $("sheet").append(tr);
  }
}
function save() {
  let previous = drafts[active.id] || {},
    model = previous.model || active.model.defaults,
    modelText = active.model.kind === "sheet" ? null : $("modelJson").value;
  if (active.model.kind === "sheet")
    model = Object.fromEntries(
      [...$("sheet").querySelectorAll("input")].map((x) => [
        x.dataset.cell,
        x.value,
      ]),
    );
  else {
    try {
      const parsed = JSON.parse(modelText);
      // バッチ53（ST-02）: 数値・配列・真偽値・文字列などプレーンな
      // オブジェクトでない JSON 値はモデルとして永続化しない（sanitize
      // 側は非レコードの model を破損扱いするため、そのまま書くとアプリ
      // 自身が書いたデータを次回保存・リロードで自己破損扱いする）。
      // 原文は modelText に残し、model は直前の正当な値を維持する。
      if (isPlainRecord(parsed) || parsed === null) model = parsed;
    } catch {}
  }
  // RG-86: 保存直前に保存済み下書きを読み直し、他タブの変更とマージする。
  // 読み直しに失敗した場合は従来どおりメモリ内だけで保存する。
  let storedDrafts = null;
  try {
    let read = storedDraftsForSave(
      localStorage.getItem("programming-practice-v3"),
    );
    storedDrafts = read.drafts;
    if (read.corruptRaw !== null) {
      // CONV-R8-STORAGE: 読み直した保存済み下書きに破損があった場合は、
      // 起動時と同じ契約（原文退避＋通知＋保全完了まで上書きしない）で
      // 扱う。従来は整復済みの下書きだけを使ってそのまま上書きしており、
      // 破損した原文が退避も通知もなく消えていた（起動経路では退避＋
      // 通知の対象になる破損と同根の、保存経路の兄弟表面）。保全は
      // S-N2 の pendingRecoveries へ積み、下の storageBlocked ブロックが
      // 再試行して、全て保全できるまで通常保存へ進まない。
      recoveredDraftNotice = true;
      $("recoveryNotice").hidden = false;
      if (
        !pendingRecoveries.some(
          (p) =>
            p.key === "programming-practice-recovery-v3" &&
            p.raw === read.corruptRaw,
        )
      )
        pendingRecoveries = [
          ...pendingRecoveries,
          { key: "programming-practice-recovery-v3", raw: read.corruptRaw },
        ];
      storageBlocked = true;
    }
  } catch {}
  // RG-57: 下書きは由来テンプレートごとに保持する（自由編集は freeDraft）。
  // 単一枠だった freeDraft へ最新編集を上書きする旧規則は廃止した。
  // RG-86: 土台は他タブの同種下書きとマージしたものを使う。
  drafts[active.id] = fileDraft(
    mergeActivePrevious(baseDrafts[active.id], previous, storedDrafts?.[active.id]),
    {
      code: $("editor").value,
      // バッチ53（ST-04）: 高度テンプレートの復元待ち中は、記録された
      // 選択を "" で上書きせず保持する（復元は applyCatalog が行う）。
      // typeof ガードは単体テストのソース抽出環境（状態変数が無い）で
      // 従来どおり動かすため（refLevelMatches と同じ作法）。
      templateId:
        templateId ||
        (typeof pendingTemplateId !== "undefined" ? pendingTemplateId : ""),
      auto: $("auto").checked,
      sort: $("sort").value,
      // バッチ53（ST-07）: loadTemplate 直後は切り替え先スロット自身の
      // pathId（未訪問なら undefined）を使い、前スロットの値を引き継がない。
      pathId: paths[current]?.id ??
        (typeof pathIdOverrideArmed !== "undefined" && pathIdOverrideArmed
          ? pathIdOverride
          : previous.pathId),
      model,
      modelText,
      draftOrigin: draftKey,
    },
    draftKey,
  );
  // バッチ53（ST-07）: pathId の受け渡しはこの保存で消費する
  // （ソース抽出環境では状態変数が無いため typeof で囲う）。
  if (typeof pathIdOverrideArmed !== "undefined") {
    pathIdOverrideArmed = false;
    pathIdOverride = undefined;
  }
  drafts = mergeDraftsForSave(baseDrafts, drafts, storedDrafts, active.id);
  // 統合バッチ44: 未編集タブの保存が他タブの下書きを巻き戻す経路では、
  // 格納せず stored のスロットを採用する（消失そのものの防止）。
  const beforeAdopt = drafts;
  drafts = adoptStoredCurrentSlot(
    baseDrafts,
    drafts,
    storedDrafts,
    active.id,
    draftKey,
  );
  // バッチ53（ST-01）: adoptStoredCurrentSlot が stored（他タブ）の
  // スロット／モデルを採用した場合、その単位はこのタブでは未編集の
  // ままである。採用を baseDrafts へも反映してしまうと、次回の save()
  // では「base＝stored」となり競合検出も採用判定も効かず、このタブの
  // 古い DOM 値が他タブの保存を無言で巻き戻す。成功時の基準更新では
  // 採用単位だけ base を採用前の DOM 版に留める（下の成功ブロック）。
  const eqJ = (x, y) => JSON.stringify(x ?? null) === JSON.stringify(y ?? null);
  const slotDataOf = (e) => {
    const s = draftKey
      ? e?.byTemplate &&
        Object.prototype.hasOwnProperty.call(e.byTemplate, draftKey)
        ? e.byTemplate[draftKey]
        : undefined
      : e?.freeDraft;
    return s
      ? { code: s.code ?? null, model: s.model ?? null, modelText: s.modelText ?? null }
      : null;
  };
  const topModelOf = (e) => ({ model: e?.model ?? null, modelText: e?.modelText ?? null });
  const storedSlotData = slotDataOf(storedDrafts?.[active.id]);
  const slotAdopted =
    storedSlotData !== null &&
    !eqJ(slotDataOf(beforeAdopt[active.id]), storedSlotData) &&
    eqJ(slotDataOf(drafts[active.id]), storedSlotData);
  const topAdopted =
    !!storedDrafts?.[active.id] &&
    !eqJ(topModelOf(beforeAdopt[active.id]), topModelOf(storedDrafts[active.id])) &&
    eqJ(topModelOf(drafts[active.id]), topModelOf(storedDrafts[active.id]));
  // CONV-R2-STORAGE (F11): 他タブの保存内容が今回の保存で失われる単位を
  // 検出する。通知は書き込みが成功した場合だけ出す（失敗した場合は
  // 上書き自体が起きておらず、storageNotice が優先する）。
  const draftConflicts = detectDraftConflicts(
    baseDrafts,
    drafts,
    storedDrafts,
    active.id,
  );
  try {
    if (storageBlocked) {
      // S-N2: 一過性の保全失敗でセッション中ラッチさせず、保存のたびに
      // 保全書き込みを再試行する。全て保全できるまでは従来どおり
      // 破損データを上書きしない。
      pendingRecoveries = retryPendingRecoveries(
        pendingRecoveries,
        localStorage,
      );
      if (pendingRecoveries.length)
        throw Error("保存データを保護しています");
      storageBlocked = false;
    }
    localStorage.setItem(
      "programming-practice-v3",
      JSON.stringify({ active: active.id, drafts }),
    );
    baseDrafts = structuredClone(drafts);
    // バッチ53（ST-01）: 採用した単位は base へ反映しない。このタブの
    // DOM はまだ古い版のままなので、base も DOM 版（採用前の自タブ版）
    // に留め、次回 save() で競合検出・採用判定が働くようにする。
    if ((slotAdopted || topAdopted) && baseDrafts[active.id]) {
      const pre = beforeAdopt[active.id];
      const bEntry = baseDrafts[active.id];
      if (slotAdopted && pre) {
        const { byTemplate, freeDraft, ...preTop } = structuredClone(pre);
        Object.assign(bEntry, preTop);
        if (draftKey) {
          if (pre.byTemplate?.[draftKey])
            bEntry.byTemplate = {
              ...(bEntry.byTemplate || {}),
              [draftKey]: structuredClone(pre.byTemplate[draftKey]),
            };
        } else if (pre.freeDraft) bEntry.freeDraft = structuredClone(pre.freeDraft);
      } else if (topAdopted && pre) {
        bEntry.model = structuredClone(pre.model ?? null);
        bEntry.modelText = pre.modelText ?? null;
      }
    }
    // S-N1: 保存が成功したら保存失敗の通知を消す。
    $("storageNotice").hidden = true;
    // CONV-R2-STORAGE (F11): 競合通知は「他タブの変更を上書きした」という
    // 過去の事実を伝えるものなので、成功時に消す storageNotice と違い、
    // 一度出したらこのセッションでは消さない。
    if (draftConflicts.length) $("conflictNotice").hidden = false;
  } catch {
    $("storageNotice").hidden = false;
  }
}
function updateLines() {
  let lines = $("editor").value.split("\n").length;
  $("lineNumbers").textContent = Array.from(
    { length: lines },
    (_, i) => i + 1,
  ).join("\n");
  $("cursor").textContent = `${lines}行`;
  syncScroll();
}
function syncScroll() {
  $("lineNumbers").scrollTop = $("editor").scrollTop;
}
function changed() {
  // R22-N25: 明示的なテンプレート選択直後は保持フラグを消費して切り離さない。
  const preserve = preserveTemplateSelection;
  preserveTemplateSelection = false;
  // バッチ53（ST-04）: 高度テンプレートの復元待ち中に利用者が自分で
  // 編集を始めたら、復元待ちは利用者の操作に譲る（loadTemplate 経由の
  // changed は preserve が立つため、ここでは落ちない）。
  if (pendingTemplateId && !preserve) pendingTemplateId = "";
  const nextTemplateId = templateSelectionAfterChange(
    templateId,
    templates,
    $("editor").value,
    preserve,
  );
  if (nextTemplateId !== templateId) {
    templateId = nextTemplateId;
    $("template").value = "";
    renderExplanation(null);
  }
  editorPlugin?.refresh?.();
  result = null;
  paths = [];
  $("pathNav").hidden = true;
  $("trace").replaceChildren();
  $("outputs").replaceChildren();
  $("final").textContent =
    "コード・フローまたはモデルが変わりました。実行して状態を確認してください。";
  $("resultStatus").textContent = "更新後のコードは未実行です";
  // R7-128: 未解消のアクション欄エラーは、他の変更で痕跡なく消えないよう
  // 状態欄へ出し直す。
  if (editorPlugin?.hasPendingError?.())
    $("resultStatus").textContent = editorPlugin.getPendingError();
  $("limit").hidden = true;
  updateLines();
  updateUsed();
  save();
  request++;
  // FIX-PYTHON-FLOW: Worker は再利用するため、編集では終了させない。
  // request の前進で実行中の古い結果は破棄され（onmessage の照合）、
  // 暴走した実行が残っても次の実行が実行中扱いで Worker を作り直す。
  // ウォッチドッグだけは従来どおり解除する（古い実行の上限で、いまの
  // 表示を「上限で停止」に書き換えないため）。
  $("run").disabled = false;
  clearTimeout(watchdog);
  clearTimeout(timer);
  if ($("auto").checked) timer = setTimeout(run, 350);
}
function showView(name) {
  document.querySelectorAll(".view").forEach((n) => (n.hidden = n.id !== name));
  document.querySelectorAll(".main-nav button").forEach((b) => {
    if (b.dataset.view === name) b.setAttribute("aria-current", "page");
    else b.removeAttribute("aria-current");
  });
  window.scrollTo({ top: 0, behavior: "instant" });
}
document
  .querySelectorAll("[data-view]")
  .forEach((b) => b.addEventListener("click", () => showView(b.dataset.view)));
function loadTemplate(id) {
  let t = templates.find((t) => t.id === id);
  save();
  const freeDraft = drafts[active.id]?.freeDraft;
  templateId = id;
  // バッチ53（ST-04）: 明示的な選択が復元待ちより優先する。
  pendingTemplateId = "";
  draftKey = id || "";
  $("template").value = id;
  // バッチ53（ST-06）: テンプレート切替はアクション欄以外からのコード
  // 置換なので、前のテンプレートに残った未反映エラーを破棄する。
  editorPlugin?.clearPendingErrors?.();
  if (t) {
    // RG-57: そのテンプレートの下書きがあれば元のコードではなく下書きを復元する。
    const draft = pickTemplateDraft(drafts[active.id], id);
    // バッチ53（ST-07）: 切り替え先スロット自身の pathId を復元する
    // （未訪問テンプレートは undefined＝前スロットの位置を引き継がない）。
    pathIdOverride = draft?.pathId;
    pathIdOverrideArmed = true;
    if (draft) {
      $("editor").value = draft.code;
      fillSheet(draft.model || active.model.defaults);
      if (active.model.kind !== "sheet" && typeof draft.modelText === "string")
        $("modelJson").value = draft.modelText;
    } else {
      $("editor").value = t.code;
      // バッチ53（ST-05）: t.model を持たないテンプレートでもモデルを
      // 種類の既定へ初期化する。前テンプレートのモデル（壊れた JSON
      // 原文を含む）を漏洩・永続化させない。
      fillSheet(t.model || active.model.defaults);
    }
  } else if (freeDraft && typeof freeDraft.code === "string") {
    pathIdOverride = freeDraft.pathId;
    pathIdOverrideArmed = true;
    $("editor").value = freeDraft.code;
    fillSheet(freeDraft.model || active.model.defaults);
    if (active.model.kind !== "sheet" && typeof freeDraft.modelText === "string")
      $("modelJson").value = freeDraft.modelText;
  } else {
    pathIdOverride = undefined;
    pathIdOverrideArmed = true;
  }
  renderExplanation(t);
  // R22-N25: 復元したコードが下書き（テンプレート原本と異なる）でも、
  // 利用者が明示的に選んだ直後は選択表示と解説を維持する。
  preserveTemplateSelection = true;
  changed();
  // バッチ65：code が空の読解専用テンプレート（擬似言語のミニマックス法
  // など、プログラムを伴わない問題）は自動実行しない。エディタは空の
  // まま、問題文・選択肢・解説の読解に使う。
  if (t && typeof t.code === "string" && t.code.trim()) run();
}
// Pure helpers for reference-name matching and input normalization.
// They are unit-tested in tests/muse-fix-ui.test.js by evaluating this block.
// RG-57: 下書きを由来テンプレートごとに振り分ける純関数。draftKey が
// テンプレートIDなら byTemplate へ、"" なら freeDraft へ保存する。
function fileDraft(previous, snapshot, draftKey) {
  // CONV-R6-STORAGE: "__proto__" はテンプレートIDになり得ない。
  // sanitize を経ないメモリ内の draftKey に対しても、byTemplate へ
  // "__proto__" のスロットを書き込む経路自体を断つ（多層防御）。
  // 自由編集（freeDraft）として格納し、スナップショット側の
  // templateId／draftOrigin の値も "" に戻して、次回起動時に破損扱い
  // される値を残さない。
  if (draftKey === "__proto__") draftKey = "";
  if (snapshot?.templateId === "__proto__" || snapshot?.draftOrigin === "__proto__")
    snapshot = {
      ...snapshot,
      ...(snapshot.templateId === "__proto__" ? { templateId: "" } : {}),
      ...(snapshot.draftOrigin === "__proto__" ? { draftOrigin: "" } : {}),
    };
  let entry = { ...(previous || {}), ...snapshot };
  let { freeDraft, byTemplate, ...clean } = snapshot;
  if (draftKey) {
    entry.byTemplate = {
      ...(previous?.byTemplate || {}),
      [draftKey]: clean,
    };
  } else {
    entry.freeDraft = clean;
  }
  return entry;
}
function pickTemplateDraft(entry, id) {
  let draft = entry?.byTemplate?.[id];
  return draft && typeof draft.code === "string" ? draft : null;
}
// R22-N25: changed() でのテンプレート切り離し判定（純関数）。
// preserve が真（明示的なテンプレート選択直後）なら、コードが下書きで
// テンプレート原本と異なっても選択を維持する。preserve が偽なら従来
// どおり、選択中テンプレートの原本と異なるコードでは "" に切り離す。
function templateSelectionAfterChange(templateId, templatesList, editorValue, preserve) {
  if (preserve) return templateId;
  const selected = (templatesList || []).find((t) => t.id === templateId);
  return selected && editorValue !== selected.code ? "" : templateId;
}
// R22-N25: 種類切替・起動時の復元で表示するテンプレート選択（純関数）。
// 選択が記録されている場合は、復元コードが下書きで原本と異なっても
// その選択を維持する。選択が記録されていない旧形式データでは、
// 復元コードが先頭テンプレートの原本と一致する場合だけ先頭を選ぶ
// （異なる下書きを無関係なテンプレートに帰属させない、従来の扱い）。
function restoredTemplateSelection(saved, templatesList) {
  const list = templatesList || [];
  const first = list[0];
  const recorded = saved?.templateId;
  if (recorded) return list.some((t) => t.id === recorded) ? recorded : "";
  if (recorded === "") return "";
  const code = saved?.code ?? first?.code ?? "";
  return first && code === first.code ? first.id : "";
}
// R22-N27: 旧形式 v2 保存データの移行判定（純関数）。戻り値は
// { kind: "empty" } / { kind: "drafts", drafts, active } /
// { kind: "recovery", raw } のいずれか。構文的に壊れた JSON は例外を
// 投げず recovery として返し、呼び出し側が原文を保全できるようにする。
// 「JSON として正しいが形式不正」の場合も従来どおり recovery とする。
function parseLegacyV2(raw) {
  if (!raw) return { kind: "empty" };
  let interim;
  try {
    interim = JSON.parse(raw);
  } catch {
    return { kind: "recovery", raw };
  }
  if (!interim) return { kind: "empty" };
  if (
    interim.drafts &&
    typeof interim.drafts === "object" &&
    !Array.isArray(interim.drafts)
  )
    return { kind: "drafts", drafts: interim.drafts, active: interim.active };
  return { kind: "recovery", raw };
}
// S-N3: 旧形式 v1 保存データの移行判定（純関数）。v1 は下書きエントリ
// 自体（{code, model,...}）であり、退避先キーの仕組みがないため、
// オブジェクト（配列でない）場合のみ { kind: "draft" } として取り込み、
// 文字列・配列・数値・真偽値・壊れた JSON は移行対象外として無視する。
function parseLegacyV1(raw) {
  if (!raw) return { kind: "empty" };
  let interim;
  try {
    interim = JSON.parse(raw);
  } catch {
    return { kind: "empty" };
  }
  if (interim && typeof interim === "object" && !Array.isArray(interim))
    return { kind: "draft", draft: interim };
  return { kind: "empty" };
}
// R7-50: 下書き項目単位の型検証（純関数）。保存データが JSON として
// 読めても、個別の下書きが部分的に型破損している場合（code が文字列で
// ない、種類エントリが文字列、byTemplate のスロットが壊れている等）は、
// 壊れた項目だけを取り除いた整復済み下書きと invalid フラグを返す。
// 呼び出し側は invalid の場合に原文を recovery へ退避し、通知する。
// 文字列エントリをそのまま使うと数字キーへ分解されて永続化するため、
// エントリ単位で落とすことが要点。
function isPlainRecord(v) {
  return !!v && typeof v === "object" && !Array.isArray(v);
}
function sanitizeDraftSnapshotFields(entry) {
  let invalid = false;
  // CONV-R5-STORAGE: スナップショットのフィールドに "__proto__" は
  // なり得ない。残すと adoptStoredCurrentSlot の Object.assign で
  // エントリのプロトタイプが差し替わるため、破損として取り除く
  // （コンテナのキーとしての "__proto__" 対策と同根）。
  if (Object.prototype.hasOwnProperty.call(entry, "__proto__")) {
    delete entry["__proto__"];
    invalid = true;
  }
  // CONV-R6-STORAGE: templateId／draftOrigin はテンプレートIDを記録する
  // 項目であり、"__proto__" はテンプレートIDになり得ない。値として残すと
  // 復元時に draftKey へ採用され、fileDraft が byTemplate["__proto__"] を
  // 書き込んでしまう（アプリ自身が書き込んだデータを次回起動時に破損
  // 扱いし、通知＋原文退避が誤発火する自己矛盾になる）。キーとしての
  // "__proto__" 対策と同根のため、値としても破損として取り除く。
  for (const f of ["templateId", "draftOrigin"])
    if (entry[f] === "__proto__") {
      delete entry[f];
      invalid = true;
    }
  for (const f of ["code", "templateId", "draftOrigin", "sort"])
    if (entry[f] !== undefined && typeof entry[f] !== "string") {
      delete entry[f];
      invalid = true;
    }
  // バッチ53（ST-08）: sort は表示順の選択値であり、許容集合
  // （original／long／short）以外の文字列は <select id="sort"> に一致する
  // 選択肢が無く空欄化してしまう。表示だけの項目なので破損扱いにはせず、
  // 既定の "original" へ寄せて整復する。
  if (
    entry.sort !== undefined &&
    !["original", "long", "short"].includes(entry.sort)
  )
    entry.sort = "original";
  if (
    entry.modelText !== undefined &&
    entry.modelText !== null &&
    typeof entry.modelText !== "string"
  ) {
    delete entry.modelText;
    invalid = true;
  }
  if (entry.auto !== undefined && typeof entry.auto !== "boolean") {
    delete entry.auto;
    invalid = true;
  }
  if (
    entry.pathId !== undefined &&
    entry.pathId !== null &&
    typeof entry.pathId !== "number"
  ) {
    delete entry.pathId;
    invalid = true;
  }
  if (
    entry.model !== undefined &&
    entry.model !== null &&
    !isPlainRecord(entry.model)
  ) {
    delete entry.model;
    invalid = true;
  }
  return invalid;
}
function sanitizeDrafts(input) {
  if (!isPlainRecord(input)) return { drafts: {}, invalid: true };
  let out = {},
    invalid = false;
  for (const [id, entry] of Object.entries(input)) {
    // CONV-R5-STORAGE: "__proto__" は種類IDになり得ない（種類IDはアプリ
    // 定義の識別子のみ）。通常の代入では out へ項目として入らず、out の
    // プロトタイプが項目内容に差し替わってしまい、実在しない種類の
    // 下書きがプロトタイプ経由で現れる（幽霊下書き）。破損として落とし、
    // invalid で通知＋原文退避の対象にする。
    if (id === "__proto__") {
      invalid = true;
      continue;
    }
    if (!isPlainRecord(entry)) {
      invalid = true;
      continue;
    }
    let clean = { ...entry };
    if (sanitizeDraftSnapshotFields(clean)) invalid = true;
    if (clean.byTemplate !== undefined) {
      if (!isPlainRecord(clean.byTemplate)) {
        delete clean.byTemplate;
        invalid = true;
      } else {
        let bt = {};
        for (const [tid, slot] of Object.entries(clean.byTemplate)) {
          // CONV-R5-STORAGE: テンプレートIDも "__proto__" になり得ない。
          // 種類IDと同じ理由で、代入によるプロトタイプ差し替えを防ぐ。
          if (tid === "__proto__") {
            invalid = true;
            continue;
          }
          if (!isPlainRecord(slot)) {
            invalid = true;
            continue;
          }
          const codeBad =
            slot.code !== undefined && typeof slot.code !== "string";
          let s = { ...slot };
          if (sanitizeDraftSnapshotFields(s)) invalid = true;
          if (codeBad) {
            // コード自体が壊れたスロットは内容を失っているため落とす。
            invalid = true;
            continue;
          }
          bt[tid] = s;
        }
        clean.byTemplate = bt;
      }
    }
    if (clean.freeDraft !== undefined) {
      if (!isPlainRecord(clean.freeDraft)) {
        delete clean.freeDraft;
        invalid = true;
      } else if (
        clean.freeDraft.code !== undefined &&
        typeof clean.freeDraft.code !== "string"
      ) {
        delete clean.freeDraft;
        invalid = true;
      } else {
        let fd = { ...clean.freeDraft };
        if (sanitizeDraftSnapshotFields(fd)) invalid = true;
        clean.freeDraft = fd;
      }
    }
    out[id] = clean;
  }
  return { drafts: out, invalid };
}
// CONV-R8-STORAGE: 保存直前の保存済み下書きの読み直し判定（純関数）。
// 戻り値は { drafts, corruptRaw }。drafts は整復済みの保存済み下書きで、
// 読めない・形式が違う場合は null（従来どおりメモリ内だけで保存する）。
// corruptRaw は、起動時なら原文退避＋通知の対象になる破損が読み直しで
// 見つかった場合に、その原文を返す（破損が無ければ null）。呼び出し側
// （save）は corruptRaw があれば起動時と同じ契約で保全する。
// R7-50（兄弟表面）：他タブが書いた保存済み下書きにも型破損があり得る
// ため、マージへ渡す前に同じ項目単位検証で整復する。整復しないと
// 文字列エントリが数字キーへ分解されて再永続化する。
function storedDraftsForSave(raw) {
  if (!raw) return { drafts: null, corruptRaw: null };
  let saved;
  try {
    saved = JSON.parse(raw);
  } catch {
    return { drafts: null, corruptRaw: raw };
  }
  if (
    !saved ||
    !saved.drafts ||
    typeof saved.drafts !== "object" ||
    Array.isArray(saved.drafts)
  )
    return { drafts: null, corruptRaw: raw };
  let sanitized = sanitizeDrafts(saved.drafts);
  return {
    drafts: sanitized.drafts,
    corruptRaw: sanitized.invalid ? raw : null,
  };
}
// R7-134: 最終状態欄のエラー分類（純関数）。モデル検証エラーは構文エラー
// と表示せず、モデルの修正を促す文言にする。
function finalErrorMessage(error) {
  if (error?.category === "モデルエラー")
    return "モデルの確認で停止しました。モデルを修正して再実行してください。実行結果はありません。";
  return "構文の確認で停止しました。実行結果はありません。";
}
// S-N2: 保全書き込みの再試行（純関数）。storage は setItem を持つ
// ストレージ互換オブジェクト。書き込めた分は落とし、失敗した分だけを
// 残りとして返す。呼び出し側は残りが空になるまで通常保存へ進まない。
function retryPendingRecoveries(pending, storage) {
  let remaining = [];
  for (let item of pending || []) {
    try {
      storage.setItem(item.key, item.raw);
    } catch {
      remaining.push(item);
    }
  }
  return remaining;
}
// A-N7: prefers-reduced-motion が有効な場合はスムーズスクロールを使わない。
function preferredScrollBehavior() {
  let reduced = false;
  try {
    reduced = !!globalThis.matchMedia?.(
      "(prefers-reduced-motion: reduce)",
    ).matches;
  } catch {}
  return reduced ? "auto" : "smooth";
}
// RG-86: 複数タブ保存競合のマージ（純関数）。base はこのタブが起動時に
// 読み込んだ下書き、mine はこのタブのメモリ内下書き、stored は保存直前に
// 読み直した保存済み下書き。自分が base から変更した種類は自分の版、
// 未変更の種類は stored（他タブ）の版を採用する。アクティブな種類は
// このタブの最新版をそのまま使う（スロット単位の競合は後勝ち）。
function mergeDraftsForSave(base, mine, stored, activeId) {
  let out = {};
  let ids = new Set([
    ...Object.keys(base || {}),
    ...Object.keys(mine || {}),
    ...Object.keys(stored || {}),
  ]);
  for (const id of ids) {
    // CONV-R5-STORAGE: "__proto__" は種類IDになり得ない。代入すると
    // out のプロトタイプが差し替わるため、多層防御として読み飛ばす
    // （通常は sanitizeDrafts 済みの入力しか来ない）。
    if (id === "__proto__") continue;
    if (id === activeId) {
      if (mine?.[id] !== undefined) out[id] = mine[id];
      continue;
    }
    // CONV-R7-STORAGE: 種類エントリの読みも自有キーに限る
    // （mergeActivePrevious のスロット読みと同根）。stored に自有キー
    // が無い種類では stored?.[id] が Object.prototype の関数を返し、
    // 「未変更なら stored を採用」の分岐で実エントリの代わりにその
    // 関数が選ばれてしまう（書き込みで黙って落ち、structuredClone
    // も例外になる）。
    const ownEntry = (obj) =>
      obj && Object.prototype.hasOwnProperty.call(obj, id)
        ? obj[id]
        : undefined;
    const mineEntry = ownEntry(mine),
      storedEntry = ownEntry(stored);
    let changed =
      JSON.stringify(mineEntry ?? null) !==
      JSON.stringify(ownEntry(base) ?? null);
    let v = changed
      ? mineEntry
      : storedEntry !== undefined
        ? storedEntry
        : mineEntry;
    if (v !== undefined) out[id] = v;
  }
  return out;
}
// RG-86: アクティブ種類の下書き土台のマージ（純関数）。他タブが同じ種類の
// 別テンプレート下書きを増やしていても消えないよう、byTemplate は和集合に
// し、freeDraft はこのタブが base から変更した場合だけ自分の版を使う。
// R7-127: 従来の {...stored, ...mine} 合成では、自タブが保持する古い
// スロット写しが他タブの新しい保存を上書きして巻き戻していた。スロット
// 単位で base と比較し、このタブが base から変更したスロットだけ自分の
// 版を採用し、未変更のスロットは stored（他タブ）の版を採用する。
// トップレベルのスナップショット項目（code 等）も同じ規則で選ぶ。
function mergeActivePrevious(baseEntry, mineEntry, storedEntry) {
  // R7-50（防御）：レコードでないエントリは「無いもの」として扱い、
  // 分解（{..."abc"} の数字キー化）を持ち込まない。
  if (baseEntry && (typeof baseEntry !== "object" || Array.isArray(baseEntry)))
    baseEntry = null;
  if (mineEntry && (typeof mineEntry !== "object" || Array.isArray(mineEntry)))
    mineEntry = null;
  if (
    storedEntry &&
    (typeof storedEntry !== "object" || Array.isArray(storedEntry))
  )
    storedEntry = null;
  if (!storedEntry) return mineEntry || {};
  if (!mineEntry) return storedEntry;
  if (JSON.stringify(mineEntry) === JSON.stringify(storedEntry)) return mineEntry;
  const strip = (e) => {
    const { byTemplate, freeDraft, ...rest } = e || {};
    return rest;
  };
  const mineChangedTop =
    JSON.stringify(strip(mineEntry)) !== JSON.stringify(strip(baseEntry || {}));
  const merged = { ...(mineChangedTop ? strip(mineEntry) : strip(storedEntry)) };
  let byTemplate = {};
  const slotIds = new Set([
    ...Object.keys(baseEntry?.byTemplate || {}),
    ...Object.keys(mineEntry.byTemplate || {}),
    ...Object.keys(storedEntry.byTemplate || {}),
  ]);
  for (const id of slotIds) {
    // CONV-R5-STORAGE: "__proto__" はテンプレートIDになり得ない。
    // mergeDraftsForSave と同じ多層防御（代入によるプロトタイプ
    // 差し替えの防止）。draftKey は復元データ由来になり得るため、
    // sanitize を経ないメモリ内 byTemplate に対しても効かせる。
    if (id === "__proto__") continue;
    // CONV-R7-STORAGE: スロットの読みは自有キーに限る。素通しの
    // byTemplate?.[id] 読みでは、id が "toString"・"constructor" 等の
    // Object.prototype メンバ名のとき、実在しないスロットに対して
    // 継承された関数が「値」として混入する。その関数は書き込み時の
    // JSON.stringify で黙って落ちて stored のスロットが失われるうえ、
    // structuredClone が例外を投げるため save() の基底スナップショット
    // 更新まで失敗し、保存失敗の通知が立ったままになる（第5・6試行の
    // "__proto__" 対策と同根の、読み側の自有キー意味論への統一）。
    const ownSlot = (entry) =>
      entry?.byTemplate &&
      Object.prototype.hasOwnProperty.call(entry.byTemplate, id)
        ? entry.byTemplate[id]
        : undefined;
    const mineSlot = ownSlot(mineEntry);
    const storedSlot = ownSlot(storedEntry);
    const changed =
      JSON.stringify(mineSlot ?? null) !==
      JSON.stringify(ownSlot(baseEntry) ?? null);
    const v = changed ? mineSlot : storedSlot !== undefined ? storedSlot : mineSlot;
    if (v !== undefined) byTemplate[id] = v;
  }
  if (
    Object.keys(byTemplate).length ||
    mineEntry.byTemplate ||
    storedEntry.byTemplate
  )
    merged.byTemplate = byTemplate;
  const freeDraft =
    JSON.stringify(mineEntry.freeDraft ?? null) !==
    JSON.stringify(baseEntry?.freeDraft ?? null)
      ? mineEntry.freeDraft
      : storedEntry.freeDraft;
  if (freeDraft !== undefined) merged.freeDraft = freeDraft;
  return merged;
}
// 統合バッチ44（F11(b) サブ経路の消失防止）：未編集タブの種類切替保存が
// 他タブの下書きを巻き戻す経路への対策（純関数）。アクティブな種類の
// 現在スロット（freeDraft／byTemplate[draftKey]）について、今回格納する
// 実データ（code／model／modelText）がこのタブの base と一致する
// （＝このタブでは未編集で、復元した古い写しをそのまま格納しようとして
// いる）一方、stored（保存直前に読み直した他タブの保存）では base から
// 変わっている場合、そのスロットは格納せず stored のスロットを採用
// する。トップレベルのモデル単位（model／modelText）も同じ規則で、
// このタブで未編集なら stored を採用する。両タブが実際に編集した単位は
// 従来どおり後勝ちで、detectDraftConflicts の通知が保険として残る。
// stored が読めなかった場合（null）は従来どおり何もしない。
function adoptStoredCurrentSlot(base, final, stored, activeId, draftKey) {
  if (!stored || typeof stored !== "object") return final;
  const f = final?.[activeId],
    s = stored?.[activeId],
    b = base?.[activeId];
  if (!f || !s) return final;
  const eq = (x, y) => JSON.stringify(x ?? null) === JSON.stringify(y ?? null);
  const dataOf = (slot) =>
    slot
      ? {
          code: slot.code ?? null,
          model: slot.model ?? null,
          modelText: slot.modelText ?? null,
        }
      : null;
  // CONV-R7-STORAGE: draftKey は復元データ由来になり得るため、スロットの
  // 読みは自有キーに限る（mergeActivePrevious と同根。継承された関数を
  // スロットとして扱わない）。
  const slotOf = (e) =>
    draftKey
      ? e?.byTemplate &&
        Object.prototype.hasOwnProperty.call(e.byTemplate, draftKey)
        ? e.byTemplate[draftKey]
        : undefined
      : e?.freeDraft;
  let entry = null;
  const mutableEntry = () => {
    if (!entry) {
      entry = { ...f };
      final = { ...final, [activeId]: entry };
    }
    return entry;
  };
  const fSlot = slotOf(f),
    bSlot = slotOf(b),
    sSlot = slotOf(s);
  if (
    sSlot !== undefined &&
    eq(dataOf(fSlot), dataOf(bSlot)) &&
    !eq(dataOf(sSlot), dataOf(bSlot))
  ) {
    const e = mutableEntry();
    if (draftKey) e.byTemplate = { ...(e.byTemplate || {}), [draftKey]: sSlot };
    else e.freeDraft = sSlot;
    // トップレベルは現在スロットのスナップショットと一致する形
    // （fileDraft の形）に合わせ、採用したスロットの内容へ揃える。
    const { byTemplate, freeDraft, ...slotTop } = sSlot;
    Object.assign(e, slotTop);
  }
  // トップレベルのモデル単位：このタブで未編集（base と一致）なら、
  // 他タブが変更した stored のモデルを採用する。
  const topOf = (e) => ({
    model: e?.model ?? null,
    modelText: e?.modelText ?? null,
  });
  const cur = entry || f;
  if (eq(topOf(cur), topOf(b)) && !eq(topOf(s), topOf(b))) {
    const e = mutableEntry();
    e.model = s.model;
    e.modelText = s.modelText;
  }
  return final;
}
// CONV-R2-STORAGE (F11): 複数タブ競合の検出（純関数）。base はこのタブが
// 起動時に読み込んだ下書き、stored は保存直前に読み直した保存済み下書き、
// final は今回書き込む下書き。stored が base から変わっている単位を
// final が引き継いでいない場合、その単位では他タブが保存した内容が
// 今回の保存で失われる。失われる単位のラベル（種類ID、アクティブな種類は
// ":top"／":freeDraft"／":<テンプレートID>" の単位まで分解）の配列を返し、
// 空なら競合なし。マージ規則（mergeDraftsForSave／mergeActivePrevious）
// 自体は変えず、検出だけを担う。stored が読めなかった場合（null）は
// 従来どおりメモリ内だけで保存する経路なので競合なしとする。
function detectDraftConflicts(base, final, stored, activeId) {
  if (!stored || typeof stored !== "object") return [];
  const eq = (a, b) =>
    JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
  const conflicts = [];
  const ids = new Set([
    ...Object.keys(base || {}),
    ...Object.keys(final || {}),
    ...Object.keys(stored || {}),
  ]);
  // CONV-R7-STORAGE: エントリ・スロットの読みは自有キーに限る
  // （mergeActivePrevious と同根）。素通し読みでは、自有キーが無い
  // Object.prototype メンバ名について継承された関数が比較に混入し、
  // 何も失われていない単位を競合と誤検出する。
  const own = (obj, key) =>
    obj && Object.prototype.hasOwnProperty.call(obj, key)
      ? obj[key]
      : undefined;
  for (const id of ids) {
    const b = own(base, id),
      f = own(final, id),
      s = own(stored, id);
    if (id !== activeId) {
      // 非アクティブな種類はエントリ単位（mergeDraftsForSave の粒度）。
      if (!eq(s, b) && !eq(f, s)) conflicts.push(id);
      continue;
    }
    // アクティブな種類は mergeActivePrevious と同じ単位に分解する。
    // トップレベルについては、コードと由来（templateId／draftOrigin）は
    // スロット単位（byTemplate／freeDraft）で別途見るため二重に数えず、
    // pathId／auto／sort は表示状態なので対象外とし、実データである
    // モデル（model／modelText）だけを ":top" の単位とする。これにより、
    // 別スロット同士の編集では通知せず、モデル変更の巻き戻しだけを拾う。
    const topOf = (e) => ({
      model: e?.model ?? null,
      modelText: e?.modelText ?? null,
    });
    if (!eq(topOf(s), topOf(b)) && !eq(topOf(f), topOf(s)))
      conflicts.push(id + ":top");
    if (!eq(s?.freeDraft, b?.freeDraft) && !eq(f?.freeDraft, s?.freeDraft))
      conflicts.push(id + ":freeDraft");
    const slots = new Set([
      ...Object.keys(b?.byTemplate || {}),
      ...Object.keys(f?.byTemplate || {}),
      ...Object.keys(s?.byTemplate || {}),
    ]);
    for (const slot of slots) {
      if (
        !eq(own(s?.byTemplate, slot), own(b?.byTemplate, slot)) &&
        !eq(own(f?.byTemplate, slot), own(s?.byTemplate, slot))
      )
        conflicts.push(id + ":" + slot);
    }
  }
  return conflicts;
}
function resolveReferenceName(name, referenceNames, inventoryMap) {
  if (referenceNames.indexOf(name) >= 0) return name;
  let parts = name.split(".");
  for (let i = 1; i < parts.length; i++) {
    let candidate = parts.slice(i).join(".");
    if (referenceNames.indexOf(candidate) >= 0) return candidate;
  }
  // バッチ105（DUI-R33-02）：「::」区切りの接頭辞剥離（std::vector::push_back
  // のような trace 名が、接頭辞の一部を欠いた項目名で登録されている場合）。
  if (name.includes("::")) {
    let segs = name.split("::");
    for (let i = 1; i < segs.length; i++) {
      let candidate = segs.slice(i).join("::");
      if (referenceNames.indexOf(candidate) >= 0) return candidate;
    }
  }
  // バッチ105（DUI-R33-02）：修飾名への補完。trace 名が無修飾
  // （sort、partial_sum 等）またはレシーバ修飾（values.slice、
  // text.Substring、scores.Push 等）のとき、末尾セグメントが一致する
  // 項目名／棚卸し名（inventoryNames）へ写像する。候補が複数項目に
  // またがる場合は、セグメント数が厳密に最小で一意な候補だけを採用し、
  // 曖昧なものは推測で誤写像せず未解決のままにする（呼び出し側が
  // 未解決として正直に表示する）。
  const lastSegment = (n) => {
    let segs = n.split(/::|\./);
    return segs[segs.length - 1];
  };
  const segCount = (n) => n.split(/::|\./).length;
  const tail = lastSegment(name);
  if (!tail) return null;
  let candidates = new Map(); // 項目名 -> セグメント数
  const consider = (itemName) => {
    if (!itemName) return;
    let c = segCount(itemName);
    if (!candidates.has(itemName) || candidates.get(itemName) > c)
      candidates.set(itemName, c);
  };
  for (let rn of referenceNames)
    if (lastSegment(rn) === tail) consider(rn);
  if (inventoryMap)
    for (let inv of Object.keys(inventoryMap))
      if (lastSegment(inv) === tail) consider(inventoryMap[inv]);
  if (candidates.size) {
    let min = Math.min(...candidates.values());
    let best = [...candidates.keys()].filter(
      (k) => candidates.get(k) === min,
    );
    if (best.length === 1) return best[0];
  }
  return null;
}
function usedTraceNames(refs, referenceNames, inventoryMap) {
  let out = [];
  for (let name of refs) {
    let resolved = resolveReferenceName(name, referenceNames, inventoryMap);
    if (resolved && out.indexOf(resolved) < 0) out.push(resolved);
  }
  return out;
}
function isWordChar(ch) {
  return (
    !!ch &&
    "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_$".indexOf(
      ch,
    ) >= 0
  );
}
function linkSegments(text, names) {
  let segments = [];
  if (!text) return segments;
  let sorted = [...names]
    .filter(Boolean)
    .sort((a, b) => b.length - a.length);
  let pos = 0;
  while (pos < text.length) {
    let best = null;
    for (let name of sorted) {
      let from = pos;
      while (from + name.length <= text.length) {
        let index = text.indexOf(name, from);
        if (index < 0) break;
        let before = index > 0 ? text[index - 1] : "",
          after =
            index + name.length < text.length
              ? text[index + name.length]
              : "";
        if (!isWordChar(before) && !isWordChar(after)) {
          if (
            !best ||
            index < best.index ||
            (index === best.index && name.length > best.name.length)
          )
            best = { name, index };
          break;
        }
        from = index + 1;
      }
    }
    if (!best) break;
    if (best.index > pos)
      segments.push({ text: text.slice(pos, best.index) });
    segments.push({ name: best.name });
    pos = best.index + best.name.length;
  }
  if (pos < text.length) segments.push({ text: text.slice(pos) });
  if (!segments.length) segments.push({ text });
  return segments;
}
function normalizeLineEndings(code) {
  return code.replace(/\r\n?/g, "\n");
}
// R29-N5（U-45）: 参照専用（supported=false）項目を、コード練習ビューの
// リファレンス一覧（#refList）と使用中チップでも対応項目と判別できるように
// するための表示情報。文言はリファレンスビューのバッジ
// （refArticle の「参照用 · 操作は未対応」）と揃える。色だけに頼らず、
// ボタン／チップの本文にも「未対応」のテキストタグを付ける。
// 高度モード基盤: 3値ステータス（supported／unsupported／unverified）へ
// 一般化した。判定と文言は基盤 API（itemStatus／statusInfo）を正とする。
// このブロックは単体テストがソース抽出して実行するため、import が
// 解決できない抽出環境では基盤 API と同一規則のフォールバックを使う。
// 状態導出の単一窓口。実環境では基盤 API の itemStatus を正とし、
// ソース抽出テスト環境（itemStatus が無い）では catalog.js と同一規則の
// 導出にフォールバックする（status は3値のいずれかの場合のみ採用し、
// それ以外は supported から導出する。監査 D-4 の是正：生の status 文字列を
// そのまま使うと件数表示（itemStatus）とフィルタ・タグが食い違う）。
function statusWithFallback(r) {
  if (typeof itemStatus === "function") return itemStatus(r);
  const s = r?.status;
  if (s === "supported" || s === "unsupported" || s === "unverified") return s;
  return r?.supported === false ? "unsupported" : "supported";
}
function referenceOnlyMark(r) {
  if (!r) return null;
  let info;
  if (typeof itemStatus === "function" && typeof statusInfo === "function")
    info = statusInfo(itemStatus(r));
  else {
    // 抽出環境用の自己完結フォールバック。導出規則は catalog.js の
    // itemStatus と同一（status は3値の場合のみ採用、それ以外は
    // supported から導出。監査 D-4 の是正）。
    let status =
      r.status === "supported" ||
      r.status === "unsupported" ||
      r.status === "unverified"
        ? r.status
        : r.supported === false
          ? "unsupported"
          : "supported";
    info =
      status === "unsupported"
        ? { tag: "未対応", ariaSuffix: "（参照用 · 操作は未対応）" }
        : status === "unverified"
          ? { tag: "未検証", ariaSuffix: "（参照用 · 意味論は未検証）" }
          : { tag: null, ariaSuffix: "" };
  }
  if (!info || !info.tag) return null;
  return { tag: info.tag, ariaSuffix: info.ariaSuffix };
}
// End of pure helpers.
function linkedText(text) {
  let fragment = document.createDocumentFragment();
  let names = reference.map((r) => r.name);
  for (let segment of linkSegments(text, names)) {
    if (segment.name) {
      let link = el("button", segment.name, "inline-link");
      link.onclick = () => showRef(segment.name);
      fragment.append(link);
    } else fragment.append(document.createTextNode(segment.text));
  }
  return fragment;
}
function renderExplanation(t) {
  let box = $("templateExplanation");
  box.replaceChildren();
  box.hidden = !t;
  if (!t) return;
  let intro = el("p");
  intro.append(linkedText(t.intro));
  box.append(el("h2", t.title), intro);
  // バッチ65（fix65-pseudo）：試験形式テンプレート（擬似言語の実問題等）が
  // 問題文・選択肢を持つ場合は、本題として上部に表示する。フィールドは
  // 任意で、持たないテンプレート（他種別を含む）では従来どおり表示しない。
  if (t.question) {
    box.append(el("h3", "問題"), el("pre", t.question, "exam-question"));
  }
  if (Array.isArray(t.choices) && t.choices.length) {
    let list = el("ul", undefined, "exam-choices");
    for (let choice of t.choices) list.append(el("li", choice));
    box.append(el("h3", "選択肢"), list);
  }
  let refs = Array.isArray(t.refs) ? t.refs : [];
  if (refs.length) {
    let links = el("div", undefined, "chips");
    for (let name of refs) {
      let b = el("button", name, "chip");
      applyReferenceOnlyMark(
        b,
        reference.find((x) => x.name === name),
      );
      b.onclick = () => showRef(name);
      links.append(b);
    }
    box.append(links);
    for (let name of refs) {
      let r = reference.find((x) => x.name === name);
      if (r) box.append(refArticle(r, true));
    }
  }
  // 解答・詳しい解説・出典は画面の下の方に置く（共通UIルール：上部は
  // 本題＝問題と操作を優先する）。解説中の表（トレース表など）は pre の
  // プレーンテキストとしてそのまま読める形で出す。出典表示は IPA の
  // 再利用条件（出典明記）に応える必須表示で、source をそのまま出す。
  if (t.answer || t.answerText) {
    box.append(
      el("h3", "解答"),
      el("p", [t.answer, t.answerText].filter(Boolean).join("　"), "exam-answer"),
    );
  }
  if (t.explanation) {
    box.append(el("h3", "詳しい解説"), el("pre", t.explanation, "exam-explanation"));
  }
  if (t.source) {
    box.append(el("h3", "出典"), el("p", t.source, "exam-source"));
  }
}
function renderTemplates() {
  $("template").replaceChildren();
  let none = el("option", "なし（自由に練習）");
  none.value = "";
  $("template").append(none);
  $("templateCards").replaceChildren();
  for (let t of templates) {
    let o = el("option", `${t.level} · ${t.title}`);
    o.value = t.id;
    $("template").append(o);
    let card = el("article", undefined, "template-card");
    card.append(
      el(
        "span",
        t.level,
        "eyebrow",
      ),
      el("h2", t.title),
      el("p", t.intro),
      // バッチ65：出典を持つテンプレート（試験の実問題等）はカードにも
      // 出典を明記する（IPA の再利用条件）。
      ...(t.source ? [el("p", t.source, "template-source")] : []),
    );
    let b = el("button", "このテンプレートで練習する", "primary");
    b.onclick = () => {
      loadTemplate(t.id);
      showView("practice");
    };
    card.append(b);
    $("templateCards").append(card);
  }
}
$("template").onchange = (e) => loadTemplate(e.target.value);
// R29-N5（U-45）: 一覧ボタン／チップに参照専用の判別表示を付ける。
// .unsupported の配色はバッジ（.badge.unsupported）と同一にし、
// 「未対応」タグ（テキスト）と aria-label でも区別する（色のみに依存しない）。
// 高度モード基盤: unverified はタグ「未検証」・クラス unverified で
// 判別する（文言自体が異なるため色だけに頼らない）。unsupported の
// 表示（タグ・クラス・aria・title）は従来と完全に同一に保つ。
function applyReferenceOnlyMark(button, r) {
  const mark = referenceOnlyMark(r);
  if (!mark) return;
  if (mark.tag === "未検証") {
    button.classList.add("unverified");
    button.append(el("span", mark.tag, "unsupported-tag unverified"));
    button.setAttribute("aria-label", r.name + mark.ariaSuffix);
    button.title = "参照用 · 意味論は未検証";
    return;
  }
  button.classList.add("unsupported");
  button.append(el("span", mark.tag, "unsupported-tag"));
  button.setAttribute("aria-label", r.name + mark.ariaSuffix);
  button.title = "参照用 · 操作は未対応";
}
function refArticle(r, expanded = false, heading = "h3") {
  // 高度モード基盤: バッジは3値ステータス（基盤 API の statusInfo）を正とする。
  // 単体テストのソース抽出環境では同一規則のフォールバックを使う。
  // supported／unsupported の文言とクラスは従来と完全に同一。
  let info;
  if (typeof itemStatus === "function" && typeof statusInfo === "function")
    info = statusInfo(itemStatus(r));
  else {
    let status = r.status
      ? r.status
      : r.supported === false
        ? "unsupported"
        : "supported";
    info =
      status === "unsupported"
        ? { badge: "参照用 · 操作は未対応", badgeClass: " unsupported" }
        : status === "unverified"
          ? { badge: "参照用 · 意味論は未検証", badgeClass: " unverified" }
          : { badge: "シミュレーション対応", badgeClass: "" };
  }
  let article = el("article", undefined, expanded ? "" : "ref-card");
  article.append(
    el("span", info.badge, "badge" + info.badgeClass),
    el(heading, r.name),
    el("pre", r.syntax),
    el("p", r.description),
    ...(r.returns ? [el("p", "戻り値：" + r.returns)] : []),
    // バッチ105（DUI-R33-01）: example を持たない項目では空のコード枠を
    // 描画しない（caution と同じ条件付き描画に揃える）。
    ...(r.example ? [el("pre", r.example)] : []),
    // R22-N26: caution が空なら空の要素自体を描画しない。
    ...(r.caution ? [el("p", r.caution, "caution")] : []),
  );
  if (r.source) {
    const source = el("a", "公式資料");
    source.href = r.source;
    source.target = "_blank";
    source.rel = "noopener noreferrer";
    article.append(source);
  }
  return article;
}
function showRef(name) {
  let r = reference.find((r) => r.name === name);
  if (!r) return;
  $("refDetail").replaceChildren(...refArticle(r, true).childNodes);
  if ($("practice").hidden) showView("practice");
  $("refDetail").scrollIntoView({
    behavior: preferredScrollBehavior(),
    block: "nearest",
  });
}
// 統合第1弾（B5 §3 の機構側要件）: 検索の索引には、項目名・分類・
// 説明・構文に加えて、高度項目が持つ到達性メタデータ（inventoryNames
// ＝束ねられた棚卸し名の配列、scan ＝コード上の短いトークン）も含める。
// これが無いと、束ね項目へ統合された棚卸し名（例: JS の
// DataView.prototype.buffer）で検索しても自項目に到達できない。
// メタデータを持たない基礎項目では従来と同一の文字列になる。
function refSearchText(r) {
  let parts = [r.name, r.category, r.description, r.syntax];
  if (Array.isArray(r.inventoryNames)) parts.push(...r.inventoryNames);
  if (typeof r.scan === "string") parts.push(r.scan);
  return parts.filter((x) => typeof x === "string").join(" ").toLowerCase();
}
// バッチ52: 重要度レベル（L1／L2／L3）による絞り込み。判定は
// ref-levels.js の referenceLevel を正とする。単体テストのソース抽出
// 環境（referenceLevel が無い・active が無い）では絞り込まない側に倒す
// （statusWithFallback と同じ作法）。
function refLevelMatches(r, lv) {
  if (lv === "all") return true;
  if (typeof referenceLevel !== "function" || !active) return true;
  return referenceLevel(active.id, r) === Number(lv);
}
function renderRefs() {
  let q = $("referenceSearch").value.toLowerCase();
  $("refList").replaceChildren();
  // バッチ53（BROWSER#1）: コード練習ビューの一覧・検索は、リファレンス
  // ビュー専用の状態／レベルフィルタを適用しない。練習ビューには
  // フィルタ UI が無く、非表示ビューの選択（特にレベル既定の「1」）が
  // 無言で漏れると、全項目の 95% 超が検索不能になり、レベル1が 0 件の
  // 種類（Power Automate クラウド）では一覧が常に空になるため。
  // レベル／状態の絞り込みはリファレンスビュー（fullRefs）だけの機能。
  for (let r of reference.filter((r) => refSearchText(r).includes(q))) {
    let b = el("button", r.name);
    applyReferenceOnlyMark(b, r);
    b.onclick = () => showRef(r.name);
    $("refList").append(b);
  }
  if (!$("refList").childElementCount)
    $("refList").append(el("p", "該当する項目はありません。"));
}
function fullRefs() {
  let q = $("fullSearch").value.toLowerCase();
  let f = $("refStatusFilter")?.value || "all";
  let lv = $("refLevelFilter")?.value || "all";
  $("fullReferences").replaceChildren();
  for (let r of reference.filter(
    (r) =>
      refSearchText(r).includes(q) &&
      (f === "all" || statusWithFallback(r) === f) &&
      refLevelMatches(r, lv),
  ))
    $("fullReferences").append(refArticle(r, false, "h2"));
  if (!$("fullReferences").childElementCount) {
    // バッチ53（BROWSER#1）: 絞り込みの結果 0 件のときは、項目自体が
    // 無いのか、選択中のレベル／状態で 0 件なのかを利用者に分かる
    // 文言で出す（レベル1が 0 件の種類では既定表示が無言で空に見えた）。
    let message = "該当する項目はありません。";
    const bySearch = reference.filter((r) => refSearchText(r).includes(q));
    const byStatus = bySearch.filter(
      (r) => f === "all" || statusWithFallback(r) === f,
    );
    const byLevel = bySearch.filter((r) => refLevelMatches(r, lv));
    // バッチ54（BROWSER-R11-01）：状態とレベルの両方が同時に検索
    // ヒットを除外する複合時は、片方の理由だけでは案内どおりに操作
    // しても 0 件が解消しないため、両方の理由と対処を併記する。
    // 単独フィルタ時の既存の案内（件数つき）はそのまま維持する。
    const statusBlocks =
      f !== "all" && bySearch.length > 0 && byStatus.length === 0;
    const levelBlocks =
      lv !== "all" && bySearch.length > 0 && byLevel.length === 0;
    if (statusBlocks && levelBlocks)
      message =
        `検索条件に一致する ${bySearch.length} 件の項目が、` +
        "選択中の状態とレベルの両方で除外されています。" +
        "状態の絞り込みを変更し、" +
        `レベルを「全レベル」にすると ${bySearch.length} 件表示されます。`;
    else if (byStatus.length && byLevel.length && lv !== "all" && f !== "all")
      // バッチ105（DUI-R33-03）: 状態単独・レベル単独ではヒットがあるのに
      // 交差だけが空のケース。従来の第2分岐は「選択中のレベルには該当
      // する項目がありません」と出し、レベル単独でヒットがある事実と
      // 食い違っていた。組合せが原因であることを正直に示す。
      message =
        "選択中の状態とレベルの組合せに該当する項目がありません。" +
        `レベルを「全レベル」にすると ${byStatus.length} 件表示されます。`;
    else if (byStatus.length && lv !== "all")
      message =
        `選択中のレベルには該当する項目がありません。` +
        `レベルを「全レベル」にすると ${byStatus.length} 件表示されます。`;
    else if (bySearch.length && f !== "all")
      message =
        "選択中の状態には該当する項目がありません。" +
        "状態の絞り込みを変更してください。";
    else if (!bySearch.length && reference.length && lv !== "all" && countByLevel(active.id, reference)[Number(lv)] === 0)
      // バッチ54（BROWSER-R11-01・派生ケース）：検索語が残っている
      // 限り全レベルでも 0 件になりうるため、「全項目が表示されます」
      // とは言わず、検索条件の変更も必要であることを併記する。
      message =
        `この種類にはレベル${lv}の項目がありません。` +
        "また、現在の検索条件に一致する項目もありません。" +
        "レベルを「全レベル」にしても、検索条件を変更しない限り項目は表示されません。";
    $("fullReferences").append(el("p", message));
  }
}
$("referenceSearch").oninput = renderRefs;
$("fullSearch").oninput = fullRefs;
// 高度モード基盤: 状態フィルタは保存しない（開くたび "all"）。
// fullRefs() と renderRefs() の両方へ適用する。
$("refStatusFilter").onchange = () => {
  renderRefs();
  fullRefs();
};
// バッチ52: レベルフィルタ（リファレンスビューの選択）も保存しない
// （開くたび既定のレベル1）。fullRefs() と renderRefs() の両方へ適用する。
$("refLevelFilter").onchange = () => {
  renderRefs();
  fullRefs();
};
// 現在の種類のカタログでの状態別・レベル別件数表示。
function updateRefStatusSummary() {
  let counts = countByStatus(reference);
  let levels = countByLevel(active.id, reference);
  $("refStatusSummary").textContent =
    "対応 " +
    counts.supported +
    " 件／未対応 " +
    counts.unsupported +
    " 件／未検証 " +
    counts.unverified +
    " 件（全 " +
    counts.total +
    " 件）・レベル1 " +
    levels[1] +
    " 件／レベル2 " +
    levels[2] +
    " 件／レベル3 " +
    levels[3] +
    " 件";
}
function renderGlossary() {
  $("glossaryList").replaceChildren();
  $("sideGlossary").replaceChildren();
  for (let [word, definition] of glossary) {
    let box = el("div");
    box.append(el("dt", word), el("dd", definition));
    $("glossaryList").append(box);
    const side = el("div");
    side.append(el("dt", word), el("dd", definition));
    $("sideGlossary").append(side);
  }
}
function updateUsed() {
  let names = [];
  let droppedNames = [];
  if (result) {
    let referenceNames = reference.map((r) => r.name),
      rawNames = refsInTrace(paths[current]);
    // バッチ105（DUI-R33-02）: 束ね項目の棚卸し名（inventoryNames）から
    // 項目名への写像も解決に使う（例: String.prototype.slice は
    // Array.prototype.slice の項目に束ねられている）。
    let inventoryMap = {};
    for (let r of reference)
      if (Array.isArray(r.inventoryNames))
        for (let inv of r.inventoryNames) inventoryMap[inv] = r.name;
    names = usedTraceNames(rawNames, referenceNames, inventoryMap);
    droppedNames = rawNames.filter(
      (n) => !resolveReferenceName(n, referenceNames, inventoryMap),
    );
    if (droppedNames.length)
      console.info(
        "使用中チップに表示できない参照：" + droppedNames.join(", "),
      );
    $("usedScope").textContent = "表示中のパス";
  } else {
    names = active.scan($("editor").value);
    // 統合第1弾: scan 結果にフックの注記（CFN の台帳外タイプ注記等）が
    // 付いている場合はそちらを表示し、無ければ前の注記を消す（配列の
    // notes プロパティ。結果が無い状態では scan 側が注記の正）。
    renderResultNotes(Array.isArray(names) ? names.notes : null);
    $("usedScope").textContent = "コード全体";
  }
  $("used").replaceChildren();
  for (let name of names) {
    let b = el("button", name, "chip");
    applyReferenceOnlyMark(
      b,
      reference.find((r) => r.name === name),
    );
    b.onclick = () => showRef(name);
    $("used").append(b);
  }
  if (!names.length)
    $("used").append(el("span", "該当する項目はありません。", "muted"));
  // バッチ105（DUI-R33-02）: 解決できなかった参照名は無言で落とさず、
  // 対応付けできないことを画面にも正直に表示する（従来は console のみ）。
  if (droppedNames.length)
    $("used").append(
      el(
        "span",
        "項目に対応付けできない参照：" + droppedNames.join(", "),
        "muted unresolved-refs",
      ),
    );
}
function jumpLine(line, nodeId) {
  if (nodeId && editorPlugin?.highlight) {
    editorPlugin.highlight(nodeId);
    return;
  }
  let editor = $("editor"),
    lines = editor.value.split("\n"),
    start = lines.slice(0, line - 1).reduce((n, s) => n + s.length + 1, 0);
  editor.focus({ preventScroll: true });
  editor.setSelectionRange(start, start + (lines[line - 1] || "").length);
  let lh = parseFloat(getComputedStyle(editor).lineHeight);
  editor.style.paddingBottom = editor.clientHeight + "px";
  $("lineNumbers").style.paddingBottom = editor.clientHeight + "px";
  editor.scrollTop = Math.max(0, (line - 1) * lh);
  syncScroll();
  editor.scrollIntoView({
    behavior: preferredScrollBehavior(),
    block: "center",
  });
}
function errorDescription(error) {
  const { category, message } = error;
  return category && category !== "エラー" && !message.startsWith(category + "：") ? category + "：" + message : message;
}
// 統合第1弾: 高度エンジンフック（CloudFormation の台帳外タイプ注記等）
// が結果や scan に付けた注記（notes）の描画。注記は成否・パス・エラー
// に影響しない告知であり、常時表示する（バッチ52の単一モード化で、
// 旧・簡易モードだけ基礎の見た目を保つ分岐は廃止した）。
// notes が無い・空なら枠ごと隠す。
function renderResultNotes(notes) {
  const box = $("resultNotes");
  if (!box) return;
  const list = Array.isArray(notes)
    ? notes.filter((n) => typeof n === "string" && n)
    : [];
  box.replaceChildren();
  box.hidden = !list.length;
  for (let note of list) box.append(el("p", note));
}
function applyResult(r) {
  result = r;
  paths = [...r.paths];
  current = 0;
  sortPaths();
  const previousId = drafts[active.id]?.pathId;
  if (previousId !== undefined) {
    let at = paths.findIndex((p) => p.id === previousId);
    if (at >= 0) current = at;
  }
  $("run").disabled = false;
  // 統合第1弾: フックが結果へ付けた注記（あれば）をステータス下に表示。
  renderResultNotes(r.notes);
  if (r.error) {
    $("resultStatus").textContent = `${r.error.line}行：${errorDescription(r.error)}`;
    $("trace").replaceChildren();
    let li = el("li", undefined, "error"),
      b = el("button", `${r.error.line}行へ移動`);
    b.onclick = () => jumpLine(r.error.line);
    li.append(b);
    $("trace").append(li);
    $("pathNav").hidden = true;
    $("outputs").replaceChildren();
    $("limit").hidden = true;
    $("final").textContent = finalErrorMessage(r.error);
    updateUsed();
    return;
  }
  if (!paths.length) {
    $("trace").replaceChildren();
    $("outputs").replaceChildren();
    $("final").textContent =
      "説明する処理がありません。コードまたはフローを入力してください。";
  }
  $("pathNav").hidden = !paths.length;
  // A-N5: 打ち切りの事実と詳細は視覚表示 (#limit) だけでなく、
  // live region (#resultStatus) の文言にも含め、支援技術へ伝える。
  const limitText = r.truncated
    ? `最大${r.limits?.paths ?? LIMITS.paths}件までです。すべての分岐パスは表示されていません。${r.reasons?.join("、") || "探索上限"}により打ち切りました。`
    : "";
  $("resultStatus").textContent =
    `${paths.length}件のパス · ${active.model.title}に基づく説明` +
    (limitText ? `。${limitText}` : "");
  $("limit").hidden = !r.truncated;
  if (r.truncated) $("limit").textContent = limitText;
  renderPath();
}
// FIX-PYTHON-FLOW: ウォッチドッグは2段階に分ける。高度モードの有効化
// （高度データの読み込み）は有限の読み込み作業であり、part 数の多い
// 種別（Python は186ファイル）では読み込みだけで実行本体の上限を
// 超えてしまうため、読み込み専用の上限を別に持つ。Worker が
// 「activated」を返した時点で実行本体用の上限へ切り替える。
// バッチ72（UC-G01-R29-01 裁定）：実行本体の上限は 2,500ms から
// 120,000ms へ引き上げた。エンジン側の打ち切りはバッチ71で処理量
// ベース（決定的）に移行済みで、正規プログラムの完走・打ち切り結果は
// 機械速度に依存しない一方、実測では正規の完走に本VM（1.5共有CPU・
// 無負荷）でも Python 10分岐列挙 2,052ms、負荷下では VBA の
// 2,000パス打ち切り到達まで約47秒を要し、2,500ms の壁時計では
// エンジンの決定的な結果が利用者に届く前にブラウザ側で打ち切られて
// いた。処理量ベースのウォッチドッグは、Worker の simulate が同期的で
// 進捗通知の経路が無いため UI 層では実装できない（エンジン側に進捗
// コールバックを通す別途の基盤変更が必要）。したがって本上限は
// 「エンジン欠陥による無限実行への最後の砦」に役割を限定し、実測の
// 正規所要を大きく上回る値にした。超過時の文言（解析時間の上限）は
// 従来どおり正直なため変更しない。
const RUN_WATCHDOG_MS = 120000,
  ACTIVATION_WATCHDOG_MS = 30000;
function armWatchdog(ms) {
  clearTimeout(watchdog);
  watchdog = setTimeout(() => {
    worker?.terminate();
    worker = null;
    workerKey = null;
    workerBusy = false;
    $("run").disabled = false;
    $("resultStatus").textContent =
      "解析時間の上限で停止しました。コードを小さくして再実行してください。";
  }, ms);
}
function run() {
  // R7-128: アクション欄に未反映の不正入力がある間は、古い値で正常実行
  // せず、エラーを状態欄に残したまま実行を抑止する。
  if (editorPlugin?.hasPendingError?.()) {
    $("run").disabled = false;
    $("resultStatus").textContent =
      editorPlugin.getPendingError() +
      "（アクション欄の入力が未反映のため実行しませんでした）";
    return;
  }
  clearTimeout(timer);
  clearTimeout(watchdog);
  let id = ++request;
  $("run").disabled = true;
  $("resultStatus").textContent = "コードを解析しています…";
  let code = normalizeLineEndings($("editor").value),
    model;
  try {
    model = getModel();
  } catch (e) {
    $("run").disabled = false;
    $("resultStatus").textContent = e.message;
    return;
  }
  // バッチ191: ImageJ で取り込み画像がある場合に限り、モデルのコピーで
  // images[0] を取り込み画像（data つき）へ差し替えて Worker へ渡す。
  // 元の model オブジェクトとモデル JSON テキストは変更しない（下書き
  // 保存にも影響させない）。元の images[1..] はそのまま残す。
  if (active.id === "imagej" && ijImage) {
    const rest = Array.isArray(model?.images) ? model.images.slice(1) : [];
    model = { ...model, images: [ijImportedImage(), ...rest] };
  }
  // 統合第1弾: Worker 内でも高度エンジンを有効化できるよう、カタログ
  // 適用の成否を渡す（メインスレッドの有効化状態は Worker に引き継が
  // れないため）。バッチ52: モード分岐は廃止し、有効化は常時試みる。
  const advancedRun = !catalogFailed,
    key = active.id + "|advanced";
  try {
    // FIX-PYTHON-FLOW: Worker は種類が同じで、かつ実行中でなければ
    // 再利用する（高度エンジンの有効化を Worker 内に残し、実行のたびに
    // 読み込み直さない）。キーが違う場合と、実行中の再実行（従来どおり
    // 打ち切る）の場合だけ作り直す。
    if (!worker || workerKey !== key || workerBusy) {
      worker?.terminate();
      worker = new Worker(new URL("./worker.js", import.meta.url), {
        type: "module",
      });
      workerKey = key;
      workerBusy = false;
      worker.onmessage = ({ data }) => {
        if (data.phase === "activated") {
          // 読み込みが終わった合図。ここからは実行本体だけが残る
          // ので、ウォッチドッグを実行本体用の上限へ切り替える。
          if (data.id === request) armWatchdog(RUN_WATCHDOG_MS);
          return;
        }
        // 結果が返れば Worker は空き状態に戻る（古い実行の結果でも
        // 同じ）。表示への反映は現在の request のものだけに行う。
        workerBusy = false;
        if (data.id !== request) return;
        clearTimeout(watchdog);
        applyResult(data.result);
      };
      worker.onerror = () => {
        clearTimeout(watchdog);
        worker?.terminate();
        worker = null;
        workerKey = null;
        workerBusy = false;
        $("run").disabled = false;
        // P-N1 副次表面: onerror は開始失敗だけでなく実行中の異常終了
        // （メモリ不足で Worker が死ぬ場合など）でも発火する。「開始でき
        // ません」「開き直してください」という原因と合わない文言にせず、
        // どちらの場合でも成り立つ案内にする。
        $("resultStatus").textContent =
          "解析用Workerでエラーが発生しました。コードを小さくして再実行してください。";
      };
    }
    workerBusy = true;
    worker.postMessage({
      id,
      code,
      model,
      typeId: active.id,
    });
    // 有効化（読み込み）がある間はまず読み込み用の上限で見張り、
    // 「activated」の合図で実行本体用の上限（従来値）へ切り替える。
    // カタログ適用に失敗している場合は Worker 側も有効化できないため、
    // 最初から実行本体用の上限にする。
    armWatchdog(advancedRun ? ACTIVATION_WATCHDOG_MS : RUN_WATCHDOG_MS);
  } catch (e) {
    workerBusy = false;
    $("run").disabled = false;
    $("resultStatus").textContent =
      "この環境ではWorkerが使えません。HTTP(S)で開いてください。";
  }
  save();
}
function sortPaths() {
  let id = paths[current]?.id;
  let mode = $("sort").value;
  paths.sort((a, b) =>
    mode === "long"
      ? b.trace.length - a.trace.length || a.id - b.id
      : mode === "short"
        ? a.trace.length - b.trace.length || a.id - b.id
        : a.id - b.id,
  );
  current = Math.max(
    0,
    paths.findIndex((p) => p.id === id),
  );
}
function renderPath() {
  let p = paths[current];
  if (!p) return;
  $("counter").textContent = `${current + 1} / ${paths.length}`;
  $("pathNumber").value = String(current + 1);
  $("first").disabled = $("prev").disabled = current === 0;
  $("last").disabled = $("next").disabled = current === paths.length - 1;
  $("trace").replaceChildren();
  for (let t of p.trace) {
    let li = el("li", undefined, t.kind),
      b = el("button");
    b.append(el("span", `L${t.line}`, "line"), el("span", t.category ? errorDescription({ category: t.category, message: t.text }) : t.text));
    b.onclick = () => jumpLine(t.line, t.nodeId);
    li.append(b);
    $("trace").append(li);
  }
  $("outputs").replaceChildren();
  if (p.outputs.length) {
    let box = el("div", undefined, "output-box");
    box.append(el("h3", "出力"));
    for (let o of p.outputs) {
      const entry = el(o.line ? "button" : "div", `${o.channel}  ${o.text}`);
      if (o.line) {
        entry.className = "output-link";
        entry.onclick = () => jumpLine(o.line);
        entry.setAttribute("aria-label", `${o.channel} ${o.text}：${o.line}行へ移動`);
      }
      box.append(entry);
    }
    $("outputs").append(box);
  }
  $("final").replaceChildren();
  if (p.error)
    $("final").append(
      el("p", `${p.error.line}行で停止：${errorDescription(p.error)}`, "notice"),
    );
  if (p.trace.some((t) => t.kind === "limit"))
    $("final").append(
      el(
        "p",
        "表示を打ち切った時点の状態です。終了後の状態は確定していません。",
        "notice",
      ),
    );
  let grid = el("div", undefined, "state-grid");
  for (let { title, entries } of p.groups || []) {
    let group = el("div");
    group.append(el("h3", title));
    let dl = el("dl");
    for (let [name, v] of entries) {
      let row = el("div", undefined, "state-row");
      row.append(el("dt", name), el("dd", formatValue(v)));
      dl.append(row);
    }
    if (!entries.length) group.append(el("p", "なし", "muted"));
    group.append(dl);
    grid.append(group);
  }
  $("final").append(grid);
  renderCharts(p);
  renderImages(p);
  updateUsed();
  save();
}
// バッチ185: 表示中パスの charts を #panelChart に描く。charts が無い
// パスではパネルごと隠す。chart の note はパネル内の注記として出す。
// パネルは下スロットの #panelFinal の後ろに固定で、スロット移動対象外。
function renderCharts(p) {
  const panel = $("panelChart"),
    list = $("chartList");
  if (!panel || !list) return;
  const charts = Array.isArray(p?.charts) ? p.charts : [];
  list.replaceChildren();
  panel.hidden = charts.length === 0;
  if (!charts.length) return;
  for (const spec of charts) {
    const item = el("div", undefined, "chart-item");
    const canvas = document.createElement("canvas");
    canvas.className = "chart-canvas";
    canvas.setAttribute(
      "aria-label",
      spec?.title ? `グラフ: ${spec.title}` : "グラフ",
    );
    item.append(canvas);
    if (spec?.note) item.append(el("p", String(spec.note), "chart-note"));
    list.append(item);
  }
  // 表示状態で寸法を確定させてから描く（hidden 中は clientWidth が 0）。
  for (let i = 0; i < charts.length; i++)
    drawChart(list.children[i].querySelector("canvas"), charts[i]);
  // グラフの高さ設定があるときは下スロット合計へ反映し直す
  // （レイアウト初期化前は TDZ のため try で守る）。
  try {
    if (layoutSettings) applyLayout(layoutSettings);
  } catch {}
}
// バッチ191: ImageJ の画像取り込み（#panelImage）。取り込んだ画像は
// 8ビットグレースケールの画素配列（data、行優先）として保持し、実行時に
// run() がモデルのコピーへ差し替える。ijImage 自体は下書きへ保存しない。
let ijImage = null;
function ijImportedImage() {
  return {
    title: ijImage.title,
    w: ijImage.w,
    h: ijImage.h,
    bit: 8,
    channels: 1,
    slices: 1,
    frames: 1,
    slice: 1,
    buckets: null,
    thr: null,
    pix: {},
    kind: "グレースケール",
    data: [...ijImage.data],
  };
}
function ijDrawPreview() {
  const canvas = $("ijBefore");
  if (!canvas) return;
  if (!ijImage) {
    canvas.hidden = true;
    return;
  }
  canvas.width = ijImage.w;
  canvas.height = ijImage.h;
  canvas.hidden = false;
  const ctx = canvas.getContext("2d");
  const img = ctx.createImageData(ijImage.w, ijImage.h);
  for (let i = 0; i < ijImage.data.length; i++) {
    const v = ijImage.data[i];
    img.data[i * 4] = v;
    img.data[i * 4 + 1] = v;
    img.data[i * 4 + 2] = v;
    img.data[i * 4 + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
}
function ijSetImage(title, w, h, data) {
  ijImage = { title, w, h, data };
  ijDrawPreview();
  $("ijClear").hidden = false;
  $("ijStatus").textContent =
    `${title}（${w}×${h}、8ビットグレースケールに変換しました）`;
}
async function ijLoadFile(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    await new Promise((resolve, reject) => {
      img.onload = resolve;
      img.onerror = () => reject(new Error("decode"));
      img.src = url;
    });
    // 長い辺 512px を上限に縮小してから画素を読む（実画像の処理量上限に
    // 収めるため。拡大はしない）。
    const scale = Math.min(
      1,
      512 / Math.max(img.naturalWidth, img.naturalHeight),
    );
    const w = Math.max(1, Math.round(img.naturalWidth * scale)),
      h = Math.max(1, Math.round(img.naturalHeight * scale));
    const work = document.createElement("canvas");
    work.width = w;
    work.height = h;
    const ctx = work.getContext("2d");
    ctx.drawImage(img, 0, 0, w, h);
    const rgba = ctx.getImageData(0, 0, w, h).data;
    const data = new Array(w * h);
    // ImageJ 既定の RGB→グレースケール変換（加重なし）: (R+G+B)/3。
    for (let i = 0; i < w * h; i++)
      data[i] = Math.round((rgba[i * 4] + rgba[i * 4 + 1] + rgba[i * 4 + 2]) / 3);
    ijSetImage(file.name, w, h, data);
  } catch {
    $("ijStatus").textContent =
      "画像を読み込めませんでした。別の画像ファイルを選んでください。";
  } finally {
    URL.revokeObjectURL(url);
  }
}
$("ijFile").onchange = (e) => {
  const file = e.target.files?.[0];
  if (file) ijLoadFile(file);
};
$("ijSample").onclick = () => {
  // 決定的なテストパターン（128×96）: 左→右の水平グラデーション、中央
  // 付近の白い円、右下の黒い矩形、下部の階調ステップ。外部素材は使わない。
  const w = 128,
    h = 96,
    data = new Array(w * h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      let v = Math.round((x / (w - 1)) * 255);
      if (y >= h - 16) v = Math.floor(x / (w / 8)) * 36;
      data[y * w + x] = v;
    }
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const dx = x - 46,
        dy = y - 38;
      if (dx * dx + dy * dy <= 16 * 16) data[y * w + x] = 255;
    }
  for (let y = 54; y < 78; y++)
    for (let x = 92; x < 120; x++) data[y * w + x] = 0;
  ijSetImage("sample.png", w, h, data);
};
$("ijClear").onclick = () => {
  ijImage = null;
  $("ijFile").value = "";
  $("ijClear").hidden = true;
  $("ijStatus").textContent = "";
  ijDrawPreview();
  $("ijResultList").replaceChildren();
};
// バッチ191: 表示中パスの images（data を持つ画像だけが index.js 側で
// 組み立てられる）を #ijResultList へ実寸 Canvas で描く。8ビットは値
// そのまま、16/32ビットは data の最小〜最大を 0〜255 へ表示換算、
// 24ビット（RGB 詰め込み）は成分へ展開する（いずれも表示用）。
function renderImages(p) {
  const list = $("ijResultList");
  if (!list) return;
  list.replaceChildren();
  const images = Array.isArray(p?.images) ? p.images : [];
  for (const im of images) {
    if (!im || !Array.isArray(im.data)) continue;
    const item = el("div", undefined, "image-result-item");
    item.append(el("h3", String(im.title ?? ""), "image-result-title"));
    const canvas = document.createElement("canvas");
    canvas.className = "image-canvas";
    canvas.width = im.w;
    canvas.height = im.h;
    canvas.setAttribute(
      "aria-label",
      im.title ? `結果画像: ${im.title}` : "結果画像",
    );
    const ctx = canvas.getContext("2d");
    const img = ctx.createImageData(im.w, im.h);
    let min = Infinity,
      max = -Infinity;
    if (im.bit === 16 || im.bit === 32)
      for (const v of im.data) {
        if (v < min) min = v;
        if (v > max) max = v;
      }
    for (let i = 0; i < im.data.length; i++) {
      const v = im.data[i];
      let r, g, b;
      if (im.bit === 24) {
        r = (v >> 16) & 255;
        g = (v >> 8) & 255;
        b = v & 255;
      } else if (im.bit === 16 || im.bit === 32) {
        r = g = b =
          max > min ? Math.round(((v - min) / (max - min)) * 255) : 0;
      } else {
        r = g = b = Math.max(0, Math.min(255, Math.round(v)));
      }
      img.data[i * 4] = r;
      img.data[i * 4 + 1] = g;
      img.data[i * 4 + 2] = b;
      img.data[i * 4 + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    item.append(canvas);
    list.append(item);
  }
}
let chartResizeTimer = null;
window.addEventListener("resize", () => {
  clearTimeout(chartResizeTimer);
  chartResizeTimer = setTimeout(() => {
    const p = paths[current];
    if (p && Array.isArray(p.charts) && p.charts.length) renderCharts(p);
  }, 150);
});
function navigate(n) {
  if (!paths.length) return;
  current = Math.min(paths.length - 1, Math.max(0, n));
  renderPath();
}
$("first").onclick = () => navigate(0);
$("last").onclick = () => navigate(paths.length - 1);
$("prev").onclick = () => navigate(current - 1);
$("next").onclick = () => navigate(current + 1);
$("jump").onclick = () => {
  let text = $("pathNumber").value.trim();
  if (!text || !/^[-+]?\d+(?:\.\d+)?$/.test(text)) return;
  let n = Number(text);
  if (!Number.isNaN(n)) navigate(Math.trunc(n) - 1);
};
$("pathNumber").onkeydown = (e) => {
  if (e.key === "Enter") $("jump").click();
};
$("sort").onchange = () => {
  sortPaths();
  renderPath();
};
$("run").onclick = run;
$("auto").onchange = () => {
  save();
  if ($("auto").checked) run();
  else clearTimeout(timer);
};
// バッチ53（ST-06）: エディタへの直接入力はアクション欄以外からの
// コード置換なので、古い未反映エラーは破棄してから changed() する
// （アクション欄自身の commit は setCode 経由で oninput を発火しない）。
$("editor").oninput = () => {
  editorPlugin?.clearPendingErrors?.();
  changed();
};
$("editor").onscroll = syncScroll;
$("editor").onkeydown = (e) => {
  if (e.key === "Escape") {
    e.target.dataset.tabEscape = "1";
    return;
  }
  if (e.key === "Tab" && e.target.dataset.tabEscape === "1") {
    delete e.target.dataset.tabEscape;
    return;
  }
  if (e.key === "Tab") {
    e.preventDefault();
    let a = e.target.selectionStart,
      b = e.target.selectionEnd;
    e.target.setRangeText("    ", a, b, "end");
    changed();
  }
  if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
    e.preventDefault();
    run();
  }
};
$("resetModel").onclick = () => {
  fillSheet();
  changed();
};
async function importFile(file) {
  if (!file) return;
  const targetId = active.id,
    editVersion = request,
    extensions = [...active.extensions];
  try {
    if (file.size > MAX_FILE_BYTES) throw Error("ファイルは300KB以内にしてください。");
    let buffer = await file.arrayBuffer();
    if (active.id !== targetId || request !== editVersion) {
      $("resultStatus").textContent =
        "取込中に言語・ツールまたは下書きが変わりました。もう一度取り込んでください。";
      return;
    }
    let { text, encoding } = decodeFile(buffer, file.name, extensions);
    if (
      !window.confirm(
        `ファイル：${file.name}\n文字コード：${encoding}\n${text.split("\n").length}行\n現在のコードを上書きして取り込みますか？`,
      )
    )
      return;
    templateId = "";
    pendingTemplateId = "";
    draftKey = "";
    $("template").value = "";
    renderExplanation(null);
    $("editor").value = text;
    // バッチ53（ST-06）: ファイル取込もコード置換なので未反映エラーを破棄する。
    editorPlugin?.clearPendingErrors?.();
    changed();
    $("resultStatus").textContent =
      `${file.name}（${encoding}）を取り込みました`;
    if ($("auto").checked) run();
  } catch (e) {
    window.alert(e.message);
  } finally {
    $("file").value = "";
  }
}
$("import").onclick = () => $("file").click();
$("file").onchange = (e) => importFile(e.target.files[0]);
$("dropzone").ondragover = (e) => {
  e.preventDefault();
  $("dropzone").classList.add("drag-over");
};
$("dropzone").ondragleave = () => $("dropzone").classList.remove("drag-over");
$("dropzone").ondrop = (e) => {
  e.preventDefault();
  $("dropzone").classList.remove("drag-over");
  if (e.dataTransfer.files.length !== 1) {
    alert("ファイルは1つずつ取り込んでください。");
    return;
  }
  importFile(e.dataTransfer.files[0]);
};
$("download").onclick = () => {
  let blob = new Blob(["\uFEFF" + $("editor").value], {
      type: "text/plain;charset=utf-8",
    }),
    url = URL.createObjectURL(blob),
    a = el("a");
  a.href = url;
  a.download =
    "practice" +
    (active.fileExtension?.($("editor").value) || active.extensions[0]);
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
// 収録範囲の開示文。文面は常時表示し、高度データの一部が読み込め
// なかった場合だけ末尾に注記を付ける。
function renderCoverageNote() {
  let note = COVERAGE_NOTE;
  if (catalogFailed)
    note += "（高度データの一部を読み込めませんでした）";
  $("coverageNote").textContent = note;
}
// バッチ52: 現在種類のカタログを再構築する。単一モード化に伴い、
// 常に loadAdvanced を await し、mergeCatalog の結果を使う。
// 読み込み中は基礎カタログの表示のまま待ち（偽の件数や項目を出さない）、
// 完了後に差し替える。世代カウンタで、種類切替が連続した場合の古い
// 非同期結果による上書きを防ぐ。エディタのコード文字列は変更しない。
async function applyCatalog() {
  let generation = ++catalogGeneration;
  let target = active;
  let loaded = null,
    loadError = false;
  try {
    loaded = await loadAdvanced(target);
  } catch {
    loadError = true;
  }
  // 読み込み中に種類が変わっていたら、この結果は破棄する。
  if (generation !== catalogGeneration || active !== target) return;
  if (loadError || (loaded?.failed && loaded.failed.length)) {
    // 契約 §7.1（advanced-interface.md）: 読み込み失敗（failed）がある場合は
    // 部分合成せず、基礎カタログのみで動作する（監査 D-1 の是正）。
    // 失敗の事実は catalogFailed 経由で coverageNote の注記に表示する。
    catalogFailed = true;
    reference = target.reference;
    templates = target.templates;
    glossary = target.glossary || [];
  } else {
    let merged = mergeCatalog(
      {
        reference: target.reference,
        templates: target.templates,
        glossary: target.glossary || [],
      },
      loaded,
    );
    // 統合第1弾: エンジン拡張フック（契約 第5章(e)）の接続。合成が
    // 成功した場合に限り、ローダーが返した engineModule の
    // applyAdvancedEngine(definition, merged) を1回呼ぶ。フックは
    // 冪等であることが各ブロックの前提（有効化フラグ／登録／包みの
    // 二重適用ガード）。フックが例外を投げた場合は、高度側が半端に
    // 有効化された状態を避けるため、読み込み失敗と同じ扱い（基礎
    // カタログのみ＋失敗注記）に倒す。
    let hookFailed = false;
    const engineModule = loaded?.engineModule;
    if (engineModule && typeof engineModule.applyAdvancedEngine === "function") {
      try {
        const hooked = engineModule.applyAdvancedEngine(target, merged);
        // 戻り値で包んだ定義を返すフック（現行ブロックでは不在だが
        // 契約上ありうる）にも追従する：scan／simulate だけを引き継ぐ。
        if (hooked && hooked !== target) {
          if (typeof hooked.scan === "function") target.scan = hooked.scan;
          if (typeof hooked.simulate === "function")
            target.simulate = hooked.simulate;
        }
      } catch {
        hookFailed = true;
      }
    }
    if (merged.problems?.length)
      console.info(
        "高度カタログの合成で契約違反を検出しました：" +
          merged.problems.map((p) => `${p.kind}:${p.name}`).join(", "),
      );
    if (hookFailed) {
      catalogFailed = true;
      reference = target.reference;
      templates = target.templates;
      glossary = target.glossary || [];
    } else {
      catalogFailed = false;
      reference = merged.reference;
      templates = merged.templates;
      glossary = merged.glossary || [];
      // バッチ53（ST-04）: 合成済みカタログが確定した時点で、基礎一覧
      // だけでは照合できなかった記録済みテンプレート選択を復元する。
      // 合成済み一覧にも無ければ、ここで初めて復元待ちを落とす。
      if (pendingTemplateId) {
        if (templates.some((t) => t.id === pendingTemplateId))
          templateId = pendingTemplateId;
        pendingTemplateId = "";
      }
    }
  }
  // 統合第1弾: 種類側の scan／名前解決が「いま有効なカタログ」を参照
  // するための機構側の差し込み（cmd／UI.Vision／Python が利用する。
  // 未設定のまま使う単体テスト環境では各種類の従来動作になる）。
  target.__catalogReference = reference;
  renderCoverageNote();
  // 再構築後のカタログに現在のテンプレートが無ければ選択を外す
  // （解説は消すが、エディタのコード文字列は変更しない）。
  if (templateId && !templates.some((t) => t.id === templateId))
    templateId = "";
  renderTemplates();
  $("template").value = templateId;
  renderGlossary();
  renderRefs();
  fullRefs();
  updateRefStatusSummary();
  renderExplanation(
    templateId ? templates.find((t) => t.id === templateId) : null,
  );
  // チップの状態タグを新しいカタログで付け直すため再解析する。
  run();
}
// 設定ビュー（レイアウト）: パネルの配置（横／下スロット＋スロット内の
// 順序）とスロットの大きさを、専用キー programming-practice-layout-v1 に
// 保存し、練習ビューへ即時反映する。下書きの保存には干渉しない。
let layoutSettings = getLayoutSettings();
const LAYOUT_PANEL_ELEMENTS = {
  trace: () => $("panelTrace"),
  used: () => $("panelUsed"),
  final: () => $("panelFinal"),
};
const LAYOUT_PANEL_LABELS = {
  trace: "コードの動き",
  // バッチ53（ST-09）: 練習ビューの実見出し（index.html の「使用中の項目」。
  // 関数以外の項目も含むため一般化済み）に合わせる。
  used: "使用中の項目",
  final: "終わったときの状態",
};
// スライダーが「標準（大きさ未設定）」のときに表示位置へ置く名目値。
const LAYOUT_SIZE_NOMINAL = {
  sideWidthPct: 25,
  editor: 300,
  trace: 250,
  final: 160,
  chart: 280,
  image: 280,
};
// パネルごとの高さスライダーの配線定義（キー／要素 ID 接頭辞／CSS 変数）。
const LAYOUT_HEIGHT_CONTROLS = [
  { key: "editor", id: "layoutEditorHeight", cssVar: "--editor-h" },
  { key: "trace", id: "layoutTraceHeight", cssVar: "--trace-h" },
  { key: "final", id: "layoutFinalHeight", cssVar: "--final-h" },
  { key: "chart", id: "layoutChartHeight", cssVar: "--chart-h" },
  { key: "image", id: "layoutImageHeight", cssVar: "--image-h" },
];
// 下スロットに片方だけ高さ設定があるとき、もう一方の最小高さ
// （layout.js の PANEL_HEIGHT_RANGES の下限と一致させる）。
const LAYOUT_PANEL_MIN_HEIGHT = { trace: 200, final: 160, chart: 160, image: 160 };
// 下スロット名目合計（片方だけ設定があるときの床）とスロット内 gap。
const LAYOUT_BOTTOM_NOMINAL_TOTAL = 420;
const LAYOUT_BOTTOM_GAP_PX = 12;
function applyLayout(settings) {
  const side = $("sideSlot"),
    bottom = $("bottomSlot");
  for (const id of settings.slots.side)
    side.appendChild(LAYOUT_PANEL_ELEMENTS[id]());
  for (const id of settings.slots.bottom)
    bottom.appendChild(LAYOUT_PANEL_ELEMENTS[id]());
  side.hidden = settings.slots.side.length === 0;
  bottom.hidden = settings.slots.bottom.length === 0;
  const workspace = document.querySelector(".workspace");
  if (settings.sideWidthPct == null) workspace.style.removeProperty("--side-w");
  else workspace.style.setProperty("--side-w", settings.sideWidthPct + "%");
  const heights = settings.panelHeightsPx;
  for (const { key, cssVar } of LAYOUT_HEIGHT_CONTROLS) {
    if (heights[key] == null) workspace.style.removeProperty(cssVar);
    else workspace.style.setProperty(cssVar, heights[key] + "px");
    workspace.classList.toggle("has-" + key + "-size", heights[key] != null);
  }
  workspace.classList.toggle(
    "has-panel-heights",
    heights.trace != null ||
      heights.final != null ||
      heights.chart != null ||
      heights.image != null,
  );
  workspace.classList.toggle("has-editor-size", heights.editor != null);
  // 下スロット行の高さ: スロット内の trace／final の設定から合計を出す。
  // 両方設定ありは合計＋gap、片方だけならもう一方の最小高さを確保した
  // 床つき合計、対象パネルが下スロットに無い／両方未設定なら標準配分。
  // chart はスロット移動対象外で下スロット末尾に固定。表示中のみ合計へ
  // 数える（非表示時は高さを占有しない）。
  const chartPanel = $("panelChart");
  const bottomPanels = ["trace", "final"].filter((id) =>
    settings.slots.bottom.includes(id),
  );
  if (chartPanel && !chartPanel.hidden) bottomPanels.push("chart");
  // バッチ191: 画像パネルもグラフと同じく下スロット末尾固定で、表示中
  // のみ合計へ数える。
  const imagePanel = $("panelImage");
  if (imagePanel && !imagePanel.hidden) bottomPanels.push("image");
  const bottomHeights = bottomPanels.filter((id) => heights[id] != null);
  if (bottomHeights.length === 0) {
    workspace.style.removeProperty("--bottom-total");
  } else if (bottomPanels.length === 1) {
    workspace.style.setProperty(
      "--bottom-total",
      heights[bottomPanels[0]] + "px",
    );
  } else if (bottomHeights.length === bottomPanels.length) {
    const total =
      bottomPanels.reduce((sum, id) => sum + heights[id], 0) +
      LAYOUT_BOTTOM_GAP_PX * (bottomPanels.length - 1);
    workspace.style.setProperty("--bottom-total", total + "px");
  } else {
    const setTotal = bottomHeights.reduce((sum, id) => sum + heights[id], 0);
    const unsetMin = bottomPanels
      .filter((id) => heights[id] == null)
      .reduce((sum, id) => sum + LAYOUT_PANEL_MIN_HEIGHT[id], 0);
    workspace.style.setProperty(
      "--bottom-total",
      Math.max(
        LAYOUT_BOTTOM_NOMINAL_TOTAL,
        setTotal + unsetMin + LAYOUT_BOTTOM_GAP_PX * (bottomPanels.length - 1),
      ) + "px",
    );
  }
  document
    .querySelector(".left-column")
    .classList.toggle("no-bottom", settings.slots.bottom.length === 0);
  const rightColumn = document.querySelector(".right-column");
  rightColumn.classList.toggle("no-side", settings.slots.side.length === 0);
  rightColumn.classList.toggle(
    "side-tall",
    settings.slots.side.some((id) => id !== "used"),
  );
  // 狭幅（単列）では下スロット→横スロットの順に、設定どおりの順序で並べる
  // （761px 以上ではスロット内の DOM 順がそのまま効くため影響しない）。
  [...settings.slots.bottom, ...settings.slots.side].forEach((id, i) => {
    LAYOUT_PANEL_ELEMENTS[id]().style.order = String(3 + i);
  });
}
function renderSlotList(list, slot, ids) {
  list.replaceChildren();
  if (!ids.length) {
    list.append(el("li", "（なし）", "slot-empty"));
    return;
  }
  const other = slot === "side" ? "bottom" : "side";
  ids.forEach((id, i) => {
    const row = el("li", undefined, "slot-row");
    row.append(el("span", LAYOUT_PANEL_LABELS[id], "slot-row-name"));
    const up = el("button", "上へ");
    up.type = "button";
    up.disabled = i === 0;
    up.onclick = () => swapLayoutPanels(slot, i, i - 1);
    const down = el("button", "下へ");
    down.type = "button";
    down.disabled = i === ids.length - 1;
    down.onclick = () => swapLayoutPanels(slot, i, i + 1);
    const move = el("button", other === "side" ? "横スロットへ" : "下スロットへ");
    move.type = "button";
    move.onclick = () => moveLayoutPanel(id, slot, other);
    row.append(up, down, move);
    list.append(row);
  });
}
function syncLayoutSizeControls() {
  $("layoutSideWidth").value =
    layoutSettings.sideWidthPct ?? LAYOUT_SIZE_NOMINAL.sideWidthPct;
  $("layoutSideWidthValue").textContent =
    layoutSettings.sideWidthPct == null
      ? "標準"
      : layoutSettings.sideWidthPct + "%";
  for (const { key, id } of LAYOUT_HEIGHT_CONTROLS) {
    const value = layoutSettings.panelHeightsPx[key];
    $(id).value = value ?? LAYOUT_SIZE_NOMINAL[key];
    $(id + "Value").textContent = value == null ? "標準" : value + "px";
  }
}
function renderLayoutControls() {
  renderSlotList($("sideSlotList"), "side", layoutSettings.slots.side);
  renderSlotList($("bottomSlotList"), "bottom", layoutSettings.slots.bottom);
  syncLayoutSizeControls();
}
function commitLayout(next) {
  layoutSettings = setLayoutSettings(next);
  applyLayout(layoutSettings);
  renderLayoutControls();
}
function swapLayoutPanels(slot, i, j) {
  const ids = [...layoutSettings.slots[slot]];
  [ids[i], ids[j]] = [ids[j], ids[i]];
  commitLayout({
    ...layoutSettings,
    slots: { ...layoutSettings.slots, [slot]: ids },
  });
}
function moveLayoutPanel(id, from, to) {
  commitLayout({
    ...layoutSettings,
    slots: {
      ...layoutSettings.slots,
      [from]: layoutSettings.slots[from].filter((x) => x !== id),
      [to]: [...layoutSettings.slots[to], id],
    },
  });
}
document.querySelectorAll("[data-layout-preset]").forEach((b) => {
  b.addEventListener("click", () =>
    commitLayout(LAYOUT_PRESETS[b.dataset.layoutPreset]),
  );
});
$("layoutSideWidth").addEventListener("input", (e) => {
  layoutSettings = setLayoutSettings({
    ...layoutSettings,
    sideWidthPct: Number(e.target.value),
  });
  applyLayout(layoutSettings);
  syncLayoutSizeControls();
});
for (const { key, id } of LAYOUT_HEIGHT_CONTROLS) {
  $(id).addEventListener("input", (e) => {
    layoutSettings = setLayoutSettings({
      ...layoutSettings,
      panelHeightsPx: {
        ...layoutSettings.panelHeightsPx,
        [key]: Number(e.target.value),
      },
    });
    applyLayout(layoutSettings);
    syncLayoutSizeControls();
  });
  $(id + "Auto").onclick = () =>
    commitLayout({
      ...layoutSettings,
      panelHeightsPx: { ...layoutSettings.panelHeightsPx, [key]: null },
    });
}
$("layoutSideWidthAuto").onclick = () =>
  commitLayout({ ...layoutSettings, sideWidthPct: null });
$("layoutReset").onclick = () => commitLayout(LAYOUT_PRESETS.standard);
applyLayout(layoutSettings);
renderLayoutControls();
function switchType(id, savePrevious = true) {
  if (savePrevious) save();
  worker?.terminate();
  worker = null;
  workerKey = null;
  workerBusy = false;
  clearTimeout(timer);
  clearTimeout(watchdog);
  request++;
  active = getDefinition(id);
  templates = active.templates;
  reference = active.reference;
  glossary = active.glossary || [];
  // 統合第1弾: 有効カタログの差し込み（applyCatalog が高度分で更新する）。
  active.__catalogReference = active.reference;
  renderResultNotes(null);
  // 高度モード基盤: 種類が変わるので、進行中の高度データ読み込みは
  // 世代カウンタで無効化し、失敗注記も基礎カタログ用にリセットする。
  catalogGeneration++;
  catalogFailed = false;
  renderCoverageNote();
  result = null;
  paths = [];
  current = 0;
  $("trace").replaceChildren();
  $("outputs").replaceChildren();
  $("final").textContent = "実行すると状態を表示します";
  // バッチ191: 画像パネルは ImageJマクロ選択時のみ表示する。表示状態が
  // 変わるためレイアウトの下スロット合計へ反映し直す（renderCharts 内の
  // try/applyLayout と同じ先例。初期化順の TDZ は try で守る）。
  const imagePanelEl = $("panelImage");
  if (imagePanelEl) imagePanelEl.hidden = active.id !== "imagej";
  try {
    if (layoutSettings) applyLayout(layoutSettings);
  } catch {}
  $("pathNav").hidden = true;
  $("limit").hidden = true;
  editorPlugin?.destroy?.();
  editorPlugin = null;
  $("macroType").value = active.id;
  $("file").accept = active.extensions.join(",");
  $("fileHint").textContent =
    active.extensions.join(" / ") + " をドロップして取り込み";
  $("editor").setAttribute("aria-label", active.name + " コード / フロー");
  $("syntaxName").textContent = active.syntax.name;
  $("supportText").textContent =
    active.semantics.description + " " + active.semantics.support;
  $("sourceLinks").replaceChildren();
  for (let source of active.semantics.sources || []) {
    let a = el("a", source.title);
    a.href = source.url;
    a.target = "_blank";
    a.rel = "noopener";
    $("sourceLinks").append(a, document.createTextNode(" "));
  }
  renderTemplates();
  renderGlossary();
  $("referenceSearch").value = "";
  $("fullSearch").value = "";
  renderRefs();
  fullRefs();
  updateRefStatusSummary();
  $("refDetail").replaceChildren(...refArticle(reference[0], true).childNodes);
  let saved = drafts[active.id],
    first = templates[0];
  // R22-N25: 種類切替時の復元でも、記録されたテンプレート選択は
  // 復元コードが下書き（原本と異なる）という理由で切り離さない。
  templateId = restoredTemplateSelection(saved, templates);
  // バッチ53（ST-04）: 記録された選択が基礎カタログに無い場合は高度
  // カタログ由来の可能性があるため、"" で確定させず復元待ちに保持する
  // （applyCatalog が合成済み一覧で照合して復元／確定する）。この後の
  // save() は pendingTemplateId を記録として書き続けるため消えない。
  pendingTemplateId =
    !templateId && saved?.templateId ? saved.templateId : "";
  $("template").value = templateId;
  $("editor").value = saved?.code ?? first?.code ?? "";
  draftKey = saved?.draftOrigin ?? saved?.templateId ?? "";
  $("auto").checked = !!saved?.auto;
  $("sort").value = saved?.sort || "original";
  fillSheet(saved?.model || first?.model || active.model.defaults);
  if (
    saved?.modelText !== undefined &&
    saved.modelText !== null &&
    active.model.kind !== "sheet"
  )
    $("modelJson").value = saved.modelText;
  renderExplanation(templates.find((t) => t.id === templateId));
  $("builder").replaceChildren();
  $("builder").hidden = !active.editor?.mount;
  if (active.editor?.mount)
    editorPlugin = active.editor.mount({
      root: $("builder"),
      getCode: () => $("editor").value,
      setCode: (code) => {
        $("editor").value = code;
        changed();
      },
      onError: (message) => {
        $("resultStatus").textContent = message;
      },
    });
  updateLines();
  updateUsed();
  save();
  run();
  // バッチ52: 基礎カタログで即時描画してから、常に高度データの
  // 読み込みとマージで再構築する（単一モード）。
  applyCatalog();
}
// 統合第1弾: 種別セレクタの選択肢は全種別（旧・高度モード専用種別
// U-47 を含む）。バッチ52の単一モード化で常時全種別を表示する。
// 現在の種別が選択肢に残る場合はその選択を保つ。
function renderTypeOptions() {
  const visible = [...definitions, ...advancedOnlyDefinitions];
  $("macroType").replaceChildren();
  for (let type of visible) {
    let option = el("option", type.name);
    option.value = type.id;
    $("macroType").append(option);
  }
  $("macroType").value = active.id;
}
renderTypeOptions();
$("macroType").onchange = (e) => switchType(e.target.value);
$("modelJson").oninput = changed;
// バッチ52: 起動時は開示文を表示し、単一モードのカタログで開始する。
renderCoverageNote();
switchType(active.id, false);
// R7-50: 起動時に壊れた下書きを退避・整復した場合は、その旨を通知する。
// switchType 内の save() が成功しても消えないよう、初期化の最後で出す。
if (recoveredDraftNotice) $("recoveryNotice").hidden = false;
// UI修正（ユーザー指示 2026-11-19）: ヘッダーバー自体を撤去したため、
// 状態表示（オフライン対応／オンライン）への書き込みは廃止した。
// Service Worker の登録自体は従来どおり行う（オフライン機能は不変）。
if ("serviceWorker" in navigator)
  navigator.serviceWorker.register("./sw.js").catch(() => {});
