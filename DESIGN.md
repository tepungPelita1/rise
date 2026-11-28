# Rise — Design

This is the starting point for any UI work on Rise. Read it before building a new feature.

The rules are layered like this:

1. [`design-system/taskhq/pages/v2-playful-bento.md`](design-system/taskhq/pages/v2-playful-bento.md) is the **base layout**: pastel bento cards, pill nav, colour per area, heatmap.
2. **This file adds the v3 mood, "Interface as Type"** (2026-11-27). Use it for new features and hero moments.
3. [`design-system/taskhq/MASTER.md`](design-system/taskhq/MASTER.md) is the old generated baseline. It only applies where the two files above say nothing.

Tokens live in [`src/app.css`](src/app.css). New tokens from this file go there too, and should never be hard-coded in components.

---

## v3 mood: "Interface as Type"

### What the references share

The user shared four references. Each one takes a piece of **everyday phone or editor UI**, such as a chat bubble, text-selection handles, a design-tool bounding box, a context menu or a loading bar, and blows it up into **typography and decoration**. Each piece is flat, sits on a calm warm background, has big type mixed from 3–4 type styles, and uses **one saturated accent per piece**.

| Reference | What we take |
|-----------|--------------|
| **Chat poster** (message app frame, "They quit starting from zero every time.") | The phone chat frame used as a poster. A green sent-bubble with a "Read 4:06 PM" receipt. A **type collage** where light grotesk, regular serif, ultra-black serif and italic serif lock together into one sentence with tight leading. A **grey selection box with caret handles** behind the italic words. A **dashed bounding box with small pink corner squares** around one phrase, like a design tool. Off-white paper grain. |
| **Bitmap pairing** ("For All Your Pairing Needs") | A **pixel/bitmap font paired with a grotesk and a narrow serif**. Styles change line by line, and even **letter by letter inside one word**. Black on white, huge stacked centered lines with very tight leading, and a small centered caption below. |
| **Selection menu** ("artem shcherban") | **Blue text-selection highlight** with round drag handles on a serif name. A **floating pill context menu** (Copy · icon · Find Selection · ›) with a soft shadow and thin dividers. Lots of white space. |
| **Blob loading bar** → replaced by **segmented bar** | First reference: a mustard fill with a bulging knob. The user later swapped it for a segmented bar: orange ticks plus one grey block, inside a hairline box, with numbers kept outside the bar. |

### Mood in one line

> A friendly OS that got a bit carried away: real UI parts, oversized and remixed into type.

This adds to the v2 "chaotic but on-theme" direction and doesn't replace it. Bento cards, pastels and stickers stay. The new layer is **UI props** and **louder type pairing**.

---

## Type

Bricolage Grotesque, Instrument Serif and Space Mono stay. v3 adds two roles:

| Role | Font | Use |
|------|------|-----|
| Grotesk (UI + light words in a collage) | Bricolage Grotesque 300–800 (`--font-body`, `--font-display`) | Body, buttons. Use the light 300 weight for small "lead-in" words in a headline, like the chat poster's "They quit". |
| Italic accent | Instrument Serif italic (`--font-serif`) | One accent phrase per heading, as in v2. It also gets the selection highlight. |
| **Black serif (new)** | **Fraunces** (variable, 400–900, `opsz` axis) → `--font-serif-black` | The heavy punch word(s) in a headline, like "from zero". Use 900 with tight tracking (-0.04em). Fraunces 400 also works for the regular serif word ("starting"). |
| **Pixel (new)** | **Silkscreen** (or Pixelify Sans for a softer look) → `--font-pixel` | Bitmap letters swapped into words, counters, tiny labels, empty states. Never use it for body text. |
| Mono | Space Mono (`--font-mono`) | Receipts and meta ("Read 4:06 PM", timestamps, %, sticker labels). |

### Type collage rules
- A collage headline mixes **3–4 styles at most**: light grotesk + regular serif + black serif + italic serif, or grotesk + pixel + narrow serif.
- Set line-height to **0.85–0.95**, so words nearly touch and letters of different lines interlock. Size the black serif line biggest.
- **Letter swaps:** you can set 1–3 letters inside a word in `--font-pixel` (e.g. P**a**ir**i**ng). Wrap the word in one element with `aria-label` holding the full word, so screen readers don't spell it out.
- Use at most **one collage per screen**, on the hero, an empty state or a celebration. Everything else keeps the v2 headline style.
- Centered stacks are fine for hero moments. Keep cards left-aligned.

---

## UI props (new components)

These are decorative or semi-functional pieces. Each card or section gets **one prop at most**. Draw them with CSS and SVG, never as images, so they follow the theme.

### 1. Chat bubble
- The sent bubble uses `--build` green, or `--lime` for a softer look, with `--on-pastel` text, a 28px radius and a small tail at the bottom right. The received bubble uses `--surface-2` with `--text`.
- Put a receipt line under the bubble in `--font-mono` at 12px in `--text-muted`, with the first word bold: **Read** 4:06 PM.
- Use it for nudges and system "messages" (e.g. *"You planned 3. You did 2."*), onboarding and reminders.
- Optional frame: a minimal header with an avatar circle and the name in caps. **Never copy a real app's chrome or branding.** Keep it generic and use Rise's own star mark as the avatar.

### 2. Selection highlight + caret handles
- Draw a highlight block behind words. Use `--select` (grey `#cfcfcf` / dark `#3a3a3e`) for the poster feel and `--select-blue` (`#cfe3ff` / dark `#1e3a5f`) for the iOS feel.
- Add carets: a 2px vertical line the height of the text, with an 8px dot at the bottom of the start caret and the top of the end caret (reversed on the chat poster, so the dot sits outside the text). Blue handles use `--select-handle` `#0a84ff`.
- Use it to emphasise the italic phrase of a headline, to mark "what you selected" (current goal, today's pick), and for search hits.
- It can draw itself on load: the highlight grows left→right in 400ms. Skip that under `prefers-reduced-motion`.

### 3. Bounding box (design-tool selection)
- A 1px dashed `--text` outline with 6px padding, and **6×6px squares at the corners** filled `--self` pink with a 1px `--ink` border.
- Use it around a word or chip that is "being edited" or new: drafts, unsaved items, the item being dragged, or "rename me".

### 4. Floating context menu (pill)
- `--surface` fill, 999px radius, padding 6px, `--shadow-lift`, and 1px `--border` hairline dividers between items. Items are 15px Bricolage 500. The last item can be a round `›` button on `--surface-2`.
- Use it for **real** quick actions on a selected item (Done · Later · Edit · ›) in place of a plain dropdown. It must stay keyboard reachable and have `role="menu"`.

### 5. Segmented progress bar
*(Replaced the blob bar on 2026-11-27 after the user picked a segmented "Project Momentum" style.)*
- The container is a pill-ish box with a 10px radius, 1px `--border` and `--surface` fill, 36px tall and 4px padding.
- The value part is a row of **thin vertical ticks**: 6px wide with a 3px gap and 3px radius. The tick count follows the bar width.
- The rest is **one soft block** in `--surface-2` with a 6px radius. It is not split into ticks.
- For Renewals the ticks show time **left**, like a battery: full right after renewing, empty on expiry day (changed 2026-11-28; "fills up as it nears" read backwards).
- Tick colour follows real days left, not the percentage: `--heat-3` green above 30 days, `--orange` for 8–30 days, `--danger` for 7 or fewer or expired.
- Renewal cards show the days left as a big 40px number above the bar ("80 days left"), with the expiry date and cycle in mono below.
- Put the numbers outside the bar: the big value goes above or in the card header, and the "x of y" or "Expires in …" line goes below (mono or body). Nothing goes inside the bar.
- Ticks pop in left→right (12ms stagger, capped at 600ms). Under reduced motion they don't animate.
- Component: `src/lib/components/SegmentBar.svelte` (`value` 0..1, `tone`, `ariaLabel`).

---

## Colour additions

Add these to `src/app.css` with light and dark values when the first feature needs them:

| Token | Light | Dark | Use |
|-------|-------|------|-----|
| `--mustard` | `#ffb800` | `#ffc53d` | Pixel counters, one-off accent |
| `--orange` | `#f7931e` | `#ffa13d` | Segmented progress ticks |
| `--track` | `#c8b08e` | `#3a342b` | Spare (old blob track) |
| `--sand` | `#e8d9be` | `#2a251d` | Warm feature-card background |
| `--select` | `#cfcfcf` | `#3a3a3e` | Grey selection highlight |
| `--select-blue` | `#cfe3ff` | `#1e3a5f` | Blue selection highlight |
| `--select-handle` | `#0a84ff` | `#4da3ff` | Caret handles |

Keep **one saturated accent per element**. A card that already has a green bubble shouldn't also get an orange bar.

## Texture
- You can put very light paper grain (SVG `feTurbulence` noise at 3–4% opacity) on hero and poster-style cards. Don't put it on regular cards or lists.

## Accessibility & behaviour
- Real text stays real text. Carets, handles and bounding boxes are decoration with `aria-hidden="true"`.
- Highlights must keep AA contrast for the text on top. Check dark mode.
- Every animation in this file respects `prefers-reduced-motion`.
- Props are flavour. Each screen should still read clearly if they were removed.
