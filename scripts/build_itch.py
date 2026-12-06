#!/usr/bin/env python3
"""Build standalone itch.io HTML5 ZIPs for PAWN DRIFT and WELL-09 (stdlib only).

Usage: python3 scripts/build_itch.py
Outputs: dist/pawn-drift-itch.zip, dist/well-09-itch.zip
"""
import re
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DIST = ROOT / "dist"
HUB_URL = "https://its-mike-dev.github.io/ps1-disc/"
ASSETS = ["support-config.js", "monetization.js", "qr-evm.svg", "qr-sol.svg", "qr-ton.svg"]
GAMES = {"pawn-drift": "pawn-drift-itch.zip", "well-09": "well-09-itch.zip"}


def transform(html: str) -> str:
    html = html.replace("../assets/", "./assets/")
    html = re.sub(
        r'href="\.\./"',
        'href="%s" target="_blank" rel="noopener noreferrer"' % HUB_URL,
        html,
    )
    return html


def build(game: str, zipname: str) -> Path:
    src = ROOT / game / "index.html"
    html = transform(src.read_text(encoding="utf-8"))
    if "../" in re.sub(r"https?://\S+", "", re.sub(r"<!--.*?-->", "", html, flags=re.S)) and re.search(
        r'(src|href)="\.\./', html
    ):
        raise SystemExit("unrewritten ../ reference left in " + str(src))
    DIST.mkdir(exist_ok=True)
    out = DIST / zipname
    with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED) as z:
        z.writestr("index.html", html)
        for name in ASSETS:
            z.write(ROOT / "assets" / name, "assets/" + name)
    return out


def main():
    for game, zipname in GAMES.items():
        out = build(game, zipname)
        with zipfile.ZipFile(out) as z:
            assert z.testzip() is None
            print("built %s (%d bytes): %s" % (out.relative_to(ROOT), out.stat().st_size, ", ".join(z.namelist())))


if __name__ == "__main__":
    main()
