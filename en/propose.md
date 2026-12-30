---
ref: propose
title: Add or update information
nav_title: Add or update info
permalink: /en/propose/
lead: "Add or update a person, institute, event, research project or funding scheme. Pick values from the lists, check the preview, and submit. Every change is reviewed and verified by a maintainer before it is published, including that people have agreed to be listed. Reviews are done by volunteers on a best-effort basis, so please allow some time ([removing your personal data](../privacy/#your-rights) always comes first)."
data: true
scripts: [propose]
---
{% include propose.html %}

<details class="howto" markdown="1">
<summary>How does this work?</summary>

1. Fill in a form. Lists come from the site's own data, so names, labs and topics stay consistent.
2. Click **Add to pending changes**. You can queue several changes and send them together.
3. Click **Submit on GitHub**. This opens a pre-filled request on GitHub (you need a free GitHub account). Tick the confirmation box and submit it.
4. A bot checks the request and turns it into a *pull request* with the exact file changes, or replies explaining what needs fixing.
5. A maintainer **reviews and verifies** it (for people, that the request comes from the person or has their agreement) and merges it. The site updates within a few minutes. [More on how changes are reviewed](../join/#review).

Nothing is stored on this website: the form only prepares your request. Have an idea that doesn't fit these forms? [Suggest it on GitHub]({{ site.github_repo }}/issues/new?template=idea.yml). No GitHub account? Copy the generated text and send it to a maintainer on Slack.
</details>
