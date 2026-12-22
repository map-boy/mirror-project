# Run and deploy

## Two ways to run

| | Demo | Real |
|---|---|---|
| Command | `pnpm.cmd dev` | `pnpm.cmd build`, then `pnpm.cmd start` |
| Address | http://localhost:5173 | http://localhost:8787 |
| Shops | Three invented shops with public keys | Only shops you add |
| Database | `apps/api/data/demo.db` | `apps/api/data/womirror.db` |

They never mix. To start the demo again from zero, stop it and delete `demo.db`.

## Your jobs

```powershell
pnpm.cmd cli shop-add "Shop name" "District"
pnpm.cmd cli shop-new-key "Shop name"
pnpm.cmd cli numbers
pnpm.cmd cli backup C:\backups\womirror-2027-01-15.db
```

`shop-add` shows the shop's key **once**. Give it to the shop in person. The shop opens `#/desk` and pastes it.

A backup holds names and phone numbers. Keep it as safe as the real thing. To restore: stop the server, put the backup in the place of `womirror.db`, delete `womirror.db-wal` and `womirror.db-shm` if they are there, start again.

## Settings

All are optional. Put them in `.env`.

| Name | What it does | If empty |
|---|---|---|
| `PORT` | Where the server listens | 8787 |
| `DB_FILE` | The database file, as a full path | `apps/api/data/womirror.db` |
| `WEB_ORIGIN` | Lets a web app on another address use this server | Only its own address |
| `TRUST_PROXY` | Set to `1` **only** if a proxy in front writes `X-Forwarded-For` | Not trusted |
| `DEMO` | `1` turns on demo shops. **Never on the real server** | Off |
| `VISION_URL`, `VISION_TOKEN` | Where YOLO runs, and the token if it is a private Hugging Face Space | The browser scans by itself |

## Put it on the internet

**Not done yet, so nothing below is tested on a real host.** What the host must give:

1. Node.js 22.13 or newer.
2. A disk that stays after a restart. Without it, orders are lost.
3. **https.** Without it, phones block the camera and the shop mirror cannot lock photos.
4. Exactly **one** copy of the server. SQLite does not allow two.
5. A place allowed by Rwandan law for personal data ([checklist](security-privacy.md)).

Then: install, build, start, set `TRUST_PROXY=1` if the host has a proxy, add the first shop, and make one order yourself from a real phone.

Update: take a backup, get the new code, build, start. The database updates itself. To go back, use the old code **with the backup**, because old code does not know a newer database.
