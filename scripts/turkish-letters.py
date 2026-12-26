"""Builds the five Turkish letters that Gasoek One lacks from its own shapes.

uv run --with fonttools --with brotli python3 scripts/turkish-letters.py
"""

from pathlib import Path

from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.subset import Options, Subsetter
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parent.parent
FILES = ROOT / "node_modules/@fontsource/gasoek-one/files"
TARGET = ROOT / "src/fonts/gasoek-one-turkish.woff2"

SMALL_TOP = 636
CAPITAL_TOP = 786
GAP = 36

latin = TTFont(FILES / "gasoek-one-latin-400-normal.woff2")
extra = TTFont(FILES / "gasoek-one-extra-400-normal.woff2")


def shape(font, character):
    """The outline of a letter as pen commands, with its bounds and width."""
    glyphs = font.getGlyphSet()
    name = font.getBestCmap()[ord(character)]
    outline = DecomposingRecordingPen(glyphs)
    glyphs[name].draw(outline)
    bounds = BoundsPen(glyphs)
    glyphs[name].draw(bounds)
    return outline, bounds.bounds, glyphs[name].width


def breve(pen):
    """A bowl as heavy as the letters, 300 wide and 150 high, standing on 0."""
    pen.moveTo((-150, 150))
    pen.lineTo((-48, 150))
    pen.qCurveTo((-44, 88), (0, 88))
    pen.qCurveTo((44, 88), (48, 150))
    pen.lineTo((150, 150))
    pen.qCurveTo((142, 0), (0, 0))
    pen.qCurveTo((-142, 0), (-150, 150))
    pen.closePath()


def letter(base, place_mark):
    outline, bounds, width = shape(latin, base)
    pen = TTGlyphPen(None)
    outline.replay(pen)
    place_mark(pen, (bounds[0] + bounds[2]) / 2)
    return pen.glyph(), width


def with_breve(top):
    return lambda pen, middle: breve(TransformPen(pen, (1, 0, 0, 1, middle, top + GAP)))


def with_mark(character, bottom):
    def place(pen, middle):
        outline, bounds, _ = shape(extra, character)
        x = middle - (bounds[0] + bounds[2]) / 2
        y = 0 if bottom is None else bottom - bounds[1]
        outline.replay(TransformPen(pen, (1, 0, 0, 1, x, y)))

    return place


CEDILLA = with_mark("\u0327", None)
LETTERS = {
    "ğ": letter("g", with_breve(SMALL_TOP)),
    "Ğ": letter("G", with_breve(CAPITAL_TOP)),
    "ş": letter("s", CEDILLA),
    "Ş": letter("S", CEDILLA),
    "İ": letter("I", with_mark("\u0307", CAPITAL_TOP + GAP)),
}

for character, (glyph, width) in LETTERS.items():
    name = f"uni{ord(character):04X}"
    latin.setGlyphOrder([*latin.getGlyphOrder(), name])
    latin["glyf"][name] = glyph
    glyph.recalcBounds(latin["glyf"])
    latin["hmtx"][name] = (width, glyph.xMin)
    for table in latin["cmap"].tables:
        if table.isUnicode():
            table.cmap[ord(character)] = name

options = Options()
options.flavor = "woff2"
options.hinting = False
subsetter = Subsetter(options)
subsetter.populate(text="".join(LETTERS))
subsetter.subset(latin)
latin.flavor = "woff2"
TARGET.parent.mkdir(exist_ok=True)
latin.save(TARGET)
print(TARGET.relative_to(ROOT), TARGET.stat().st_size, "bytes")
