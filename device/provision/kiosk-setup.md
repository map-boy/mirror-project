# Kiosk setup (Windows 11 mini PC) - UNTESTED, verify on real hardware
1. Create a standard user "mirror" with auto sign-in.
2. Install Chrome. Start it at sign-in in kiosk mode, pointing to the web app with ?kiosk=1:
   chrome.exe --kiosk --autoplay-policy=no-user-gesture-required https://YOUR-ADDRESS/?kiosk=1
3. Allow camera for the kiosk URL once, then lock it.
4. Disable sleep, updates during shop hours, and notifications.
5. Set BIOS: power on after power loss.
6. Use Chrome's guest or a fresh profile, so no history or downloads are kept.
7. Test: pull the power plug. The mirror must come back alone in under 2 minutes.