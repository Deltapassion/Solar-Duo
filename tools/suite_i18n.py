"""Textes et liste des logiciels de la suite DUO pour le carrousel du site → docs/suite-duo.js

Les textes viennent du portail (dépôt deltapassion.github.io, tools/strings.py et tools/make_hub.py),
recopiés dans tools/suite_strings.json. Pour les rafraîchir quand le portail change :

    python tools/suite_i18n.py ../deltapassion.github.io

Sans argument, le script reprend simplement tools/suite_strings.json.
"""
import importlib.util
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "tools" / "suite_strings.json"
KEYS = ["a_h", "a_sub", "c_hint", "fam_elec", "fam_dj", "b_site", "b_video", "b_code", "b_all", "n_apps",
        "st_apps", "st_os", "d_cable", "d_lux", "d_grafcet", "d_pdf", "d_solar", "d_platine", "d_timeline"]

if len(sys.argv) > 1:  # relecture des textes du portail
    P = Path(sys.argv[1]) / "tools"
    spec = importlib.util.spec_from_file_location("strings", P / "strings.py")
    m = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m)
    base = json.loads((P / "base.json").read_text(encoding="utf-8"))
    mk = (P / "make_hub.py").read_text(encoding="utf-8")
    ns = {}
    exec(mk[mk.index("APPS = ["):mk.index("for a in APPS")], ns)
    apps = ns["APPS"]
    for a in apps:
        a["site"] = "https://deltapassion.github.io/" + a["repo"] + "/"
    strings = {l: dict({k: m.H[l][k] for k in KEYS}, st1=base[l]["st1"], st4=base[l]["st4"]) for l in m.H}
    SRC.write_text(json.dumps({"strings": strings, "apps": apps}, ensure_ascii=False, indent=1), encoding="utf-8")

data = json.loads(SRC.read_text(encoding="utf-8"))
missing = {l: sorted(set(data["strings"]["fr"]) - set(v)) for l, v in data["strings"].items()}
assert not any(missing.values()), missing
out = ROOT / "docs" / "suite-duo.js"
out.write_text("// Généré par tools/suite_i18n.py — ne pas modifier à la main\nwindow.SUITE_DUO = "
               + json.dumps(data, ensure_ascii=False, separators=(",", ":")) + ";\n", encoding="utf-8")
print(out.relative_to(ROOT), len(data["apps"]), "logiciels,", len(data["strings"]), "langues")
