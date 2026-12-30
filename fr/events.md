---
ref: events
title: Événements
permalink: /fr/evenements/
lead: Clubs de lecture, séminaires, ateliers et rencontres de la communauté.
scripts: [events]
---
{% include events.html %}

## Fonctionnement du calendrier {#fonctionnement}

- **Une seule liste, une seule source.** Chaque événement est une entrée d'un fichier de données unique dans le dépôt du site. Cette page, l'accueil et le flux de calendrier en sont tous issus.
- **Tout le monde peut ajouter un événement.** Utilisez le [formulaire de proposition](../proposer/#event) : choisissez le type, la région, les thématiques et les projets dans des listes, ou collez un lien Indico. Une demande est alors ouverte sur GitHub, relue par un·e mainteneur·e, et l'événement apparaît une fois validé.
- **Abonnez-vous une fois pour toutes.** Ajoutez le [flux de calendrier]({{ '/events.ics' | relative_url }}) à Outlook, Calendrier Apple, Thunderbird ou Google Agenda (« ajouter un agenda à partir d'une URL »). Les nouveaux événements s'affichent ensuite automatiquement.
- **Séries régulières.** Les clubs de lecture et séries de séminaires sont saisis une seule fois, avec leur fréquence (chaque semaine, toutes les deux semaines, ou chaque mois, par ex. le premier jeudi), une date de fin facultative et les séances annulées. La liste n'affiche que la prochaine séance ; le flux de calendrier contient toute la série.
- **Slack.** Un événement peut être associé à un canal Slack (par ex. #events-idf) où il est discuté.
