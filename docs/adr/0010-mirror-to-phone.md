# 0010: From the shop mirror to her phone, locked

**Date:** 2026-12-22 · **Status:** accepted

**Context.** A shop mirror saves nothing. But it had a Save button, which left her photo in the mirror's download folder, and she had no way to take the photo home.

**Decision.** On a shop mirror there is no Save and no Share. There is **Send to my phone**:

1. The mirror locks the photo or video with a new random key (AES-GCM, 256 bits).
2. Only the locked package goes to our server. It stays in memory, never on disk.
3. The mirror shows a QR code. The key is inside the code, after the `#`, and browsers never send that part to a server.
4. Her phone fetches the package, unlocks it, and tells the server to forget it. If nobody comes, it is gone after 10 minutes.

Measurements made with the shop's tape travel inside the QR code itself. They never touch the server.

**Good:** no app to install, no phone number to type, and we cannot see the photo even if we wanted to. Every woman who uses a mirror now has WoMirror on her phone.
**Bad:** a person who films the QR code can open the photo until her phone has taken it. Phones need a secure (https) address.

**What would change our mind:** women who cannot scan QR codes. Then: WhatsApp, only if she asks for it.
