# Publier sur Google Play

## 1. Choisir le nom et l'identifiant

Un nom sans « Garmin » (marque déposée), et un identifiant du type `com.thenight7.monappli`.
**L'identifiant ne pourra plus jamais changer** après le premier envoi.

## 2. Créer ta clé de signature (une seule fois, à conserver précieusement)

```bash
keytool -genkeypair -v -keystore ~/play-upload.jks -alias upload -keyalg RSA -keysize 2048 -validity 10000
```

Ne la mets jamais dans le dépôt.

## 3. La confier à GitHub

```bash
base64 -w0 ~/play-upload.jks | gh secret set PLAY_KEYSTORE_BASE64 --repo The-Night7/garmin-scan
```

```bash
gh secret set PLAY_KEYSTORE_PASSWORD --repo The-Night7/garmin-scan
```

```bash
gh variable set PLAY_APP_NAME --repo The-Night7/garmin-scan --body "Nom choisi"
```

```bash
gh variable set PLAY_PACKAGE --repo The-Night7/garmin-scan --body "com.thenight7.monappli"
```

La release suivante produit alors un fichier `play-….aab` à envoyer dans la Play Console.

## 4. Dans la Play Console

- Politique de confidentialité :
  https://github.com/The-Night7/garmin-scan/blob/main/PRIVACY.md
- Formulaire « Sécurité des données » et déclaration des applications de santé.
- Fiche : préciser « application non officielle, sans lien avec Garmin ».
- Application gratuite, sans publicité (l'API personnelle Garmin exclut l'usage commercial).
- Compte personnel récent : test fermé avec 12 personnes pendant 14 jours avant la production.
- Pour l'examen, Google demandera un moyen de tester : l'application exige une clé Garmin.
