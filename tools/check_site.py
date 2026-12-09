"""Check the public catalogue and local links. Uses only the Python standard library."""
from collections import Counter
from html.parser import HTMLParser
import json
from pathlib import Path
from urllib.parse import unquote, urlsplit


ROOT = Path(__file__).resolve().parents[1]
PAGES = ("index.html", "specs.html", "credits.html")


class References(HTMLParser):
    def __init__(self):
        super().__init__()
        self.ids = set()
        self.urls = []

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if attrs.get("id"):
            self.ids.add(attrs["id"])
        self.urls.extend(attrs[key] for key in ("src", "href") if attrs.get(key))
        for candidate in attrs.get("srcset", "").split(","):
            if candidate.strip():
                self.urls.append(candidate.split()[0])


def verify():
    pages = {}
    for name in PAGES:
        path = ROOT / name
        page = References()
        page.feed(path.read_text("utf-8"))
        pages[path] = page
    for source, page in pages.items():
        for raw in page.urls:
            url = urlsplit(raw)
            if url.scheme or url.netloc:
                continue
            target = (source.parent / unquote(url.path)).resolve() if url.path else source
            if not target.is_file() or ROOT not in target.parents:
                raise ValueError(f"{source.name} 引用的本地文件无效：{raw}")
            if url.fragment and target in pages and unquote(url.fragment) not in pages[target].ids:
                raise ValueError(f"{source.name} 引用的页内位置不存在：{raw}")

    text = (ROOT / "js/catalog-data.js").read_text("utf-8")
    _, marker, raw = text.partition("window.RuijingCatalog =")
    if not marker:
        raise ValueError("找不到公开图册快照")
    trees = json.loads(raw.strip().removesuffix(";"))
    ids = [tree["id"] for tree in trees]
    if len(trees) != 308 or len(set(ids)) != 308 or not all(ids):
        raise ValueError("本版应包含 308 个唯一树号")
    counts = Counter(tree["species"] for tree in trees)
    expected = {"乌桕": 193, "朴树": 113, "榔榆": 2}
    if counts != expected:
        raise ValueError(f"树种数量与本版图册不符：{counts}")
    catalog_dir = ROOT / "assets/catalog"
    references = set()
    for tree in trees:
        for field in ("image", "thumbnail"):
            image = (ROOT / tree[field]).resolve()
            if image.parent != catalog_dir or not image.is_file():
                raise ValueError(f"{tree['id']} 的 {field} 文件缺失")
            references.add(image)
    on_disk = {f for f in catalog_dir.iterdir() if f.is_file()}
    if len(references) != 616 or references != on_disk:
        raise ValueError("图册原图和缩略图的引用与磁盘不一致")
    print(f"通过：{len(pages)} 页、{len(trees)} 个树号、{len(references)} 张图册照片，所有 HTML 本地引用有效。")


if __name__ == "__main__":
    verify()
