# Publier sur le LG Content Store

Rien n'est envoyé sans l'accord du propriétaire. Les étapes marquées « Toi » ne peuvent être faites que par lui.

1. Finir `auto-controle.md`, en particulier chez quelqu'un qui a une B1 ou une C1.
2. Toi : créer le compte vendeur sur http://seller.lgappstv.com (distinct du compte développeur), choisir particulier ou entreprise, accepter les conditions. Vérifier à ce moment coût, documents, pays et limite d'âge : les pages publiques de LG ne les donnent pas.
3. Accès pour les testeurs de LG : le même que pour Google Play, l'utilisateur caché `demo` (pas administrateur) du serveur de démonstration. L'adresse et le mot de passe sont dans le fichier `compte-demo-public.txt` du dossier `demo-jellyfin` des outils, sur le PC : jamais dans ce dépôt. Toi : les recopier dans Seller Lounge seulement, avec la consigne en anglais « Enter the server address, Continue, then sign in with the user name and password (Quick Connect is not needed) ». Le serveur doit rester allumé pendant tout l'examen.
4. Télécharger les modèles « UX scenario » et « self checklist », y recopier `ux-scenario.md` et les résultats réels.
5. Rendre public le code source (GPL version 2) au plus tard le jour de l'envoi : dépôt `dodoepycapps/epyc-jelly-lg`, déjà affiché dans « À propos ».
6. Politique de confidentialité propre à LG : `PRIVACY.md` (4 langues), en ligne avec le dépôt à https://github.com/dodoepycapps/epyc-jelly-lg/blob/main/PRIVACY.md. C'est l'adresse à donner dans Seller Lounge.
7. Toi : envoyer l'IPK, la fiche (`fiche-lg.md`) et les images. LG demande aussi des icônes dont la taille est indiquée dans Seller Lounge.
8. LG contrôle (fonctions, contenu), accepte ou renvoie une liste de corrections. Chaque mise à jour est examinée.

## Envoi

- 10/12/2026 : 1.0.0 envoyée à LG (état « App Packaging Request »). Pays : tous ceux où le store est ouvert, sauf Chine continentale et Russie (fiche en russe exigée). Paquet 1920x1080 seulement : TV 4K, pas les TV Full HD. Testeurs LG en Corée : le serveur de démo ne doit pas bloquer leurs adresses.
