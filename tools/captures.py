"""Refait toutes les captures d'écran du site et de la notice → docs/img/captures/

    pip install playwright pillow && python -m playwright install chromium
    python tools/build.py && python tools/captures.py

Exemple utilisé : pavillon F4 à Tarbes. Les 12 langues ; pour quelques-unes seulement : python tools/captures.py fr en
Pour se servir d'un Chrome déjà installé : CHROME=/chemin/vers/chrome python tools/captures.py
"""
import io
import json
import os
import sys
from pathlib import Path

from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "docs" / "img" / "captures"
APP = (ROOT / "src" / "solar-duo.html").as_uri()
W, H = 1280, 860
LANGS = "fr en es pt de it el sq uk ru ar zh".split()
TABS = {"01-site": 0, "02-loads": 1, "03-pv": 2, "04-bat": 3, "05-conv": 4, "06-cab": 5, "07-prot": 6, "08-doc": 7}


def save(png, name):
    Image.open(io.BytesIO(png)).convert("RGB").save(OUT / (name + ".jpg"), quality=88, optimize=True, progressive=True)


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=os.environ.get("CHROME") or None, args=["--no-sandbox"])
        for lang in sys.argv[1:] or LANGS:
            pg = b.new_page(viewport={"width": W, "height": H}, color_scheme="light")
            pg.route("https://**", lambda r: r.abort())

            def load(**ui):  # réglages d'interface, puis exemple du pavillon
                pg.goto(APP + "?lang=" + lang)
                pg.evaluate("u => localStorage.setItem('solarduo.ui', u)",
                            json.dumps({"theme": "clair", "anim": False, "autoUpd": False} | ui))
                pg.reload()
                pg.select_option("#exSel", "pavillon")
                pg.select_option("#protBrand", "schneider", force=True)
                pg.wait_for_timeout(300)

            def tab(i, y=0):
                pg.click(f'[data-tab="{i}"]')
                pg.evaluate("y => { window.scrollTo(0, y); document.activeElement.blur(); }", y)
                pg.mouse.move(2, H - 2)
                pg.wait_for_timeout(200)

            shot = lambda name: save(pg.screenshot(), f"{lang}-{name}")
            below = "s => { const n = document.querySelector('body > nav').offsetHeight; return document.querySelector(s).getBoundingClientRect().top + scrollY - n - 5; }"

            load()
            for name, i in TABS.items():
                tab(i)
                shot(name)
            tab(6)
            save(pg.locator("#schemaProt").screenshot(), f"{lang}-07b-schema")
            tab(8)
            y = pg.evaluate(below, "#t-sum .card")
            pg.evaluate("y => window.scrollTo(0, y)", y)
            pg.wait_for_timeout(200)
            shot("09-sum")
            # raccordé au réseau
            tab(0)
            pg.click('#modeSeg [data-v="reseau"]')
            tab(2)
            shot("10-reseau")
            # réglages, thème sombre, aide
            load()
            tab(0)
            pg.evaluate("UI.anim = true")
            pg.click("#bSet")
            pg.wait_for_timeout(300)
            shot("11-reglages")
            load(theme="nuit")
            tab(4)
            shot("12-sombre")
            load()
            tab(0)
            pg.click("#bHelp")
            pg.wait_for_timeout(300)
            shot("13-aide")
            # loupe de traduction : français expliqué en ukrainien ; ailleurs, vers le français
            pg.keyboard.press("Escape")
            load()
            tab(6)
            pg.click("#bLens")
            pg.select_option("#lnTo", "uk" if lang == "fr" else "fr")
            pg.hover("#mProt .msg:last-child", position={"x": 60, "y": 12})
            pg.wait_for_timeout(700)
            shot("14-loupe")
            pg.close()
            print(lang, len(list(OUT.glob(lang + "-*.jpg"))), "captures")
        b.close()


if __name__ == "__main__":
    main()
