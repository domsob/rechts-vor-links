"""Baut aus src/ und vendor/ eine einzige index.html, die ohne Internet und ohne Server läuft."""
import base64, pathlib
root = pathlib.Path(__file__).parent
js = "\n".join(p.read_text(encoding="utf-8") for p in sorted((root / "src").glob("*.js")))
three = "data:text/javascript;base64," + base64.b64encode((root / "vendor" / "three.module.min.js").read_bytes()).decode()
page = (root / "src" / "index.tpl.html").read_text(encoding="utf-8").replace("%%GAME%%", js)
html = page.replace("%%THREE%%", three)
(root / "index.html").write_text(html, encoding="utf-8")
print("index.html", round(len(html) / 1024), "KB")
