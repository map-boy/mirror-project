# WoMirror

**See it on you. Know it fits.**

WoMirror turns a phone, or a screen behind mirror glass in a shop, into a smart mirror for women in Rwanda. She sees herself, takes photos and short videos, finds out which size really fits, and orders from different shops.

> This file is the truth about what WoMirror **is**. [progress.md](progress.md) is the truth about what is **done**. If any other page disagrees with these two, these two win, and the other page must be fixed in the same pull request.

## The five rules

Every change must keep these. If an idea breaks one, change the idea.

1. **Never guess a fit.** The answer is FITS, DOES NOT FIT or NOT PROVEN. FITS is said only when the numbers prove it, with the measuring error counted against us. ([ADR 0002](docs/adr/0002-strict-fit-engine.md))
2. **Her body stays with her.** Photos, videos and measurements are never stored on our servers. ([ADR 0003](docs/adr/0003-body-data-stays-with-her.md))
3. **A pretty picture is not proof.** Try-on pictures and video styles may be fun. They never decide a fit.
4. **Women 18 and over only.**
5. **Rwanda first.** Kinyarwanda, French and English. Prices in RWF. Works on a cheap phone with slow internet.

## Run it on your computer

You need Node.js 22.13 or newer, and pnpm 10. In PowerShell, from this folder:

```powershell
pnpm.cmd install
pnpm.cmd dev
```

Open http://localhost:5173. For the shop mirror, open http://localhost:5173/?kiosk=1.

The scanner works in the browser with nothing else to install. The sharper YOLO scanner is optional: use [Hugging Face](apps/vision/space/README.md) (tests only) or [your own computer](apps/vision/README.md).

## Where everything is

| Folder | What is inside |
|---|---|
| [apps/web](apps/web/README.md) | Everything she sees: mirror, body scan, fit, shop. The same app runs on phones and shop mirrors |
| [apps/api](apps/api/README.md) | The server: catalog and orders |
| [apps/vision](apps/vision/README.md) | Python and YOLO: finds the body in a picture |
| [packages/fit-engine](packages/fit-engine/README.md) | The strict fit rule |
| [packages/body-vision](packages/body-vision/README.md) | Turns an outline into centimetres |
| [packages](packages/README.md) | Also: `contracts` (what the app and server may send) and `i18n` (all texts) |
| [device](device/README.md) | How to build and set up a shop mirror |
| [docs](docs/README.md) | Product, architecture, decisions, ideas, legal |

## How to change something

WoMirror is never finished. This is how it grows without breaking.

1. **Look** at [progress.md](progress.md) for the next task, or [ideas.md](docs/innovation/ideas.md) for new things.
2. **Make a branch.** `git switch -c feat/my-change`
3. **Build it small.** One pull request, one purpose. [CONTRIBUTING.md](CONTRIBUTING.md) has the recipe for each kind of change: a new garment, a language, a style, a database, a screen.
4. **Prove it.** `pnpm.cmd check` must pass. Then `pnpm.cmd e2e`.
5. **Tell the truth.** Tick the box in `progress.md`. Add a line to `CHANGELOG.md`. A big decision gets a new page in [docs/adr](docs/adr/README.md).
6. **Open a pull request.** The founder merges. Nobody pushes to `main`.

## Business plan

The go-to-market strategy and the 3-year profit and loss are **not here**, because this repository is public. The founder keeps them. ([ADR 0007](docs/adr/0007-one-project.md))
