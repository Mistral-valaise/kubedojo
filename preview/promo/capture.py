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
                viewport={"width": 1280, "height": 720},
                color_scheme="dark",
                record_video_dir=str(OUT),
                record_video_size={"width": 1280, "height": 720},
            )
            page = ctx.new_page()
            page.goto(f"http://127.0.0.1:{port}/")
            page.wait_for_timeout(1200)
            page.screenshot(path=str(OUT / "poster-academy.png"))

            # Open featured Kubernetes Scheduling lesson and step through the 6-node architecture diagram
            page.locator("#lesson-stage").scroll_into_view_if_needed()
            for _ in range(5):
                page.wait_for_timeout(900)
                page.click("[data-testid=diag-next]")
            page.wait_for_timeout(900)

            # Answer quiz with explained feedback and mark completed
            page.click('[data-option-index="1"]')
            page.wait_for_timeout(1500)
            page.click("[data-testid=mark-complete]")
            page.wait_for_timeout(1200)

            # Switch track filter to show KCNA / CKS coverage and scroll to local CLI labs notice
            page.click('[data-track="cks"]')
            page.wait_for_timeout(1000)
            page.locator("#hosted-labs").scroll_into_view_if_needed()
            page.wait_for_timeout(1500)

            raw = page.video.path()
            ctx.close()
            browser.close()
            Path(raw).replace(OUT / "capture.webm")
            print(f"Captured Kube Dojo Academy demo to {OUT / 'capture.webm'}")
    finally:
        server.shutdown()


if __name__ == "__main__":
    main()
