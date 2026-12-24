# Wasla, démonstration interactive

Prototype pédagogique en français. Toutes les données sont fictives. Rien n’est envoyé, rien ne quitte le navigateur.

## Lancer la démo

**Le plus simple, sans installation :** double-cliquer sur `Wasla_Demo.html`. Le fichier contient tout, y compris les polices, et marche sans Wi-Fi.

**Avec Node.js (20 ou plus) :**

```
npm install
npm run build
npm start
```

Puis ouvrir <http://127.0.0.1:4173/>. Le raccourci présentateur `http://127.0.0.1:4173/#/demo` ouvre directement le tableau de bord du Dr Souki. Internet n’est nécessaire que pour `npm install`. Pour modifier le code : `npm run dev`. `npm run build` met aussi à jour `Wasla_Demo.html`.

## Identifiants de démo

| | |
|---|---|
| Patiente | `WAS-4821` ou `4821` (Fatma B., 62 ans, Kairouan) |
| Médecin | Dr Souki, Urgences, CHU de Tunis |
| Identifiant inconnu, pour l’erreur | `WAS-9999` |
| Code à six chiffres | Différent à chaque demande, visible seulement dans la boîte de Fatma |

L’horloge fictive démarre le mardi 16 juin 2026 à 14 h 30.

## Script de 90 secondes

| Temps | Clics | À dire |
|---|---|---|
| 0 à 10 s | Page d’accueil, puis **Explorer le cas de Fatma** | « Le dossier médical le plus répandu en Tunisie, c’est le sachet en plastique. Celui de Fatma est resté à Kairouan. » |
| 10 à 25 s | **Utiliser le cas de Fatma**, **Rechercher**, **Oui, c’est Fatma B.**, **Envoyer le code à la patiente** | « Le Dr Souki a trouvé Fatma. Il ne voit encore rien de médical. » |
| 25 à 40 s | **Ouvrir la boîte de Fatma**, **Simuler la transmission du code**, **Vérifier et ouvrir** | « Fatma reçoit un code. Elle peut refuser. Elle choisit de le dire au médecin. » |
| 40 à 60 s | **Échographie cardiaque**, **Retour au dossier**, **Ajouter une note**, **Utiliser un exemple**, **Enregistrer la note** | « L’allergie d’abord. Puis l’examen fait à Sousse en mars : il n’est pas à refaire. » |
| 60 à 80 s | **Patiente** (en haut), **Retirer l’accès**, puis **Médecin** | « Fatma voit qui lit son dossier. Elle retire l’accès, et il se referme aussitôt. » |
| 80 à 90 s | Rester sur le tableau de bord | « Le dossier médical qui suit le patient. Pas l’inverse. » |

**Si le jury demande « et si elle est inconsciente ? »** (40 s) : **Rechercher**, saisir `4821`, **Rechercher**, **Oui, c’est Fatma B.**, **Accès d’urgence**, **Utiliser un exemple**, cocher la case, **Confirmer l’accès d’urgence**. Ensuite **Terminer la consultation**, ouvrir l’horloge en haut, **Simuler J+1**, puis la cloche.

Avant chaque passage : horloge en haut, **Réinitialiser la démonstration**.

## Ce qui est simulé

- **Connexion** : aucune identité n’est vérifiée, aucun mot de passe n’existe.
- **Boîte de Fatma** : elle est dans l’application. Aucun e-mail réel n’est envoyé.
- **Code, sessions et journal** : ils vivent en mémoire et disparaissent au rechargement. Les durées (5 et 15 minutes) et la limite de trois essais sont des choix de démonstration.
- **Vérification par l’établissement** : le message du lendemain est généré par **Simuler J+1**. Personne n’examine la réponse.
- **Demande de démo** : le créneau est gardé en mémoire, rien n’est transmis.
- **Contenu médical** : patients, médecins, valeurs, références et schéma d’échographie sont inventés.

Ce prototype montre un parcours. Ce n’est pas un système d’autorisation sûr, et il ne doit recevoir aucune donnée réelle.

## Organisation du code

- `src/rules.js` : toutes les règles d’accès, sans interface. C’est la seule source de vérité.
- `src/mailbox.js` : la fonction unique qui dépose un message. Un vrai service d’envoi la remplacerait.
- `src/fixtures.js` : patiente, examens, dates, durées et textes d’exemple.
- `src/ui/thread.js` : le dessin au trait qui relie les trois villes.

## Tests

```
npm test               règles d’accès
npm run test:browser   parcours complets dans Edge (déjà présent sur Windows)
```

Pour Chrome, définir d’abord `WASLA_BROWSER=chrome`. La police Open Sauce One, celle du pitch, est distribuée sous licence OFL.
