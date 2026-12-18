# Sable

Sable is an AI website builder for creating landing pages from a simple prompt.
It generates a complete website and shows a live preview in the browser.
You can save projects, deploy them on your Sable domain, and share the public link.
People with the link can open and view the published website.

## GitHub connection

[Create a GitHub OAuth App](https://github.com/settings/applications/new) for Sable.
For local development, enter `http://localhost:5173` as the homepage and
`http://localhost:3001/api/github/callback` as the authorization callback URL.

Set these values in `backend/.env` and restart the backend.

```dotenv
GITHUB_CLIENT_ID=
GITHUB_CLIENT_SECRET=
GITHUB_REDIRECT_URI=http://localhost:3001/api/github/callback
GITHUB_FRONTEND_URL=http://localhost:5173
```

For a deployment, register its HTTPS callback URL ending in `/api/github/callback` and set
`GITHUB_FRONTEND_URL` to the deployed Sable origin. Keep the client secret on the backend.

Open **GitHub** beside **My Works**, then click **Connect my GitHub**. In an open project,
choose **Push**, review the repository name and visibility, and click **Create repo & push**.
Sable commits the complete generated HTML, CSS, and JavaScript as `index.html`.

## Project showcase demo

Start a fresh workspace on [SABLE locally](http://localhost:5173/app) for each
recording. These prompts use complete bundled projects, so their demos work
without a model request:

| Prompt | Interaction to record |
| --- | --- |
| Create a developer portfolio website | Filter projects by Dev tools, then expand the Relay case notes. |
| Create a campus rides website | Find a ride, reserve a seat, and leave the ride. |
| Create a pixel racing game | Start a race and steer with the arrow keys or onscreen controls. |

The design system appears after about five seconds. The Code card streams
complete HTML, CSS, and JavaScript at 25 source lines per second before
opening Preview.

For a live model build, try **Build a one-page seed swap website from scratch
with a working filter and a button that reserves a seed packet.** Auto tries
GPT-OSS 20B first, with GPT-OSS 120B as the fallback. Provider failures switch
automatically, a recoverable browser connection drop reconnects once, and
Resume or Retry is available if the attempt cannot finish.

## AVINYA showcase

- [Presentation with embedded game recording](docs/SABLE-AVINYA.pptx)
- [Live AVINYA event page](https://sable-dev.vercel.app/deployed/avinya-5-0-3d-aaf19414) and [standalone HTML](docs/avinya-3d.html)
- [Sharing, QR downloads and version recovery](docs/sharing.md)

The game recording uses a prepared starter. The invitation experiment uses GPT-OSS 20B via Groq with one direct call and two calls for the guided and reviewed version. It illustrates one workflow comparison. The extra review pass also changes the inference budget.
