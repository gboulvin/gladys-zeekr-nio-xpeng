# Zeekr / NIO / XPeng

Voitures Zeekr, NIO et XPeng : batterie, autonomie, recharge, verrouillage et clim dans Gladys.

## Installation

Dans Gladys, ouvrez **Intégrations**, puis la boutique des intégrations externes. Cherchez **Zeekr / NIO / XPeng**, cliquez sur **Installer** et attendez le démarrage du conteneur.

## Configuration

Ouvrez l'onglet **Configuration** et renseignez :

- **Marque** : Zeekr, NIO ou XPeng.
- **URL de la passerelle** : l'adresse HTTPS de la passerelle vers le cloud des véhicules. Les constructeurs ne publient pas d'API publique : l'intégration parle un petit contrat REST (`POST /login`, `GET /vehicles`, `GET /vehicles/{id}/status`, `POST /vehicles/{id}/commands/{lock|unlock|climate_on|climate_off}`) que la passerelle doit fournir.
- **Compte** et **Mot de passe** de l'application du constructeur. Le mot de passe reste dans Gladys et n'est jamais journalisé.
- **Seuil de batterie faible** et **Intervalle de rafraîchissement** (une minute minimum).

Le bouton **Tester la connexion** vérifie le compte. L'intégration passe uniquement par le cloud.

## Utilisation

Chaque véhicule devient un appareil : niveau de batterie, autonomie estimée, kilométrage, recharge, branché, porte ouverte, et deux commandes : **Verrouillé** et **Climatisation**.

## Scènes et tableaux de bord

- Déclencheurs : **Batterie faible** (variable `battery_level`) et **Recharge modifiée** (variables `state`, `battery_level`).
- Actions de scène : **Actualiser un véhicule**, **Verrouiller ou déverrouiller un véhicule**, **Piloter la climatisation**.
- Widget **Véhicules** : batterie et autonomie en direct, état de la recharge et des portes, bouton d'actualisation.

## Aide

Une question ou un problème ? Demandez sur le [forum de la communauté Gladys](https://community.gladysassistant.com) ou ouvrez une issue sur le [dépôt GitHub](https://github.com/gboulvin/gladys-zeekr-nio-xpeng/issues).
