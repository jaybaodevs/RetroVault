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

## Overview

**Creative North Star: “The Playable Index”**

RetroVault treats saved resources like finds in a small arcade-era library: ordered and useful first, with the warmth of paper labels, black ink, and bright collection markers. Its interface is an Operate surface, so the expressive details stay around the edges of the work. Search, destination selection, and the saved-resource list remain the clearest elements.

The visual world uses warm paper, firm black outlines, flat color, and compact offset shadows. A small original pixel creature moving through a maze gives the interface a recognizable signature. It is decorative, static by default, and never carries information needed to use the vault.

**Key Characteristics:**
- Paper and ink surfaces with confident, high-contrast outlines.
- Yellow, pink, mint, lavender, and sky blue identify actions and categories.
- Pixel lettering is reserved for short headings; Space Mono carries controls and saved content.
- The layout keeps navigation, the working list, and quick category/queue access distinct.

## Colors

The palette pairs warm reading surfaces with saturated arcade colors; color marks actions and category identity while text stays ink-dark.

### Primary
- **Arcade Yellow** (#FFDA3E): Main action, navigation ground, and key section accents.
- **Bubblegum Pink** (#F28BC9): Selected navigation and alternate summary highlight.

### Secondary
- **Mint** (#76E7BC): Queue and category identity, including completed states.
- **Lavender** (#B88AF2): Summary emphasis and the pixel-maze art backdrop.
- **Sky Blue** (#98DBEE): Additional category marker color.

### Neutral
- **Warm Paper** (#F8F2E7): Main application canvas.
- **Fresh Paper** (#FFFDF8): Cards, forms, and saved-link surfaces.
- **Black Ink** (#151515): Primary text, outlines, and hard shadows.
- **Muted Ink** (#514B43): Supporting copy and secondary link details.
- **Focus Purple** (#7254A0): Visible keyboard focus outline.

**The Ink Rule.** Keep text and outlines ink-dark. Bright colors identify state and action; they do not replace readable foreground contrast.

## Typography

**Display Font:** Silkscreen (with Courier New, monospace fallback)
**Body Font:** Space Mono (400 and 700, self-hosted WOFF2 with system monospace fallbacks)
**Label/Mono Font:** Space Mono

**Character:** Silkscreen gives brief headings an arcade label quality. Space Mono keeps titles, notes, forms, and navigation steady and easy to scan. Long user-supplied text stays in the body face.

### Hierarchy
- **Display** (700, responsive 1.55–2.15rem, 1.2 line-height): Main library heading.
- **Headline** (700, 1.3rem, 1.4 line-height): Dialog headings.
- **Title** (700, 15px, 1.4 line-height): Saved-link titles.
- **Body** (400, 14px, 1.5 line-height): General copy and saved notes.
- **Label** (700, 13px): Form labels and compact controls.
- **Metadata** (400, 12px): URLs, timestamps, and secondary details.

**The Two-Voice Rule.** Use pixel lettering for short headings only; use Space Mono for information people need to read or act on.

## Layout

The desktop library uses a fixed-width paper sidebar with a yellow brand header, a flexible main workspace, and a narrower utility rail. The sidebar provides Home, All Resources, Collections, Tags, Favorites, and Archive destinations, followed by dynamic collections and tags with real resource counts and inline creation. The main workspace begins with persistent search and Add Resource controls. Home shows account-derived counts, recent resources, queue shortcuts, and collection shortcuts; All Resources is a separate full active-resource list. The utility rail appears on Home and contains actual queue and collection shortcuts.

At 1180px, the utility rail moves below the list. At 760px, the sidebar becomes a drawer and the utility panels stack below content. At 480px, the menu and Add Link controls compact to icon-sized buttons while keeping 44px targets. The app canvas supports 320px minimum width. Spacing uses tight groups with broader gaps between regions.

## Elevation & Depth

Depth comes from hard black offset shadows paired with visible borders, consistent with the chosen neo-brutalist world. Interactive cards and primary controls shift slightly toward their shadow on hover and press; the shadow reduces to make that response feel physical. Focus uses a separate purple outline and does not depend on shadow.

### Shadow Vocabulary
- **Hard Shadow** (`4px 4px 0 #151515`): Summary cards, utility cards, and signature art.
- **Raised Action** (`3px 3px 0 #151515`): Primary buttons, selected navigation, and search.
- **Large Surface** (`8px 8px 0 #151515`): Authentication and dialog surfaces.

**The Offset Rule.** Use a visible outline and a consistent offset when giving a surface depth; do not add soft ambient shadows.

## Shapes

Controls and panels use square-forward corners with small radii from 4px to 8px. Strong 2px or 3px ink borders define the edges. Chips and navigation markers use compact rectangular shapes. The pixel-maze artwork uses crisp-edged geometry.

## Components

### Buttons
- **Primary:** Yellow fill, 3px ink border, 6px corners, and a short hard shadow; hover and press shift toward the shadow.
- **Secondary:** White or transparent fill, 2px ink border, compact 4px corners.
- **Focus:** 3px purple outline with a 2–3px offset.

### Chips
- **Style:** Compact rectangular labels with ink border and lavender, mint, or yellow fills.
- **State:** Category color is decorative identity; the chip text remains ink-dark.

### Cards / Containers
- **Corner Style:** 7–8px for major panels; 4–6px for controls.
- **Background:** Fresh Paper for saved links and utility panels; category color for overview cards.
- **Shadow Strategy:** Hard offset ink shadow as described in Elevation & Depth.
- **Border:** 3px ink outline for major surfaces.

### Inputs / Fields
- **Style:** White fill, ink text, 2px ink stroke, and 4–6px corners.
- **Focus:** Purple outline with visible offset; search also uses a focus-within outline.

### Navigation
- **Style:** Paper sidebar under a yellow brand header, with Home, All Resources, Collections, Tags, Favorites, and Archive destinations. Dynamic collection and tag rows use distinct marks and right-aligned item counts.
- **Creation:** Plus actions open inline collection or tag name fields; Manage Collections remains available for rename and delete.
- **State:** The selected view uses a pink fill, ink outline, and small hard shadow.
- **Footer:** Private library and sign-out controls sit above a checkerboard strip.
- **Mobile:** The same navigation becomes a drawer over a dimmed backdrop.

### Pixel Maze Art
- Original crisp SVG geometry pairs a round pixel creature with a small maze. It has no motion loop and is hidden from assistive technology when decorative.

## Do's and Don'ts

### Do:
- **Do** use account-derived counts and the user's actual categories.
- **Do** keep 44px minimum heights for primary controls and navigation targets.
- **Do** preserve keyboard focus and reduced-motion support.
- **Do** use the pixel illustration as a small supporting signature.

### Don't:
- **Don't** add sample counts, hard-coded categories, external quick links, or features that are not part of the vault.
- **Don't** use pixel type for long titles, notes, or form text.
- **Don't** make the pixel artwork move continuously or rely on it for meaning.
