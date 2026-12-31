@AGENTS.md
@../AGENTS.md

# Brand colors (mandatory)

supeer.app brand (the logo's heart). The UI uses only these colors. Do not add any other color, in a class, a style or
a constant. The tokens and gradients are defined in `app/globals.css` (`@theme` and `:root`). Use the token classes,
not raw hex values.

| Role | Hex | Token class |
|---|---|---|
| Primary (buttons, links, prices, active states, icons) | `#38C792` | `bg-primary`, `text-primary`, `border-primary` |
| Brand accents (gradients, avatars, gentle highlights) | `#FF63A0` `#FC413D` `#FFD60C` `#38C792` `#3388FE` | `brand-pink`, `brand-red`, `brand-yellow`, `brand-green`, `brand-blue` |
| Secondary (soft fills, selected rows, info boxes) | `#ADE3CF` | `bg-secondary`, `border-secondary` |
| Main text | `#202939` | `text-ink` |
| Secondary text (hints, labels, placeholders, struck-out prices) | `#697586` | `text-muted` |
| Disabled text | `#B4BAC2` | `text-faint` |
| Borders and dividers | `#E5E5E5` | `border-line`, `divide-line` |
| Filter chip border (All, categories, statuses) | `#CECECE` | `border-chip` |
| Disabled button | `#38C79280` | `disabled:bg-primary-disabled` |

Buttons and gradients (all in `app/globals.css`):

- **Primary action** (yellow → green → blue, 130°, white text): every `bg-primary` button or link and every
  `btn-raised bg-primary` + circle gets it automatically. Keep writing `bg-primary`; do not repeat the gradient.
- **Highlighted action / payment** (pink → red): every dark `bg-ink` / `bg-black` button (Pay Now, Accept & Pay) gets
  it automatically; elsewhere use `btn-warm`, sparingly, so the two kinds stay distinct.
- **Pay buttons are solid black** (owner's choice, 2026-12-05): every button that pays (Pay Now, Accept & Pay, Pay ৳…,
  Pay due, Pay & Recharge) is `btn-solid-ink bg-ink text-white`, which opts out of the pink → red highlight.
- **Outlined action** (the secondary button): every `border-chip bg-white` button (Switch Account, Back, Cancel,
  Decline) gets the gradient border automatically: white inside, `text-ink`, a yellow → green → blue border. Write a new
  outlined button as `border border-chip bg-white text-ink`, never `border-ink` / `border-line`; elsewhere (not a
  `<button>`) use `btn-outline-gradient`.
- All gradients run corner to corner (`to bottom right`): yellow top-left, blue bottom-right, on any button shape.
- **Selected or hovered card** (a package, the Custom card, an option in the cart): `gradient-frame` (always) or
  `gradient-frame-hover` (hover / focus), a thin 1px yellow → green → blue frame over the card's `border-line`; never
  `border-primary`. A card with `overflow-hidden` adds `border-transparent [--frame-inset:0px]`.
- **Tap to Schedule and the calendar it opens** are the one warm family (owner, 2026-12-19): every button that
  opens `SchedulePickerDialog` and, inside it, the picked day, the picked time window and Confirm are pink → red
  (`btn-warm`, `gradient-frame-warm`, `chip-soft-warm`). Nowhere else does a picked thing wear the warm tint.
- **Selected chip / category pill**: `chip-soft` (airy yellow-mint-blue tint, `text-ink`); `filterChipClass` uses it.
- **Avatar without a photo**: `avatarTone(id or name)` from `lib/avatar-tone.ts` (a brand colour per person).
- Badges, dots and progress bars stay solid `bg-primary`: the gradient is for actions only.

Typography: `--font-brand` is Noto Sans Bengali, one font for Bangla and English (loaded in `app/layout.tsx`); the
mobile app uses the same font. Use `var(--font-brand)`, never a font of its own.

Two languages, English and Bangla (owner, 2026-12-19). **English is still what you write in the code**: the English
sentence *is* the key, so a string is translated by wrapping it, never by inventing a key name.

- `const t = useT();` (`lib/i18n/index.ts`), then `{t('Log out')}`, `title={t('Search')}`. In English `t` is the
  identity function, so the second language costs nothing until it is chosen.
- The Bangla line goes in `messages/bn.json`, keyed by that same English sentence. A string with no entry falls
  back to English, so a half-translated screen is never broken.
- **Wrap it where the string is drawn, not where it is written.** `ChipRow`, `UnderlineTabs`, `PanelIconButton`,
  `HeaderOptionsMenu`, `LoadingState`, `OrderSelect` and the `SidebarLoading` / `SidebarEmpty` / `SidebarError` lines
  already translate what they are given, so every filter chip, tab, menu item and empty state in the app follows
  from one place. Do not wrap the same string again at the call site.
- A count is appended **after** translating (`` `${t(chip)} (${count})` ``), or the lookup misses.
- Bangla is everyday mixed Bangla, as people actually speak: Bangla spelling, the English words they already use
  (`রিভিশন`, `কমিশন`, `লগ আউট`), never formal or pure Bangla. A category or anything an admin typed is data and is
  never translated: it is simply absent from the dictionary and passes through.
- The language is one click, no dropdown: `LanguageToggleButton` in the profile panel's icon column, stored by
  `store/useLanguageStore.ts`, applied before paint by `lib/i18n/LanguageGate.tsx`. **English is the default.**

Numbers, prices and dates use the `en-GB` locale (`৳86,980`, `5 December 2026`), never `bn-BD`, in both languages.

Layout surfaces:

- Left navigation rail (profile, chat icons), the chat space and the middle canvas: `#EEF0F9` (`bg-surface`).
  The whole app's background is this one colour (owner, 2026-12-31; it replaced `#F7F5F3`).
- Top bar (header) and the right-hand side panel: `#FFFFFF` (`bg-panel` or `bg-white`).
- Cards on the chat space are white (`bg-white`), so they stand out from `#EEF0F9`.

Rules:

- Hover on a primary button: `hover:bg-primary/90` (the gradient adds its own soft brighten). Do not invent a darker green.
- Opacity of a palette color (`bg-secondary/60`, `bg-muted/40`) is allowed. A new hue is not.
- A disabled primary button uses `disabled:bg-primary-disabled`, not `disabled:opacity-50`.
- Text on a primary or secondary fill is white or `text-ink`.
- + buttons come in three looks:
  - The + that creates an order from a sidebar header: `btn-warm`, 44px, no white border (pink → red). The client's
    "new order" +, the admin's order + (`StaffSidebarHeader` with `tone: 'warm'`) and the specialist's + (sidebar
    header, same place as the client's; specialists have no + on the rail).
  - Every chat message box's + (`OrderChatComposer`, the partner / specialist + menu): `plus-outline` (white, a
    gradient ring, the + drawn in the gradient through `#supeer-gradient` in `app/layout.tsx`).
  - Every other + and the Join Now button: `btn-raised bg-primary` (soft shadow, primary gradient, no border, like the
    red +). Join Now is a normal 40px button (`h-[40px] px-[20px] text-[14px] font-semibold rounded-[10px]`).

Every popup message (`toast(...)`) is bottom-centre of the screen, 124px up so it clears the chat's message box,
in one shape, through `BrandToaster` (`components/ui/BrandToaster.tsx`; owner, 2026-12-19): a hairline panel, one
small solid status mark, 14px lead and 13px grey body. **The status colour is said once, by the mark** — no
tinted border, no tinted circle behind it, no coloured text. Never add a second `<Toaster>` and never turn
sonner's `richColors` back on: its greens and reds are not ours.

Allowed exceptions (meaning, not decoration). Use these only for the purpose given:

- Error or danger (delete, failed, blocked): `text-danger`, `bg-danger-soft` (`#d64545` / `#fdecec`; the second
  light fill `#fde8e8` has no token yet).
- Warning: `text-warning`, `bg-warning-soft` (amber `#b7791f`, fill `#fff4e5`).
- Rating stars: `#f5a524`.
- The Custom order card's background: white, or the one colour an admin picks for every Custom card (stored in the
  company profile's showcase, `customCard`, set from the card's editor). Only that card.
- Payment brand marks: bKash `#e2136e`, Nagad `#f6921e`.
- The names of chat participants (`NAME_COLORS` in `MessageBubble.tsx`).
- Dark-mode colors (`dark:` and `isDarkMode` branches) are not covered by this palette yet.

# Loading (mandatory)

Never one full-page spinner: every area (rail, sidebar list, canvas, a panel) waits on its own, so what has loaded
shows while the rest still loads.

- An area waiting for its data: `LoadingState` (optional `label`) from `components/ui/BrandLoader.tsx`. It shows
  `BrandLoader`, the supeer heart whose two pieces part and join while it beats.
- Data-shaped places (list rows, cards, a logo, a banner): `Skeleton` (`components/ui/Skeleton.tsx`) in the shape of
  the real thing; `ListRowsSkeleton` for sidebar rows. Never show a built-in default picture or wording instead of
  data that has not loaded.
- A picture that was never uploaded (a service, main service, sub-service, the company logo) is a `Skeleton` filling
  its circle or box, never a default emoji (🛠️) or icon (wrench, camera) (owner, 2026-12-07). Only an upload shows.
- Skeletons are black and white only: grey pulsing on white (built into `Skeleton`). Never a green, mint or gradient
  skeleton, and never one that lets a coloured box behind it show through.
- The page's own start (`app/loading.tsx`, `app/page.tsx` before mount): `AppShellLoading`, the frame with each area
  waiting.
- A small wait inside a button or field keeps its own small spinner or text (`Uploading...`).

# Reading order and grouping (mandatory)

A screen is read before it is used. Owner's standing rule (2026-12-18): a heading must never look like the lines
under it, and every part of a screen must sit in a group of its own.

- **Three levels, never two the same.** One panel, card or section uses:
  - *Section heading*: `text-[13px] font-semibold uppercase tracking-[0.5px] text-muted`
  - *Lead* (the one sentence that carries the point): `text-[15px] font-semibold leading-snug tracking-[-0.2px] text-ink`
  - *Body / list items / hints*: `text-[13px] font-normal leading-relaxed text-muted`
  A heading and its body sharing a size **and** a weight is a bug: nothing reads as the heading then.
- **Group, then space.** Each part is its own `<section>`. Between sections: **24px** (`mt-[24px]`). Inside one:
  **8–12px** (`gap-[10px]`). The gap above a heading is what says a new part has begun, so never separate sections
  by a line of text alone.
- **Quiet supports loud.** Only one thing in a group is `text-ink` and semibold; everything beside it is `text-muted`
  and normal. Bullets, ticks and numbers are `text-muted`, never the brand green (it is for actions).
- **Short lines.** A heading, a lead or a list item is about **seven words**, never a paragraph. See the same rule for
  hints and notes further down.

This applies to new screens and to any screen you touch. The order-confirm panels
(`components/modals/order-confirm/`) carry the classes at the top of `OrderAdvanceOfferPanel.tsx` as the worked
example; reuse those names rather than writing the sizes again.

# Restyling a screen (mandatory)

The standing rule (owner, 2026-12-18): when the owner says a screen looks bad, or asks for a design change, apply
every rule below without being asked again. They are what turned the logged-out landing's brand page from noise into
a page (`components/super-app/GuestLanding.tsx`, `ShowcaseStats` in `CompanyShowcaseView.tsx`): read those two as the
worked example.

- **One loud thing per screen.** The brand gradient marks what to *do*: buttons, the chosen card, the + . Data never
  wears it. Four gradient-framed cards side by side read as four rainbows, not as four numbers. A set of data cards is
  one white panel with one 1px `border-line` around the lot, cut into cells by hairlines (`grid gap-px bg-line`, cells
  `bg-white`), never one frame per card.
- **Group, then space.** Never one flat stack at a single gap: that is why nothing reads as the main thing. Build
  a screen out of 3–5 groups, **24–32px** between them, **6–16px** inside one. Logo + name + tagline are *one* group,
  not three things in a row.
- **Rank, then style.** Decide what the visitor should read first, do next, and only glance at. The first thing is
  big and `text-ink`; the last thing is small, `text-muted` and borderless. Secondary rows (social icons, meta, chips)
  must never be larger or darker than the name they sit under; when in doubt, make them smaller and grey.
- **Cap the width of a row of actions.** A pair of buttons centred on a wide page gets `max-w-[400px]`; a panel of
  numbers `max-w-[560px]`. Full-width-everything is what makes a page look unfinished.
- **A picture that fails is a skeleton.** Not alt text, not a grey box, not an icon: `onError` falls back to the same
  `Skeleton` as a picture that was never uploaded (`ProfilePhoto`). Alt text sitting on a page is always a bug.
- **Type scale, not invented sizes.** Use the three levels of *Reading order and grouping* above. A page's own title
  may go to 30px bold `tracking-[-0.8px]`; nothing else invents a size.
- **Say what you moved.** Reordering a part the owner once placed is allowed when it serves the reading order, but it
  goes in the reply in one line, with the offer to put it back.

# Icons (mandatory)

- Every UI icon comes from Hugeicons (https://hugeicons.com/icons), through `@hugeicons/core-free-icons` and
  `<HugeiconsIcon>` from `@hugeicons/react`. Do not add icon files to `public/` or use another icon set.
- `public/` keeps only pictures that are not icons: the brand logo, store badges, the QR code, illustrations.
- One exception: the completed mark is the brand file `public/welcome/checkmark-circle-complite.svg` (owner,
  2026-12-29; it replaced the filled badge `public/chat-list/verify-icon.svg`), always through `VerifiedMark`
  (`components/super-app/VerifiedMark.tsx`).
- A second exception: the tick beside a person's name, the brand files `public/avatars/otp-verify.svg` (black, the
  number verified by OTP) and `public/avatars/pay-verify.svg` (blue, paid verification on top of it), always through
  `MemberVerifyTick` (`components/super-app/MemberVerifyTick.tsx`), never one of them on its own.
- A third exception: the four status marks inside a popup message (`BrandToaster`), drawn as inline SVG in that
  one file (owner, 2026-12-19): an 18px solid disc with a white mark cut out of it, one family across success,
  danger, warning and information. A library glyph in a tinted circle read as decoration at that size.
- A fourth exception: the two payment brands' own marks on the payment choice, `public/payment/sslcommerz-logo.png`
  and `public/payment/bkash-logo.png` (`PaymentMethods`). A mark that has not been put there yet falls back to a Hugeicons
  sign, so the choice is never broken by a missing file.
- Left-rail icons use `RailIconButton` / `railIconClass` (`components/super-app/RailIconButton.tsx`):
  selected = `chip-soft` circle (the airy brand tint) with a white border around it; not selected = no background.

# One layout (mandatory)

- The app is one page (`app/page.tsx`): rail, sidebar list, canvas, right panel. A tab changes only the components and
  data inside these four areas, never their size, fonts or colors.
- Every staff sidebar header is `StaffSidebarHeader` (`components/super-app/admin/AdminProfileHeader.tsx`): 44px photo,
  15px name, role badge, 40px green +. Do not build another profile header.
- Buttons: 40px high, `text-[14px] font-semibold`, `rounded-[10px]`. The one larger action is the Tap to Schedule bar.
- Every row of filters or tabs (sidebar filters, Overview · FAQ · How to Order · Review · Details, editor tabs) is
  `ChipRow` / `filterChipClass` (`components/super-app/ChipRow.tsx`). Do not style a new chip or tab by hand.
- One exception, one level above the chips: a choice of **which list** at the top of a sidebar (the counselor's
  "My Orders | All Orders"; staff's one Support page "Client | Partner | Specialist",
  `SupportHubTop`; owner, 2026-12-07) is `UnderlineTabs` (`components/super-app/UnderlineTabs.tsx`): full
  width, equal tabs, above the search, the chosen one with the brand gradient underline. The chips below still filter
  inside it.
- Every chat's message box is `OrderChatComposer` (`components/super-app/order-chat/OrderChatComposer.tsx`) for every
  role: attach, text, voice, call / send, and a green +. Role-only buttons go in its `actions` slot; a role with its own
  + menu (partner, specialist) passes `hasOwnPlusMenu` so the default + is left out.
- Sidebar lists keep a 16px gutter on both sides (`px-[16px]` on the list, the search and the chips), so a selected
  row's background never touches the sidebar's edges.
