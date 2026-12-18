# Sharing a saved project

Open **My Works**, choose a project and click **Share**. If this version already has a public URL, use **Copy** or **Download QR**. The SVG encodes the hosted URL and can be printed. Publishing makes the page accessible to anyone with its URL.

## Version matching

The browser hashes the HTML using SHA-256. Local link keys also include the owner and project ID. A cache miss sends the title and digest to `POST /api/publish/lookup`. The server checks the 32 most recent public records and, when that set is full, can check up to 32 more under the title prefix. Identical HTML can reuse a public link across projects.

A renamed or older project can fall outside those windows. If the lookup fails, retry it before publishing again. A changed page needs a separate link. Existing printed codes continue pointing to the earlier snapshot.

## Local checks

Run `node --test backend/test/share*.test.js` from the repository root with Node 20 or newer. The tests substitute local responses for storage and publishing requests. They do not create live pages.

For a manual check, publish a non-sensitive page, close Share, reload and confirm the same URL appears. Change the source and check that the old QR is absent. Restore the original version to recover its URL.
