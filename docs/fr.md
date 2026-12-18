# Queensland Bushfire Alert

Alertes de feux de brousse du Queensland à proximité : nombre et détails

## Configuration

Renseignez la latitude et la longitude du lieu à surveiller, le rayon en km (20 par défaut), le niveau d'alerte minimum (Avis, Surveiller et agir, Alerte d'urgence) et l'intervalle de rafraîchissement. Pas de compte ni de clé d'API : l'intégration lit le flux public des alertes de feux du QFES (cloud). Le bouton **Tester le flux d'alertes** vérifie la connexion.

## Appareils

L'appareil **Queensland bushfire alerts** a trois capteurs : _Nearby alerts_ (nombre), _Nearest alert distance_ (km) et _Alert details_ (résumé texte des alertes les plus proches).

## Scènes et tableaux de bord

- **Déclencheur** _Nouvelle alerte de feu à proximité_ : se déclenche quand une alerte entre dans votre rayon (les alertes déjà présentes au démarrage ne déclenchent rien). Filtre par niveau ; variables : `title`, `warning_level`, `distance_km`.
- **Action** _Actualiser les alertes de feux_ : lit le flux immédiatement ; sorties `count` et `nearest_km` (-1 si aucune).
- **Widget** _Alertes de feux_ : nombre et distance en direct, alertes les plus proches et bouton d'actualisation.

## Limites

Le service ne couvre que le Queensland (Australie). L'intégration est informative : suivez toujours les consignes officielles du QFES et appelez le 000 en cas d'urgence.

Issues: [GitHub](https://github.com/gboulvin/gladys-queensland-bushfire-alert/issues) · [Gladys community](https://community.gladysassistant.com)
