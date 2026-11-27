# Save Classic Arcade

A small pixel-art web game for mobile phones, made for the Classic Arcade Trebaseleghe association (Padova, Italy), which is looking for a new home.

Three quick mini games:

1. **Rescue the cabinets**: drive a truck through a maze and collect what was lost.
2. **Load the truck**: fit the cabinets into the cargo bed.
3. **Rush job**: pick the right tool and fix stains, leaks and sparks before the grand opening.

**Status:** in development. All three levels are playable. Scores are kept on each phone until a Firebase project is set in `leaderboard-config.js` (rules in `firestore.rules`).

Play: https://boogs77.github.io/salvate-classic-arcade/

Checks: `node tools/test.js` and `node tools/flow.js`.

Run locally with `python -m http.server`, then open http://127.0.0.1:8000
