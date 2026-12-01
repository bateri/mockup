# Settings window mockup

`../../settings.html`: bateri's Settings window as it is in the app (`main` `ea67b02`). The **Settings** button at the top of `../../index.html` opens it too; a setting changed there goes to the terminal window beside it. No build step: double-click the file to open it.

- `app.js`: every row of the window in one table (in `pages.rs` order), the theme colors (`look.rs`), the theme gallery, the examples, search, the scenarios.
- `apps.js`: the Apps page and the key/Remove sheets, with their own scenarios (sets 094, 095).
- `keyboard.js`: the Keyboard page's table: every command in menu order, generated from `table.rs` and `menu.rs`.
- `fonts.js`: the eight families bateri bundles (set 091) and the symbol font, as `data:` URLs. Chrome refuses to load fonts from `file://`, hence this.
- `font-features.js`: each font's `ss`/`cv`/`zero` options, the names the font gives them and the letters they change; read from the font's own GSUB and `name` tables.
- Themes come from `../themes.js` (the same dump as the window mockup).

To refresh (if the fonts or their options change):

```sh
tools/settings-fonts.sh ../bateri   # a bateri checkout that has assets/fonts
```

The script needs `pyftsubset` (fonttools): only the symbol font is cut down, to the icons the example draws.

URL for a screenshot: `../../settings.html#s=font-obel&c=dark`, `#p=apps&c=light`; `wh=1300` makes the window taller, `open=font` opens the Font list. `c` is the system's appearance: with the theme on Match System the window follows it; with a single theme chosen it is drawn in that theme's colors.

## License

The eight code fonts are under the SIL Open Font License 1.1 and are embedded unmodified. Each family's license, with its own copyright line and any Reserved Font Name, is in `licenses/{Family}-OFL.txt`, copied from bateri's `assets/fonts/{Family}/OFL.txt` by `tools/settings-fonts.sh`. Symbols Nerd Font is MIT (`licenses/SymbolsNerdFont-LICENSE.txt`); the icon sets inside it keep their own licenses.
