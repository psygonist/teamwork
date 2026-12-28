"""Generate the downloadable terms PDF from voorwaarden.html using groff."""

from html.parser import HTMLParser
from pathlib import Path
import subprocess


ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / "voorwaarden.html"
OUTPUT = ROOT / "assets" / "algemene-voorwaarden-teamwork.pdf"


class TermsParser(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.blocks = []
        self.main_depth = 0
        self.ignored_depth = 0
        self.active_tag = None
        self.active_text = []

    def handle_starttag(self, tag, attrs):
        if self.ignored_depth:
            self.ignored_depth += 1
            return
        attributes = dict(attrs)
        if "terms-actions" in attributes.get("class", "").split():
            self.ignored_depth = 1
            return
        if tag == "main":
            self.main_depth += 1
        elif self.main_depth and tag in {"h1", "h2", "p"} and self.active_tag is None:
            self.active_tag = tag
            self.active_text = []

    def handle_endtag(self, tag):
        if self.ignored_depth:
            self.ignored_depth -= 1
            return
        if tag == self.active_tag:
            text = " ".join("".join(self.active_text).split())
            if text:
                self.blocks.append((tag, text))
            self.active_tag = None
            self.active_text = []
        elif tag == "main":
            self.main_depth -= 1

    def handle_data(self, data):
        if self.active_tag:
            self.active_text.append(data)


def roff_escape(text):
    text = text.replace("\\", r"\e").replace('"', r'\(dq')
    if text.startswith((".", "'")):
        text = r"\&" + text
    return text


def main():
    parser = TermsParser()
    parser.feed(SOURCE.read_text(encoding="utf-8"))
    document = []
    for tag, text in parser.blocks:
        text = roff_escape(text)
        if tag == "h1":
            document.extend((".TL", text, ".AU", "Teamwork Suus · Zuid-Holland"))
        elif tag == "h2":
            document.extend((f'.SH "{text}"',))
        else:
            document.extend((".LP", text))

    result = subprocess.run(
        ["groff", "-Tpdf", "-Kutf8", "-ms"],
        input=("\n".join(document) + "\n").encode("utf-8"),
        check=True,
        capture_output=True,
    )
    if not result.stdout.startswith(b"%PDF-"):
        raise RuntimeError("groff did not produce a valid PDF")
    OUTPUT.write_bytes(result.stdout)
    print(f"Created {OUTPUT.relative_to(ROOT)}")


if __name__ == "__main__":
    main()