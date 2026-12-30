---
ref: events
title: Events
permalink: /en/events/
lead: Journal clubs, seminars, workshops and meetings across the community.
scripts: [events]
---
{% include events.html %}

## How the calendar works {#how}

- **One list, one source of truth.** Every event is an entry in a single data file in the website's repository. This page, the home page and the calendar feed are all built from it.
- **Anyone can add an event.** Use the [proposal form](../propose/#event): pick the type, region, topics and projects from dropdowns, or paste an Indico link. This opens a request on GitHub that a maintainer reviews, and the event appears once it is approved.
- **Subscribe once, stay up to date.** Add the [calendar feed]({{ '/events.ics' | relative_url }}) to Outlook, Apple Calendar, Thunderbird or Google Calendar ("add calendar from URL"). New events then show up automatically.
- **Regular series.** Journal clubs and seminar series are entered once, with how often they repeat (weekly, every two weeks, or monthly, e.g. the first Thursday), an optional end date and cancelled sessions. The list shows only the next session, and the calendar feed contains the whole series.
- **Slack.** Events can be linked to a Slack channel (e.g. #events-idf) where they are discussed.
