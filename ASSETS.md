# Assets

This file is the licence register for every visual and media asset used in this repository.
Nothing is used in a production build until it has a row here with a recorded source and licence.

## Rules

- Licensed for commercial use, with source and licence recorded in the table below.
- Raster images ship as WebP or AVIF in multiple sizes, from one consistent art direction.
- No empty grey image boxes anywhere, at any breakpoint.
- Generated imagery is marked illustrative in this file and in the interface, and is never presented as a real product, a real person or a real project.
- 3D models are glTF with a recorded commercial licence. No primitive stand-in shapes that read as dolls or mannequins.
- Fonts are self-hosted with their licence text shipped in the repository.
- If a licence cannot be established, the asset is not used.

## Registered assets

| ID | Asset | Type | Path or source | Licence | Attribution required | Status |
| --- | --- | --- | --- | --- | --- | --- |
| A-000 | (no asset is cleared yet) | - | - | - | - | NOT STARTED |

## Fonts

Candidates named in the delivery protocol: Readex Pro, IBM Plex Sans Arabic, Noto Kufi, El Messiri for Arabic; Fraunces or Inter for Latin.
Licence status for each font used in this project is recorded here at gate G1, before the font ships.

| Font | Weights | Source | Licence | Status |
| --- | --- | --- | --- | --- |
| Alexandria Variable | 100 to 900, variable | Google Fonts, self-hosted at `apps/web/public/fonts/alexandria-arabic-wght-normal.woff2` and `alexandria-latin-wght-normal.woff2` | SIL Open Font License 1.1 | IMPLEMENTED; licence text not yet in the repository, add at G2 |
| Manrope Variable | 200 to 800, variable | Google Fonts, self-hosted at `apps/web/public/fonts/manrope-latin-wght-normal.woff2` | SIL Open Font License 1.1 | IMPLEMENTED; licence text not yet in the repository, add at G2 |
| IBM Plex Mono | 400, 500 | Google Fonts, to be self-hosted under `apps/web/public/fonts/` | SIL Open Font License 1.1 | NOT STARTED (G2) |

Arabic and Latin are paired deliberately: Alexandria carries both scripts at body sizes, Manrope carries Latin display and interface text, and IBM Plex Mono is Latin only, used for code, document IDs, VAT numbers and tabular figures. Arabic inside a code block renders in Alexandria, never in a fallback.

## 3D and motion

| Item | Format | Source | Licence | Status |
| --- | --- | --- | --- | --- |
| (none chosen yet) | - | - | - | NOT STARTED |

## Icons

| Item | Format | Source | Licence | Status |
| --- | --- | --- | --- | --- |
| Lucide subset | Inline SVG, tree-shaken per icon, 24px grid, 2px stroke | https://lucide.dev | ISC | NOT STARTED (G2); icons are never shipped as a font |

## Generated imagery

| Item | Where used | Marked illustrative | Status |
| --- | --- | --- | --- |
| (none) | - | - | NOT STARTED |

## Blocked on the owner

Real product photography, client logos, team photographs and any brand asset that only the owner holds are tracked in CONTENT_NEEDS.md until they arrive here with their rights recorded.
