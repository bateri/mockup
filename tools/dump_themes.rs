//! Writes every embedded bateri theme, and the surface colours bateri derives
//! from it, as JSON — the mockup's ground truth (`mockup/lib/themes.js`).
//! Copied into `crates/bt-core/examples/` of a scratch checkout and run there;
//! see `mockup/tools/dump-themes.sh`.

use bt_core::{LinearRgba, Theme};

fn hex(c: u32) -> String {
    format!("#{:06x}", c & 0xff_ffff)
}

fn bytes(b: [u8; 3]) -> String {
    format!("#{:02x}{:02x}{:02x}", b[0], b[1], b[2])
}

fn linear(c: LinearRgba) -> String {
    let s = c.to_srgb();
    let byte = |v: f32| (v.clamp(0.0, 1.0) * 255.0).round() as u8;
    bytes([byte(s[0]), byte(s[1]), byte(s[2])])
}

fn main() {
    let groups = Theme::embedded_groups();
    let group_of = |name: &str| groups.iter().position(|g| g.contains(&name)).unwrap_or(0);
    let mut out = Vec::new();
    for name in Theme::embedded_names() {
        let t = Theme::embedded(name).expect("listed theme");
        let ansi: Vec<String> = t.ansi.iter().map(|c| format!("\"{}\"", hex(*c))).collect();
        let (shadow, glow) = t.dock_depth();
        out.push(format!(
            concat!(
                "{{\"name\":\"{}\",\"title\":\"{}\",\"group\":{},\"dark\":{},",
                "\"background\":\"{}\",\"foreground\":\"{}\",\"dim\":\"{}\",\"accent\":\"{}\",",
                "\"cursor\":\"{}\",\"selection\":\"{}\",\"search_match\":\"{}\",\"search_current\":\"{}\",",
                "\"success\":\"{}\",\"error\":\"{}\",\"info\":\"{}\",\"warning\":\"{}\",",
                "\"ansi\":[{}],",
                "\"derived\":{{\"quiet\":\"{}\",\"separator\":\"{}\",\"ground\":\"{}\",\"focus_frame\":\"{}\",",
                "\"dock_ground\":\"{}\",\"dock_rim\":\"{}\",\"dock_shadow\":\"{}\",\"band\":\"{}\",",
                "\"raised1\":\"{}\",\"raised2\":\"{}\",\"dock_depth\":[{},{}]}}}}"
            ),
            name,
            Theme::embedded_title(name).unwrap_or(name),
            group_of(name),
            t.is_dark(),
            hex(t.background), hex(t.foreground), hex(t.dim), hex(t.accent),
            hex(t.cursor), hex(t.selection), hex(t.search_match), hex(t.search_current),
            hex(t.success), hex(t.error), hex(t.info), hex(t.warning),
            ansi.join(","),
            linear(t.quiet_linear()),
            bytes(t.separator_srgb()),
            bytes(t.ground_srgb()),
            bytes(t.focus_frame_srgb()),
            bytes(t.dock_ground_srgb()),
            linear(t.dock_rim_linear()),
            linear(t.dock_shadow_linear()),
            bytes(t.band_srgb()),
            linear(t.raised_linear(1)),
            linear(t.raised_linear(2)),
            shadow, glow,
        ));
    }
    println!("[\n{}\n]", out.join(",\n"));
}
