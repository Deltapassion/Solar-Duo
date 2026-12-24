"""Assemble l'application Solar Duo en un seul fichier HTML autonome.

Source : tools/template.html, style.css, soleil.js, villes.js, loupe.js et les 12 langues de tools/lang/
(+ logo, icône, photo de Payolle en base64)
Résultat : src/solar-duo.html (application de bureau) et docs/app/index.html (version en ligne)

    python tools/build.py
"""
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
T = ROOT / "tools"

sun = (T / "logo" / "sun_fragment.svg").read_text(encoding="utf-8")
fav = (T / "logo" / "fav64.b64").read_text(encoding="utf-8").strip()
photo = (T / "payolle.b64").read_text(encoding="utf-8").strip()
css = (T / "style.css").read_text(encoding="utf-8")
# rayons du soleil : rotation lente dans l'en-tête
sun = sun.replace('<path fill="#F6B40E"', '<path class="rays" fill="#F6B40E"', 1)

# les 12 langues : mêmes clés, mêmes variables {a} et mêmes balises que le français
LANGS = ["fr", "en", "es", "pt", "de", "it", "el", "sq", "uk", "ru", "ar", "zh"]
i18n = {l: json.loads((T / "lang" / f"{l}.json").read_text(encoding="utf-8")) for l in LANGS}
flat = lambda v: "\n".join(v) if isinstance(v, list) else v
marks = lambda v: sorted(re.findall(r"\{\w\}|</?\w+", flat(v)))
for l, d in i18n.items():
    assert set(d) == set(i18n["fr"]), (l, sorted(set(d) ^ set(i18n["fr"])))
    for k, v in d.items():
        assert flat(v).strip() and marks(v) == marks(i18n["fr"][k]), (l, k)
js18 = json.dumps(i18n, ensure_ascii=False, separators=(",", ":")).replace("</script", "<\\/script")
# menus de l'application de bureau
MENU = {"file": "m_file", "quit": "m_quit", "edit": "m_edit", "view": "m_view", "help": "help_tab", "helpWin": "help_title", "notice": "help_notice",
        "site": "help_site", "settings": "btn_settings", "lens": "tr_title", "upd": "upd_check", "about": "m_about", "tagline": "tagline", "licence": "license"}
ROLES = ["undo", "redo", "cut", "copy", "paste", "selectAll", "reload", "resetZoom", "zoomIn", "zoomOut", "togglefullscreen"]
SYS = {
    "fr": "Annuler|Rétablir|Couper|Copier|Coller|Tout sélectionner|Recharger|Taille réelle|Agrandir|Réduire|Plein écran",
    "en": "Undo|Redo|Cut|Copy|Paste|Select all|Reload|Actual size|Zoom in|Zoom out|Full screen",
    "es": "Deshacer|Rehacer|Cortar|Copiar|Pegar|Seleccionar todo|Recargar|Tamaño real|Ampliar|Reducir|Pantalla completa",
    "pt": "Anular|Refazer|Cortar|Copiar|Colar|Selecionar tudo|Recarregar|Tamanho real|Ampliar|Reduzir|Ecrã inteiro",
    "de": "Rückgängig|Wiederholen|Ausschneiden|Kopieren|Einfügen|Alles auswählen|Neu laden|Originalgröße|Vergrößern|Verkleinern|Vollbild",
    "it": "Annulla|Ripeti|Taglia|Copia|Incolla|Seleziona tutto|Ricarica|Dimensioni reali|Ingrandisci|Riduci|Schermo intero",
    "el": "Αναίρεση|Επανάληψη|Αποκοπή|Αντιγραφή|Επικόλληση|Επιλογή όλων|Ανανέωση|Πραγματικό μέγεθος|Μεγέθυνση|Σμίκρυνση|Πλήρης οθόνη",
    "sq": "Zhbëj|Ribëj|Prit|Kopjo|Ngjit|Zgjidh të gjitha|Ringarko|Madhësia reale|Zmadho|Zvogëlo|Ekran i plotë",
    "uk": "Скасувати|Повторити|Вирізати|Копіювати|Вставити|Вибрати все|Оновити|Реальний розмір|Збільшити|Зменшити|На весь екран",
    "ru": "Отменить|Повторить|Вырезать|Копировать|Вставить|Выделить всё|Обновить|Реальный размер|Увеличить|Уменьшить|Во весь экран",
    "ar": "تراجع|إعادة|قص|نسخ|لصق|تحديد الكل|إعادة تحميل|الحجم الفعلي|تكبير|تصغير|ملء الشاشة",
    "zh": "撤销|重做|剪切|复制|粘贴|全选|重新加载|实际大小|放大|缩小|全屏",
}
assert all(len(SYS[l].split("|")) == len(ROLES) for l in LANGS)
menu = ROOT / "src" / "menus.json"
menu.parent.mkdir(parents=True, exist_ok=True)
menu.write_text(json.dumps({l: {m: d[k] for m, k in MENU.items()} | dict(zip(ROLES, SYS[l].split("|"))) for l, d in i18n.items()}, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
soleil = (T / "soleil.js").read_text(encoding="utf-8").split('if (typeof module !== "undefined"')[0]

html = ((T / "template.html").read_text(encoding="utf-8")
        .replace("%%I18N%%", js18).replace("%%SOLEIL%%", soleil)
        .replace("%%VILLES%%", (T / "villes.js").read_text(encoding="utf-8")).replace("%%LOUPE%%", (T / "loupe.js").read_text(encoding="utf-8"))
        .replace("%%CSS%%", css).replace("%%SUN%%", sun).replace("%%FAVICON%%", fav).replace("%%PHOTO%%", photo))

for out in (ROOT / "src" / "solar-duo.html", ROOT / "docs" / "app" / "index.html"):
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(html, encoding="utf-8")
    print(out.relative_to(ROOT), len(html), "octets")
