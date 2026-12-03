---
name: RetroVault
description: A private library with an arcade-era paper-and-ink interface.
colors:
  ink: "#151515"
  paper: "#F8F2E7"
  paper-light: "#FFFDF8"
  arcade-yellow: "#FFDA3E"
  bubblegum-pink: "#F28BC9"
  mint: "#76E7BC"
  lavender: "#B88AF2"
  sky: "#98DBEE"
  muted-ink: "#514B43"
  focus-purple: "#7254A0"
typography:
  display:
    fontFamily: "Silkscreen, Courier New, monospace"
    fontSize: "clamp(1.55rem, 2.5vw, 2.15rem)"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "-0.045em"
  body:
    fontFamily: "Space Mono, SFMono-Regular, Consolas, Liberation Mono, monospace"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Space Mono, SFMono-Regular, Consolas, Liberation Mono, monospace"
    fontSize: "13px"
    fontWeight: 700
    lineHeight: 1.4
  metadata:
    fontFamily: "Space Mono, SFMono-Regular, Consolas, Liberation Mono, monospace"
    fontSize: "12px"
    fontWeight: 400
    lineHeight: 1.5
rounded:
  sm: "4px"
  md: "6px"
  lg: "8px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
components:
  button-primary:
    backgroundColor: "{colors.arcade-yellow}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "0 18px"
    height: "46px"
  input:
    backgroundColor: "#FFFFFF"
    textColor: "{colors.ink}"
    rounded: "{rounded.sm}"
    padding: "9px 11px"
  category-selected:
    backgroundColor: "{colors.bubblegum-pink}"
    textColor: "{colors.ink}"
    rounded: "5px"
    padding: "8px 10px"
  item-tag:
    backgroundColor: "#E7D8FF"
    textColor: "{colors.ink}"
    rounded: "{rounded.sm}"
    padding: "4px 7px"
---

# Design System: RetroVault

<!-- impeccable:design-map -->
Name: RetroVault
Colors: primary: arcade-yellow #FFDA3E; secondary: bubblegum-pink #F28BC9; tertiary: mint #76E7BC; neutral: ink #151515; secondary: lavender #B88AF2; secondary: focus-purple #7254A0 (+4 more in the sidecar)
Fonts: Silkscreen (display); Space Mono (body, label)
Spacing: xs 4px, sm 8px, md 16px, lg 24px
Radius: sm 4px, md 6px, lg 8px
North Star: “The Playable Index”
Sidebar: paper surface under a yellow brand header. Home, All Resources, Collections, Tags, Favorites, and Archive are distinct destinations. Dynamic collections and tags show account-derived counts and have inline creation controls; private account controls sit above the checkerboard footer.
Rules:
- The Ink Rule. Keep text and outlines ink-dark.
- The Two-Voice Rule. Use pixel lettering for short headings only; use Space Mono for information people need to read or act on.
- The Offset Rule. Use a visible outline and a consistent offset when giving a surface depth; do not add soft ambient shadows.
Elevation:
- Hard Shadow: 4px 4px 0 #151515
- Raised Action: 3px 3px 0 #151515
- Large Surface: 8px 8px 0 #151515
Don't:
- Don't add sample counts, hard-coded categories, external quick links, or features that are not part of the vault.
- Don't use pixel type for long titles, notes, or form text.
- Don't make the pixel artwork move continuously or rely on it for meaning.
Do:
- Do use account-derived counts and the user's actual categories.
- Do keep 44px minimum heights for primary controls and navigation targets.
- Do preserve keyboard focus and reduced-motion support.
- Do use the pixel illustration as a small supporting signature.
Full: .impeccable/design-full.md (read a section when you need its detail)
