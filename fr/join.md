---
ref: join
title: Contribuer
permalink: /fr/rejoindre/
lead: Ajoutez-vous à l'annuaire, proposez un laboratoire, un événement ou un nouveau contenu, ou aidez à maintenir le site. Tout est relu avant publication.
---
## Rejoindre le Slack {#slack}

L'espace Slack est le cœur du réseau.

- **Pas encore membre ?** [Demandez à le rejoindre]({{ site.slack_join_url }}) avec un court formulaire. Des admins bénévoles examinent chaque demande, en général sous quelques jours ; indiquer une personne que vous connaissez dans le réseau accélère la validation. En cas d'accord, Slack vous envoie une invitation par e-mail. Voir la [politique de confidentialité](../confidentialite/#demandes-slack) pour le traitement des données du formulaire.
- **Déjà membre ?** Ouvrez l'espace : [{{ site.slack_url | remove: "https://" }}]({{ site.slack_url }}), et présentez-vous (laboratoire, thèmes de recherche) dans le canal d'accueil.

## S'ajouter à l'annuaire {#annuaire}

L'annuaire repose **uniquement sur le volontariat** : personne n'y figure sans son accord. Choisissez l'option la plus simple pour vous :

1. **Formulaire en ligne (sans git).** Utilisez la [page de proposition](../proposer/#person) : choisissez votre labo, vos thématiques et projets dans des listes, vérifiez l'aperçu et envoyez. Un robot en fait une pull request, relue par un·e mainteneur·e.
2. **Pull request.** Copiez un fichier de [`_data/people/`]({{ site.github_repo }}/tree/main/_data/people), renommez-le `prenom-nom.yml`, modifiez-le et ouvrez une pull request.

Ce que nous demandons : nom, statut (avec les dates de contrat pour les doctorats, postdocs et autres postes temporaires : non affichées, elles servent seulement à masquer votre profil à la fin du contrat), laboratoire, université et école doctorale (utiles pour les jurys), HDR (oui/non), thématiques, projets, si vous acceptez d'être sollicité·e pour des jurys de thèse ou d'HDR, et des liens facultatifs (site personnel, page sur le site du labo, ORCID, ADS). **Nous ne publions jamais d'adresse e-mail ni de numéro de téléphone.** Voir la [politique de confidentialité](../confidentialite/).

Pour **modifier ou supprimer** votre entrée, utilisez la même page (« Modifier une entrée » ou « Supprimer une entrée ») ou contactez un·e mainteneur·e sur Slack. Les demandes de suppression sont traitées en priorité.

Vous travaillez **hors de France** mais êtes lié·e à la communauté française (ancien·nes membres, collaborateur·rices, membres de jury) ? Choisissez « Hors de France (autre institut) » comme laboratoire et indiquez votre institut et votre pays.

## Proposer un institut, un événement, un projet ou un financement {#proposer}

- [Ajouter ou corriger un institut](../proposer/#institute)
- [Ajouter un événement](../proposer/#event) (un lien Indico suffit)
- [Ajouter un projet de recherche](../proposer/#project) (relevé, mission ou collaboration absent des listes)
- [Ajouter un financement](../proposer/#funding)

## Relecture des modifications {#relecture}

**Rien n'est publié sans relecture.** Chaque proposition, qu'il s'agisse d'une personne, d'un institut, d'un événement ou d'une correction, est vérifiée par un·e mainteneur·e bénévole avant publication.

- **Personnes.** Les mainteneur·es vérifient que la demande vient de la personne elle-même, ou de quelqu'un agissant avec son accord explicite. En cas de doute, ils ou elles la contactent (sur Slack ou par e-mail institutionnel) avant publication. Chaque entrée garde la date du consentement.
- **Instituts, financements et ressources.** Les informations sont vérifiées sur les sites officiels.
- **Événements.** Le lien et les détails sont vérifiés, si besoin auprès des organisateur·rices.
- Chaque modification reste dans l'historique public du dépôt : elle peut être retracée et annulée.

**Merci de votre patience.** Les relectures sont faites au mieux par des bénévoles : une demande peut prendre des jours ou des semaines, selon qui est disponible et en mesure de la vérifier. Les mainteneur·es peuvent aussi demander des modifications, ou refuser une contribution hors sujet ou impossible à vérifier. Les demandes concernant les données personnelles font exception : elles sont toujours prioritaires et traitées sous un mois ([vos droits](../confidentialite/#vos-droits)).

## Proposer des idées pour le site {#idees}

Il manque une page, une ressource ou une fonctionnalité ? **[Proposez une idée sur GitHub]({{ site.github_repo }}/issues/new?template=idea.yml)**, en anglais ou en français, ou parlez-en dans le canal #ideas sur Slack. Les idées sont discutées ouvertement, et votre aide pour les réaliser est la bienvenue.

## Devenir mainteneur·e {#mainteneurs}

Les mainteneur·es relisent les propositions et tiennent à jour un domaine : un laboratoire, une région, les financements ou les événements. Quelques minutes par mois suffisent. Signalez-vous sur Slack si cela vous intéresse.
