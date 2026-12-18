"""Rebuild docs/index.html from animation_template.html.

Embeds the two patent-drawing underlays as data URIs so the page is a single
self-contained file (it opens straight from disk or GitHub Pages).

    cd ~/workspace-wildcat/grumman-f4f-4-wildcat && python3 analysis/build_animation.py
"""
import base64, pathlib
here = pathlib.Path(__file__).resolve().parent
uri = lambda p: "data:image/png;base64," + base64.b64encode((here / p).read_bytes()).decode()
html = (here / "animation_template.html").read_text()
html = html.replace("__IMG__", uri("fig1_underlay.png")).replace("__IMG2__", uri("fig2_underlay.png"))
# Kit parts layer: background-removed photo of C28 (from kit-reference/C28.png, see make_kit_overlay.py)
html = html.replace("__KIT__", "data:image/webp;base64," + base64.b64encode((here / "c28_kit_overlay.webp").read_bytes()).decode())
html = html.replace("__PDF__", "US1859624.pdf")  # served from docs/ next to the page
for i in range(1, 6):  # in-page patent viewer: page images live in docs/patent-pages/
    html = html.replace(f"__PG{i}__", f"patent-pages/page{i}.png")
out = here.parent / "docs" / "index.html"
out.write_text(html)
print("wrote", out)
