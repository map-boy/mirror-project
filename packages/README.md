# packages

Code shared by the app and the server.

| Package | What it does |
|---|---|
| [fit-engine](fit-engine/README.md) | Decides FITS, DOES NOT FIT or NOT PROVEN |
| [body-vision](body-vision/README.md) | Turns a body outline into centimetres |
| [contracts](contracts/README.md) | The exact shape of everything the app and the server send each other |
| [i18n](i18n/README.md) | All texts, in three languages |

The first two are pure rules. They may not know about screens, servers or storage. The lint check stops it.
