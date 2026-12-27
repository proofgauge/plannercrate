"""Check date jumps and PDF cover text in the public offline sample."""

import os
import shutil
from io import BytesIO
from pathlib import Path

from playwright.sync_api import sync_playwright
from pypdf import PdfReader


def ready(page):
    page.locator("#downloadBtn:enabled").wait_for(state="attached")
    assert page.get_attribute("#auditBadge", "data-state") == "ok"


def cover(page):
    ready(page)
    with page.expect_download() as result:
        page.click("#downloadBtn")
    reader = PdfReader(BytesIO(result.value.path().read_bytes()), strict=True)
    return reader.pages[0].extract_text()


def check_titles(page):
    title = page.locator("#fTitle")
    title.fill("学習計画 ☀")
    page.locator("#fTitle[aria-invalid=true]").wait_for()
    assert page.locator("#downloadBtn").is_disabled()
    assert "Replace" in page.locator("#titleHelp").inner_text()
    assert not page.locator("#preview svg").count()
    title.fill("Cafe\u0301 Planner")
    pdf = cover(page)
    assert "Café Planner" in pdf and "Cafe?" not in pdf
    assert "1 MONTH ·" in pdf and "1 MONTHS" not in pdf
    assert "Café Planner" in page.text_content("#preview")

    title.fill("W" * 40)
    pdf = cover(page)
    lines = page.locator("#preview text").evaluate_all("""texts => texts
      .filter(t => /^W+$/.test(t.textContent))
      .map(t => [t.textContent, t.getBBox().x, t.getBBox().width])
    """)
    assert len(lines) == 2
    assert "".join(line[0] for line in lines) == "W" * 40
    assert all(x >= 0 and width <= 400 for _, x, width in lines)
    assert pdf.count("W" * 20) >= 4  # two on the cover and two in the running title


def check_dates(page):
    page.select_option("#fWeekStart", "mon")
    assert page.locator("#prevPage").is_disabled()
    date = page.locator("#jumpDate")
    assert date.get_attribute("min") == "2027-01-01"
    assert date.get_attribute("max") == "2027-01-31"
    date.fill("2027-02-01")
    page.click("#jumpToDate")
    assert date.evaluate("d => d.validity.rangeOverflow")
    assert "Cover" in page.inner_text("#pageInfo")
    date.fill("2027-01-31")
    page.locator("#jumpToDate").press("Enter")
    assert "Jan 31" in page.inner_text("#pageInfo")
    assert page.locator("#pageInfo").evaluate("n => n === document.activeElement")
    page.uncheck("#fDaily")
    ready(page)
    assert "Week 5" in page.inner_text("#pageInfo")
    page.select_option("#fWeekStart", "sun")
    ready(page)
    assert "Week 6" in page.inner_text("#pageInfo")
    assert date.input_value() == "2027-01-31"
    date.fill("2027-01-01")
    page.click("#jumpToDate")
    assert "Week 1" in page.inner_text("#pageInfo")
    assert date.input_value() == "2027-01-01"


DRAFT_URL = "https://planner.test/index.html"


def check_draft(page, html):
    # Supply an isolated origin for localStorage across reloads. Fulfill
    # the three document requests from memory and abort other requests.
    served = []

    def document(route):
        request = route.request
        if request.url != DRAFT_URL or not request.is_navigation_request():
            route.abort()
            return
        served.append(request.url)
        route.fulfill(body=html, content_type="text/html; charset=utf-8")

    # Firefox and WebKit stop offline navigations before Playwright
    # gets its route callback. Intercept the entire disposable context
    # first. No request is forwarded to the network.
    page.context.route("**/*", document)
    if page.context.browser.browser_type.name in {"firefox", "webkit"}:
        page.context.set_offline(False)
    page.goto(DRAFT_URL, wait_until="domcontentloaded")
    ready(page)
    page.click("#modePro")
    title = page.locator("#fTitle")
    snapshot = title.evaluate("""field => {
        field.value = "Quick edit";
        field.dispatchEvent(new Event("input", {bubbles: true}));
        return JSON.parse(localStorage.getItem("plannercrate:v1:free"));
    }""")
    assert snapshot["settings"]["title"] == "Quick edit"
    page.reload(wait_until="domcontentloaded")
    ready(page)
    assert title.input_value() == "Quick edit"

    title.fill("Study 日本")
    page.locator("#fTitle[aria-invalid=true]").wait_for()
    page.select_option("#fPalette", "sage-linen")
    page.click("#modeBeginner")
    page.reload(wait_until="domcontentloaded")
    page.locator("#editTitle").wait_for()
    assert title.is_hidden() and page.locator("#downloadBtn").is_disabled()
    page.click("#editTitle")
    assert title.evaluate("field => field === document.activeElement")
    assert title.input_value() == "Study 日本"
    assert page.input_value("#fPalette") == "sage-linen"
    title.fill("Fresh start")
    assert "Fresh start" in cover(page)
    page.context.set_offline(True)
    assert served == [DRAFT_URL] * 3


def main():
    path = Path(__file__).resolve().parents[1] / "index.html"
    html = path.read_text(encoding="utf-8")
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.environ.get("CHROMIUM") or shutil.which("chromium"))
        page = browser.new_page(offline=True, service_workers="block", accept_downloads=True)
        errors, requests = [], []
        page.on("pageerror", lambda e: errors.append(str(e)))
        def audit(request):
            if request.url.startswith("http") and not (
                request.url == DRAFT_URL and request.is_navigation_request()
            ):
                requests.append(request.url)

        page.on("request", audit)
        page.set_content(html)
        ready(page)
        page.click("#modePro")
        check_titles(page)
        check_dates(page)
        assert not requests
        check_draft(page, html)
        assert not errors and not requests
        browser.close()
        print("Title validation, PDF text, date jumps and draft recovery passed offline")


if __name__ == "__main__":
    main()
