// The faces the pen pictures were drawn in, for `make compare` alone (stage-pen.js loads this for `theme=pen-dark` and
// `theme=pen-light`, as it loads the palette; a site or a window of the maket never does, so what they show does not change).
// What a pen's picture is drawn in is read from its shot code (the pictures' own layer):
//   browserpen, linearpen, textpen, toppen: `Fonts::installed()` (page_shots.rs), which on a Mac is SF Mono (the system's SFNSMono.ttf, a variable
//     face, with SFNSMonoItalic.ttf) for the terminal's face and SF (SFNS.ttf) for the system's;
//   sqlpen: its own shot.rs: Menlo.ttc (regular, bold, italic) and SF, and every "·" in SF (its rasterizer draws Menlo's as another sign),
//     which is a narrow dot, not a cell wide;
//   dockerpen, pickpen: the temporary pencere-test patch of target/shots (pencere-shot-fonts.patch): Menlo (regular, bold, italic) and SF.
// Every word of these pens is the terminal's face; SF comes in only where the terminal's face has no glyph (⌘ ⇧ and the arrows), as
// in the pictures, whose fallback goes terminal face, system face, then the machine's other faces. The SF files are the machine's
// own, copied into target/fonts/ by tools/compare.mjs (not committed); Menlo is the system's.
//
// The sizes in pens.css were measured with the face the browser fell back to, Menlo, whose advance is 0.602 of the size; SF Mono's is
// 0.618, so its face is drawn at 97.4 % (size-adjust) to put every word where the picture has it. Its ascent and descent are put to
// the values that set a line's baseline where the pictures have it (the browser takes whole pixels of them; 107.5 % and 17.5 % give
// one pixel more of ascent over the whole run of sizes the pens use, which is what the pictures show).
const SF_MONO = new Set(["browserpen", "linearpen", "textpen", "toppen"]);
// Not everything in a pen is the terminal's face: textpen's PDF page (`.tx-pg`) is a document, drawn in its own faces (the picture has Times
// and Helvetica there), so the rule below leaves it alone.

// The picture's rasterizer puts a little more ink in a glyph than Chrome's does on a dark ground (toppen: 3 % less mass in the maket across
// its words, 1.1 and more once the stroke is 0.1 px): a hair of stroke brings that pen's words to the picture's mass.
const STROKE = { toppen: "0.025px" };

export async function penFonts(pen) {
  const sf = SF_MONO.has(pen);
  // The pictures draw a run at the weight it asks for (the pens ask 400, 500 for a button's label, 600 a primary one's and a
  // chosen segment, 700 for bold, 650 once): the faces are variable, so each is declared over the whole range.
  const face = (family, file, style, extra) =>
    `@font-face{font-family:"${family}";src:url(/target/fonts/${file});font-weight:100 900;font-style:${style};${extra}}`;
  const mono = sf ? "size-adjust:97.4%;ascent-override:107.5%;descent-override:17.5%" : "";
  const sans = sf ? "size-adjust:97.4%" : "";
  // sqlpen's "·" is SF's, at the run's size and its regular weight, whatever the run's own.
  const dot = pen === "sqlpen" ? `@font-face{font-family:"Pen Dot";src:url(/target/fonts/SFNS.ttf);font-weight:400;font-style:normal;unicode-range:U+00B7}
@font-face{font-family:"Pen Dot";src:url(/target/fonts/SFNS.ttf);font-weight:700;font-style:normal;unicode-range:U+00B7}
@font-face{font-family:"Pen Dot";src:url(/target/fonts/SFNS.ttf);font-weight:400;font-style:italic;unicode-range:U+00B7}
@font-face{font-family:"Pen Dot";src:url(/target/fonts/SFNS.ttf);font-weight:700;font-style:italic;unicode-range:U+00B7}` : "";
  const css = [
    dot,
    sf ? face("Pen Mono", "SFNSMono.ttf", "normal", mono) : "",
    sf ? face("Pen Mono", "SFNSMonoItalic.ttf", "italic", mono) : "",
    face("Pen Sans", "SFNS.ttf", "normal", sans),
    face("Pen Sans", "SFNSItalic.ttf", "italic", sans),
    `.pn,.pn *:not(.tx-pg, .tx-pg *),.bp,.bp *{font-family:${dot ? '"Pen Dot",' : ""}${sf ? '"Pen Mono"' : "Menlo"},"Pen Sans",ui-monospace,Menlo,monospace !important;font-synthesis:none;font-optical-sizing:none;${STROKE[pen] ? `-webkit-text-stroke:${STROKE[pen]} currentColor` : ''}}`,
  ].join("\n");
  document.head.append(Object.assign(document.createElement("style"), { textContent: css }));
  const mono_face = sf ? '"Pen Mono"' : "Menlo";
  await Promise.all([
    ...["400 12px", "500 12px", "600 12px", "700 12px", "italic 400 12px", "italic 700 12px"].map((spec) => document.fonts.load(`${spec} ${mono_face}`, "Ag0")),
    ...["400 12px", "700 12px", "italic 400 12px"].map((spec) => document.fonts.load(`${spec} "Pen Sans"`, "⇧⌘↑↓←→")),
  ]);
}
