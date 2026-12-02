# Essayer EPYC Jelly sur ma TV LG

Pour une TV LG **webOS 6 ou plus récent** (gammes 2021 et suivantes, par exemple B1 ou C1).
L'app n'est pas dans le magasin LG : on l'installe depuis un ordinateur avec le « mode développeur » de LG. C'est gratuit, prévu par LG, et ça s'enlève quand on veut. Compte une demi-heure la première fois.

Il te faut :

- la TV et un ordinateur **sur le même réseau** ;
- le fichier `app.epyc.jelly_0.2.0_all.ipk` ;
- ton propre compte développeur LG (gratuit) ; personne d'autre n'a besoin de ton mot de passe ;
- l'adresse de ton serveur Jellyfin.

## 1. Créer un compte développeur LG

Sur <https://webostv.developer.lge.com>, choisis « Sign in », puis crée un compte. Confirme l'adresse e-mail reçue.

## 2. Préparer la TV

1. Dans le LG Content Store (Apps), cherche **Developer Mode** et installe-la.
2. Ouvre-la et connecte-toi avec ton compte développeur LG.
3. Passe **Dev Mode Status** sur **ON**. La TV redémarre.
4. Rouvre **Developer Mode** et passe **Key Server** sur **ON**.
5. Laisse cet écran affiché : il donne l'**adresse IP** de la TV et la **Passphrase** (6 caractères, majuscules et minuscules comptent).

## 3. Préparer l'ordinateur

1. Installe **Node.js** depuis <https://nodejs.org>. LG recommande une version 14.15 à 16.20 ; l'outil a aussi fonctionné chez nous avec une version plus récente pour fabriquer le fichier.
2. Ouvre un terminal (PowerShell sous Windows) et installe l'outil de LG :

```
npm install -g @webos-tools/cli
```

Si PowerShell refuse de lancer les commandes `ares-…`, utilise l'« Invite de commandes » (cmd).

## 4. Relier l'ordinateur à la TV

```
ares-setup-device
```

Choisis **add**, puis réponds :

| Question | Réponse |
| --- | --- |
| Device Name | `matv` |
| Device IP address | l'adresse IP affichée par la TV |
| Device Port | `9922` |
| ssh user | `prisoner` |
| description | ce que tu veux |
| Authentification | **ssh key** (laisse le reste vide) |
| Set default / Save | oui |

Puis récupère la clé de la TV ; la commande demande la **Passphrase** affichée à l'écran :

```
ares-novacom --device matv --getkey
```

## 5. Installer et lancer l'app

Dans le dossier où se trouve le fichier :

```
ares-install --device matv app.epyc.jelly_0.2.0_all.ipk
```

```
ares-launch --device matv app.epyc.jelly
```

L'app apparaît aussi dans la liste des apps de la TV.

## 6. Se connecter à Jellyfin

1. Tape l'adresse de ton serveur.
2. Un **code de connexion rapide** s'affiche.
3. Sur ton téléphone ou ton ordinateur, dans Jellyfin : ton profil, **Connexion rapide**, entre ce code.

Pas de mot de passe à taper sur la TV.

## 7. Ce qu'il serait utile d'essayer

Note la réponse, et ce que tu vois si ça ne marche pas (une photo de l'écran suffit).

- [ ] L'app s'ouvre ; les flèches et le pointeur de la télécommande marchent partout.
- [ ] La touche **Retour** revient en arrière, et quitte vers l'accueil de la TV depuis l'accueil de l'app.
- [ ] Un film 1080p H.264 ; un film 4K HDR10 ; un film Dolby Vision (la TV affiche-t-elle le logo HDR / Dolby Vision ?).
- [ ] Un film avec son Dolby Digital ou Dolby Digital Plus ; un film DTS ou TrueHD (le serveur doit convertir).
- [ ] Changer de piste audio pendant un film. Le son et l'image restent-ils en phase ?
- [ ] Des sous-titres texte (SRT) et des sous-titres image (PGS).
- [ ] Avance et retour rapides ; l'image repart-elle au bon endroit ?
- [ ] Arrêter au milieu, rouvrir : la lecture reprend-elle au bon endroit, et Jellyfin le voit-il ?
- [ ] Appuyer sur Accueil pendant un film, puis revenir dans l'app.
- [ ] Le bouton **i** du lecteur : « Lecture directe » ou conversion, et pourquoi.

Indique aussi le **modèle** de la TV et sa **version de webOS** (Paramètres, Support, Informations sur le téléviseur).

## Bon à savoir

- Le mode développeur a une **durée limitée**. L'app Developer Mode affiche le temps restant ; le bouton **EXTEND** le remet à zéro. À la fin, la TV désactive le mode et enlève l'app : il suffit de refaire les étapes 2, 4 et 5.
- Une TV qui redémarre plusieurs fois (une dizaine) sans Internet sort aussi du mode développeur.
- Voir les apps installées : `ares-install --device matv --list`
- Enlever l'app : `ares-install --device matv --remove app.epyc.jelly`
- Pour nous aider sur un bug : `ares-inspect --device matv --app app.epyc.jelly --open` ouvre les outils de débogage ; copie les lignes rouges de l'onglet **Console**. Relis-les avant de les envoyer : elles peuvent contenir l'adresse de ton serveur.
