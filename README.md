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

Open [SABLE locally](http://localhost:5173/app), start a new workspace, and send
**Create a developer portfolio website**. This prompt uses the bundled Mira Chen
portfolio. SABLE shows its design system after about five seconds, streams the
full HTML source into the Code card over about fifteen seconds, then opens
Preview. The filter buttons and case notes work in the preview.

The starter runs without a model request. A follow-up requesting a new feature
can use the selected model to edit the page.
