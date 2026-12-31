---
ref: join
title: Contribute
permalink: /en/join/
lead: Add yourself to the directory, suggest a lab, an event or new content, or help maintain the site. Everything is reviewed before it is published.
---
## Join the Slack {#slack}

The Slack workspace is the heart of the network.

- **Not a member yet?** [Request to join]({{ site.slack_join_url }}) with a short form. Volunteer admins review each request, usually within a few days; naming someone you know in the network speeds things up. If approved, Slack sends you an invitation by email. See the [privacy notice](../privacy/#slack-requests) for how the form's data is handled.
- **Already a member?** Open the workspace: [{{ site.slack_url | remove: "https://" }}]({{ site.slack_url }}), and introduce yourself (lab, research interests) in the welcome channel.

## Add yourself to the directory {#directory}

The directory is **opt-in only**: nobody is listed without their consent. Choose whichever option is easiest:

1. **Online form (no git needed).** Use the [proposal page](../propose/#person): choose your lab, topics and projects from lists, check the preview and submit. A bot turns it into a pull request that a maintainer reviews.
2. **Pull request.** Copy one of the files in [`_data/people/`]({{ site.github_repo }}/tree/main/_data/people), rename it `firstname-lastname.yml`, edit it and open a pull request.

What we ask for: name, position (with contract dates for PhD, postdoc and other temporary positions: not displayed, only used to hide your profile when the contract ends), lab, university and doctoral school (used for juries), HDR (yes/no), topics, projects, whether you are happy to be asked to sit on PhD or HDR juries, and optional links (personal website, lab profile page, ORCID, ADS). **We never publish email addresses or phone numbers.** See the [privacy notice](../privacy/).

To **update or remove** your entry, use the same page ("Update existing" or "Remove existing") or ask a maintainer on Slack. Removal requests are handled first.

Working **outside France** but connected to the French community (former members, collaborators, jury members)? Choose "Outside France (other institute)" as your lab and give your institute and country.

## Suggest an institute, event, project or funding scheme {#suggest}

- [Add or correct an institute](../propose/#institute)
- [Add an event](../propose/#event) (an Indico link is enough)
- [Add a research project](../propose/#project) (survey, mission or collaboration missing from the lists)
- [Add a funding scheme](../propose/#funding)

## How changes are reviewed {#review}

**Nothing goes online without review.** Every proposed change, whether a new person, an institute, an event or a correction, is checked by a volunteer maintainer before it is published.

- **People.** Maintainers check that the request comes from the person themselves, or from someone acting with their explicit agreement. If in doubt, they contact the person (on Slack or by institutional email) before publishing. Each entry records the date consent was given.
- **Institutes, funding and resources.** Maintainers check the information against the official websites.
- **Events.** Maintainers check the link and the details with the organisers where needed.
- Every change is kept in the public history of the repository, so it can be traced and reverted.

**Please be patient.** Reviews are done by volunteers on a best-effort basis, so a request may take days or weeks, depending on who is available and whether they can check it. Maintainers may also ask for changes, or decline a contribution that is out of scope or can't be verified. Requests about personal data are the exception: they always come first and are handled within one month ([your rights](../privacy/#your-rights)).

## Suggest ideas for the website {#ideas}

Missing a page, a resource or a feature? **[Open an idea on GitHub]({{ site.github_repo }}/issues/new?template=idea.yml)**, in English or French. You can also raise it in the #ideas channel on Slack. All ideas are discussed openly, and you're welcome to help build them.

## Become a maintainer {#maintainers}

Maintainers review suggestions and keep one area up to date: a lab, a region, funding or events. It takes a few minutes a month. Say hello in Slack if you're interested.
