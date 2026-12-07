// CONV-R2-BROWSER 回帰テスト: コード練習ビューのリファレンス一覧
// （.ref-list）のチップが帯の幅を超えて見切れる欠陥の再発防止。
//
// 実ブラウザ検証（収束判定ラウンド BROWSER-UI レーン）で、高度モード
// Python のチップ帯（コンテナ幅 316px）に対し、長いドット付き名の
// ボタン 29 件が帯の右端を超えてはみ出し、名前の途中までしか
// 見えないことを確認した（証拠: conv-r2-evidence/mode.jsonl の
// chipProbe。ボタン自体の scrollWidth == clientWidth で、はみ出しは
// コンテナ側の幅超過が原因）。
//
// 修正は style.css の .ref-list button に max-width: 100% と
// overflow-wrap: anywhere を与え、名前をボタン内で折り返す。
// レイアウトそのものの最終確認は実ブラウザで行うため、ここでは
// 修正の構造（CSS 宣言）を固定する。
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const css = fs.readFileSync(new URL("../style.css", import.meta.url), "utf8");

function ruleBody(selector) {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const m = css.match(new RegExp(escaped + "\\s*\\{([^}]*)\\}"));
  assert.ok(m, `style.css に ${selector} のルールがあること`);
  return m[1];
}

test("reflist: chip buttons are capped at the strip width and wrap long names", () => {
  const body = ruleBody(".ref-list button");
  assert.match(body, /max-width:\s*100%/,
    "長い名前のボタンが帯の幅を超えないよう max-width: 100% を保つこと");
  assert.match(body, /overflow-wrap:\s*anywhere/,
    "ドット付きの長い名前がボタン内で折り返せるよう overflow-wrap: anywhere を保つこと");
});

test("reflist: strip keeps wrap + scroll context the fix relies on", () => {
  const body = ruleBody(".ref-list");
  assert.match(body, /flex-wrap:\s*wrap/);
  assert.match(body, /overflow:\s*auto/);
});
