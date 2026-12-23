# Garmin Scan

Tes données Garmin (santé, sommeil, cœur, activités, poids…) sur le web et sur mobile,
avec ta clé **Personal API**. La clé reste sur l'appareil ; les réponses sont mises en
cache pour la consultation hors ligne.

Clé : https://connect.garmin.com/app/settings/personalApiToken

| Dossier   | Contenu                                  |
|-----------|------------------------------------------|
| `web/`    | Application web React (Vite, TypeScript) |
| `mobile/` | Application mobile Expo (React Native)   |
| `shared/` | Client Garmin, endpoints, formatage      |

## Installer l'application Android

Crée une release sur GitHub (bouton « Publish release ») : l'action compile l'APK et
l'attache à la release. Télécharge-le sur le téléphone et ouvre-le (autoriser l'installation
depuis cette source).

Ensuite l'application se met à jour seule : à chaque nouvelle release, un écran propose
de l'installer. Le dépôt étant privé, il faut coller dans Réglages un jeton GitHub
« fine-grained » limité à ce dépôt, avec la permission Contents en lecture seule.

## Développer

```bash
npm install
```

Web, sur http://localhost:8787 :

```bash
npm run web
```

Mobile, en mode développement :

```bash
npm run mobile
```

## Notes

- Carte : fond OpenStreetMap. Les zones affichées sont donc demandées à leurs serveurs.
- Garmin refuse les appels directs depuis un navigateur : le serveur Vite local les relaie,
  ou Vercel sur https://garmin-scan.vercel.app (`vercel.json`). En ligne, la clé transite donc par Vercel.
  Sur le web, la clé est stockée dans le navigateur, sans chiffrement.
- Sur mobile, l'application appelle Garmin directement et la clé est dans le trousseau chiffré.
- Hors ligne : sur le web, le serveur local doit tourner.
- Chemins d'API : README de https://github.com/garmin/connect-personal-api-python.
- Usage personnel uniquement (conditions Garmin).
