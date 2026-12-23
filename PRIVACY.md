# Politique de confidentialité de Carnet de Suivi

Cette politique s'applique à l'application « Carnet de Suivi » (distribuée sur GitHub sous le
nom « Garmin Scan »). L'application affiche, pour ton usage personnel, les données de ton compte Garmin Connect.
Elle n'est pas affiliée à Garmin Ltd.

## Données traitées

Données d'activité, de santé et de bien-être renvoyées par Garmin avec ta clé « Personal API » :
activités et tracés GPS, pas, fréquence cardiaque, sommeil, stress, poids, hydratation,
nutrition, cycle menstruel et profil.

## Où elles vont

- **Sur ton appareil uniquement.** Ta clé est conservée dans le trousseau chiffré du système.
  Les réponses de Garmin sont mises en cache dans le stockage privé de l'application.
  La sauvegarde automatique Android est désactivée.
- **Version web en ligne** (garmin-scan.vercel.app) : la clé et le cache restent dans ton navigateur,
  mais les échanges avec Garmin sont relayés par l'hébergeur, Vercel. L'application mobile contacte
  Garmin directement.
- **Garmin** reçoit ta clé et tes demandes de données, selon sa propre politique.
- **OpenStreetMap** fournit le fond de carte : ses serveurs voient ton adresse IP et les zones
  affichées, mais ni ta clé ni tes activités.
- **Version installée depuis GitHub** : l'application interroge GitHub pour les mises à jour.

Le développeur ne reçoit aucune donnée : pas de serveur, pas de publicité, pas de mesure d'audience.

## Supprimer les données

Dans **Réglages**, « Oublier ma clé et mes données » efface la clé et le cache. Désinstaller
l'application les efface aussi. Tu peux supprimer ta clé sur Garmin Connect à tout moment.

## Contact

https://github.com/The-Night7/garmin-scan/issues
