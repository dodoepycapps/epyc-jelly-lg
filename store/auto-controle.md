# Préparation de la liste de contrôle LG

LG exige des **résultats réels** dans son fichier (à télécharger sur https://webostv.developer.lge.com/distribute/app-self-checklist). Ce tableau dit ce qui a été constaté, et ce qui reste à essayer à la main. Ne rien déclarer « OK » avant.

| Point | État | Où |
| --- | --- | --- |
| Flèches, OK, Retour | Vu | Navigateur ; touches simulées sur OLED42C5 (webOS 25) |
| Retour sur l'accueil → accueil de la TV | L'appel système part bien | OLED42C5 |
| Effet de sélection sur chaque élément | Vu sur les écrans ouverts | OLED42C5 |
| 1920x1080 | Vu | OLED42C5, simulateur webOS 6 |
| Texte d'au moins 20 px | Vu (22 px au minimum) | Code |
| Boutons d'au moins 75x75 px (conseil) | Non pour les lettres de la grille (64x27) | Code |
| Quatre langues | Vu | OLED42C5 |
| Connexion rapide | Vu | OLED42C5, simulateur |
| Lecture directe, image et son | Vu | OLED42C5 |
| Conversion HLS, saut | Vu (attente due au serveur de démo) | OLED42C5 |
| Changement de piste audio | Vu | OLED42C5 |
| Sous-titres texte | Vu | OLED42C5 |
| Pointeur Magic Remote partout | **À essayer** | |
| Clavier de la TV | **À essayer** | |
| Accueil pendant un film, puis retour | **À essayer** | |
| Réseau coupé pendant l'usage | **À essayer** | |
| Serveur éteint, mauvaise adresse | **À essayer** | |
| 4K HDR10, Dolby Vision, DTS, PGS | **À essayer** | |
| Photos, diaporama | **À essayer** | |
| TV webOS 6 (B1, C1) | Version 0.2.0 installée et essayée, tout fonctionne (dit le propriétaire, 10/12/2026). 0.3.0 : simulateur webOS 6 seulement | C1 |
| Veille puis réveil | **À essayer** | |
| Bouton Bande-annonce YouTube (0.3.0) | Droit accordé par la TV et réponse de YouTube vus ; ouverture de YouTube **à essayer** sur un film qui a une bande-annonce en ligne | OLED42C5 |
| Haut vers l'onglet de la page, rangées qui gardent leur affiche, Bas qui reste dans la bibliothèque (0.3.0) | Vu | OLED42C5 |

## Secrets dans le code

LG signale les mots comme « password » ou « token ». Ici ce sont le champ de saisie du mot de passe (jamais gardé) et le jeton que le serveur de l'utilisateur délivre (gardé sur la TV). Aucune valeur n'est écrite dans le code.

## Droits système (ACG)

- `systemconfig.query`, pour lire le modèle de la TV et s'il est UHD.
- `application.launcher`, pour ouvrir une bande-annonce dans l'app YouTube de la TV.

Rien d'autre.

## Liste de LG dans Seller Lounge (version 5.0, 53 lignes)

LG n'enregistre la liste que si chaque ligne a une réponse (Pass ou N/A) : pas de brouillon partiel.

- N/A (sans objet) : 4 publicité, 16 fichier saisi au clavier, 18 conditions, 19 inscription, 23 contrôle adulte, 24-25 paiement, 32 touches de couleur, 34-35 télécommande unique, 52 DRM.
- Pass (vu sur la 42C5) : 1, 2, 5, 6, 7, 10, 11, 20, 22, 26, 31, 33, 37, 43, 45, 48.
- À essayer avant de répondre : 3 redémarrage, 8 scintillement, 9 plein écran, 12 touche EXIT, 13 blocage, 14 arrêt anormal, 15 et 17 clavier de la TV, 21 déconnexion, 27-30 Magic Remote (pointeur, OK, molette), 36 HOME, 38 EXIT, 39 LIVE, 40 chiffres et autres touches, 41 changement de langue, 42 son, 44 plein écran/original, 46 relecture après la fin, 47 direct (N/A si pas de TV en direct), 49 reprise, 50 résolutions SD/HD/UHD, 51 codecs, 53 après réinitialisation.