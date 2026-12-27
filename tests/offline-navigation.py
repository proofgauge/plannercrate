"""Exercise the public January sample in Chromium and read its files with pypdf."""

import calendar
import os
import shutil
from pathlib import Path
from tempfile import TemporaryDirectory

from playwright.sync_api import sync_playwright
from pypdf import PdfReader


def check_pdf(source, daily, first_day):
    reader = PdfReader(source, strict=True)
    index = {p.indirect_reference.idnum: i for i, p in enumerate(reader.pages)}
    assert "LOCAL PLANNER" in reader.pages[0].extract_text().upper()
    destinations = {}

    def visit(outline):
        for item in outline:
            if isinstance(item, list):
                visit(item)
            else:
                destinations[item.title] = reader.get_destination_page_number(item)

    visit(reader.outline)
    assert set(destinations.values()) == set(index.values())
    links = []
    for page in reader.pages:
        targets = []
        for ref in page["/Annots"]:
            item = ref.get_object()
            assert item["/Subtype"] == "/Link" and "/A" not in item
            assert item["/Dest"][1] == "/Fit"
            targets.append(index[item["/Dest"][0].idnum])
            x0, y0, x1, y1 = item["/Rect"]
            assert min(x1 - x0, y1 - y0) >= 39.99
            assert 0 <= x0 < x1 <= page.mediabox.width
            assert 0 <= y0 < y1 <= page.mediabox.height
        links.append(targets)

    queue = [0]
    for i in queue:
        for target in links[i]:
            if target not in queue:
                queue.append(target)
    assert len(queue) == len(index)

    # Read the monthly grid in row order, including the week button at the left.
    expected = []
    weeks = calendar.Calendar(first_day).monthdayscalendar(2027, 1)
    for number, row in enumerate(weeks, 1):
        week = destinations[f"Week {number}"]
        expected.append(week)
        for day in filter(bool, row):
            if daily:
                title = next(name for name in destinations if name.startswith(f"Jan {day} ·"))
                expected.append(destinations[title])
            else:
                expected.append(week)
    january = links[destinations["January 2027"]]
    assert january[-len(expected):] == expected
    print(len(index), "pages", sum(map(len, links)), "links", len(weeks), "weeks", "daily", daily)


def main():
    html = (Path(__file__).resolve().parents[1] / "index.html").read_text(encoding="utf-8")
    with sync_playwright() as playwright, TemporaryDirectory() as temp:
        executable = os.environ.get("CHROMIUM") or shutil.which("chromium")
        browser = playwright.chromium.launch(executable_path=executable)
        page = browser.new_page(offline=True, accept_downloads=True)
        errors, requests = [], []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on("request", lambda r: requests.append(r.url) if r.url.startswith("http") else None)
        page.set_content(html)
        page.locator("#downloadBtn:enabled").wait_for(state="attached")
        page.click("#modePro")
        page.select_option("#fWeekStart", "mon")
        page.click("[data-jump=month]")
        day = page.locator('#preview [data-target="day-2027-01-20"]')
        assert "Jan 20" in day.get_attribute("aria-label")
        day.press("Enter")
        assert "Jan 20" in page.text_content("#pageInfo")
        page.locator("#downloadBtn:enabled").wait_for(state="attached")
        assert page.locator("#fTitle").evaluate("""title => {
            title.value = "Local Planner";
            title.dispatchEvent(new Event("input", {bubbles: true}));
            return document.getElementById("downloadBtn").disabled;
        }""")
        page.locator("#downloadBtn:enabled").wait_for(state="attached")
        assert "Jan 20" in page.text_content("#pageInfo")
        for week_start, day_index in (("mon", calendar.MONDAY), ("sun", calendar.SUNDAY)):
            page.select_option("#fWeekStart", week_start)
            for daily in (True, False):
                page.locator("#fDaily").set_checked(daily)
                page.locator("#downloadBtn:enabled").wait_for(state="attached")
                assert page.get_attribute("#auditBadge", "data-state") == "ok"
                if week_start == "mon" and not daily:
                    assert "Week 4" in page.text_content("#pageInfo")
                with page.expect_download() as download:
                    page.click("#downloadBtn")
                target = Path(temp) / f"planner-{week_start}-{daily}.pdf"
                download.value.save_as(target)
                check_pdf(target, daily, day_index)
        browser.close()
        assert not requests, requests
        assert not errors, errors


if __name__ == "__main__":
    main()
