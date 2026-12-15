"""Repeatable Kube Dojo Academy demo capture (WEB-04, WEB-05)."""

import http.server
import os
import threading
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
PUBLIC = ROOT / "preview" / "public"
OUT = Path(os.getenv("PROMO_OUT", ROOT / "preview/promo/out"))
OUT.mkdir(parents=True, exist_ok=True)


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(PUBLIC), **kwargs)

    def log_message(self, format, *args):
        return


def main() -> None:
    server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), Handler)
    port = server.server_address[1]
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    try:
        with sync_playwright() as pw:
            browser = pw.chromium.launch(headless=True)
            ctx = browser.new_context(
                viewport={"width": 1360, "height": 1040},
                device_scale_factor=2,
                color_scheme="dark",
                reduced_motion="reduce",
            )
            page = ctx.new_page()
            page.goto(f"http://127.0.0.1:{port}/")
            page.wait_for_timeout(1200)

            def take(name, selector):
                page.locator(selector).screenshot(
                    path=OUT / f"{name}.png", animations="disabled"
                )

            take("welcome", ".hero")

            # Open featured Kubernetes Scheduling lesson and step through the 6-node architecture diagram
            page.click("[data-testid=open-scheduling]")
            take("step0", ".diagram-box")
            for i in range(5):
                page.wait_for_timeout(900)
                page.click("[data-testid=diag-next]")
                take(f"step{i + 1}", ".diagram-box")
            page.wait_for_timeout(900)

            # Answer quiz with explained feedback and mark completed
            take("quiz", ".quiz-box")
            page.click('[data-option-index="1"]')
            page.wait_for_timeout(1500)
            take("answer", "#quiz-feedback")
            page.click("[data-testid=mark-complete]")
            page.wait_for_timeout(1200)

            take("progress", ".topbar-inner")
            browser.close()
    finally:
        server.shutdown()


if __name__ == "__main__":
    main()
