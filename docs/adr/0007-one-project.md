# 0007: One project, called WoMirror

**Date:** 2026-12-22 · **Status:** accepted by the founder ("if there are contradictions, change them")

**Context.** Two plans lived in this repository: an older one, Karibu Mirror, and the working app, WoMirror. They disagreed, so nobody could know what was true.

**Decision.** One name, one plan, one server. Where the two disagreed:

| Topic | Karibu Mirror said | WoMirror said | Now |
|---|---|---|---|
| Name | Karibu Mirror | WoMirror | **WoMirror** |
| Photos | On our server for 24 hours, sent by WhatsApp | Never leave her device | **Never stored by us** |
| Age | 16 to 45, guardian for under 18 | 18 and over | **18 and over** |
| Start with | Hardware, 3 models to sell | Phone | **Same app on both.** Phone and QR stickers first, one full-length mirror in the pilot, more after the gate |
| Server | Go (empty files) | TypeScript (working) | **TypeScript.** Python only for vision |
| Apps | pocket, kiosk, admin (empty folders) | One web app | **One web app** |
| Photo | Customer pays for each photo | Free | **Free.** Shared looks bring new women. Paid prints are an idea |
| Try-on | Drawn on live video in version 1 | Not in the MVP | **After the fit check is proven** |
| Payment | MoMo first | Cash on delivery | **Pay on delivery**, cash or MoMo to the rider. MoMo inside the app comes with the pilot |
| Glow Advisor | Third product | Not planned | **An idea**, in [ideas.md](../innovation/ideas.md) |
| Languages | 4, with Swahili | 3 | **3.** Swahili comes with the next country |
| Plans, checklists, tests | One set | Another set | **One set**, in `docs/` |

The old decisions are kept in [old](old/README.md) so we remember why. The empty Go server and empty folders were deleted. Git history still has them.

Business and finance files stay out while the repository is public.

**Good:** one answer to every question.
**Bad:** the Karibu Mirror name is lost, and the photo booth must earn its place again.

**What would change our mind:** shops that ask to pay for a photo booth. Then it comes back as a screen in the same app.
