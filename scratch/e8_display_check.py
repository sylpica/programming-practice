# 拡張 E8：最大項目のリファレンス表示確認（PC幅・375px、横はみ出し/切れの測定）。
# 使い方: tools/venv の python で実行。引数 = ポート番号（既定 8908）。
import sys
import time

from playwright.sync_api import sync_playwright

PORT = sys.argv[1] if len(sys.argv) > 1 else "8908"
EXE = "/home/hatch/workspace/programming-practice-audit/tools/browsers/chromium-1255/chrome-linux/chrome"
URL = f"http://127.0.0.1:{PORT}/index.html"

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=EXE, args=["--ignore-certificate-errors"])
    for width, label in ((1280, "pc"), (375, "mobile375")):
        page = browser.new_page(viewport={"width": width, "height": 900})
        page.goto(URL)
        page.wait_for_timeout(1200)
        page.click("#modeAdvanced")
        page.select_option("#macroType", "cloudformation")
        page.wait_for_timeout(800)
        page.click('[data-view="reference"]')
        page.wait_for_timeout(500)
        for name, shot in (
            ("AWS::QuickSight::Dashboard", f"e8-display-{label}-quicksight.png"),
            ("AWS::EC2::Instance", f"e8-display-{label}-ec2.png"),
        ):
            # 検索欄の可視性に依存しないよう、値設定と input イベント発火を JS で行う
            page.evaluate(
                """(n) => {
                  const s = document.querySelector('#referenceSearch');
                  s.value = n;
                  s.dispatchEvent(new Event('input', { bubbles: true }));
                }""",
                name,
            )
            page.wait_for_timeout(700)
            clicked = page.evaluate(
                """(n) => {
                  const b = [...document.querySelectorAll('#refList button')]
                    .find(x => x.textContent === n);
                  if (!b) return false;
                  b.click();
                  return true;
                }""",
                name,
            )
            assert clicked, f"refList button not found: {name}"
            page.wait_for_timeout(700)
            metrics = page.evaluate(
                """() => {
                  const d = document.querySelector('#refDetail');
                  const desc = d ? d.querySelector('p') : null;
                  const pres = d ? [...d.querySelectorAll('pre')] : [];
                  return {
                    detailScrollW: d ? d.scrollWidth : -1,
                    detailClientW: d ? d.clientWidth : -1,
                    bodyScrollW: document.body.scrollWidth,
                    innerW: window.innerWidth,
                    descChars: desc ? desc.textContent.length : -1,
                    descH: desc ? desc.getBoundingClientRect().height : -1,
                    preOverflow: pres.map(x => x.scrollWidth - x.clientWidth),
                    text: desc ? desc.textContent.slice(0, 80) : ''
                  };
                }"""
            )
            print(label, name, metrics)
            page.screenshot(path=shot)
    browser.close()
print("done")
