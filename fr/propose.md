---
ref: propose
title: Ajouter ou modifier des informations
nav_title: Ajouter ou modifier
permalink: /fr/proposer/
lead: "Ajoutez ou modifiez une personne, un institut, un événement, un projet de recherche ou un financement. Choisissez les valeurs dans les listes, vérifiez l'aperçu et envoyez. Chaque modification est relue et vérifiée par un·e mainteneur·e avant publication, y compris l'accord des personnes listées. Les relectures sont faites au mieux par des bénévoles : merci de prévoir un peu de délai (la [suppression de vos données personnelles](../confidentialite/#vos-droits) reste prioritaire)."
data: true
scripts: [propose]
---
{% include propose.html %}

<details class="howto" markdown="1">
<summary>Comment ça marche ?</summary>

1. Remplissez un formulaire. Les listes proviennent des données du site : noms, laboratoires et thématiques restent cohérents.
2. Cliquez sur **Ajouter aux modifications en attente**. Vous pouvez en préparer plusieurs et les envoyer ensemble.
3. Cliquez sur **Envoyer sur GitHub**. Une demande pré-remplie s'ouvre sur GitHub (un compte GitHub gratuit est nécessaire). Cochez la case de confirmation et validez.
4. Un robot vérifie la demande et la transforme en *pull request* contenant les modifications exactes des fichiers, ou répond en indiquant ce qu'il faut corriger.
5. Un·e mainteneur·e **relit et vérifie** la demande (pour les personnes, qu'elle vient de la personne ou a son accord), puis la fusionne. Le site se met à jour en quelques minutes. [En savoir plus sur la relecture](../rejoindre/#relecture).

Rien n'est enregistré sur ce site : le formulaire prépare seulement votre demande. Une idée qui ne rentre pas dans ces formulaires ? [Proposez-la sur GitHub]({{ site.github_repo }}/issues/new?template=idea.yml). Pas de compte GitHub ? Copiez le texte généré et envoyez-le à un·e mainteneur·e sur Slack.
</details>
