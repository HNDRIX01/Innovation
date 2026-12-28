# Wasla, démonstration interactive

Prototype pédagogique en français, avec trois espaces : le médecin, la patiente et l’hôpital. Toutes les données sont fictives. Par défaut, rien ne quitte le navigateur. Seul le code peut être envoyé pour de vrai, si vous l’activez : voir [Envoyer un vrai code](#envoyer-un-vrai-code).

## Lancer la démo

**Sans installation :** double-cliquer sur `Wasla_Demo.html`. Le fichier contient tout, y compris les polices, et marche sans Wi-Fi. Il ne peut pas envoyer de vrai code.

**Avec Node.js (20.12 ou plus), nécessaire pour un vrai code :**

```
npm install
npm run build
npm start
```

Puis ouvrir <http://127.0.0.1:4173/>. Le raccourci `http://127.0.0.1:4173/#/demo` ouvre directement le tableau de bord du Dr Souki.

## Repères

| | |
|---|---|
| CIN de la patiente | `09644821` (Fatma B., 62 ans, Kairouan). Numéro inventé |
| CIN inconnu, pour montrer l’erreur | `11112222` |
| Médecin | Dr Souki, Urgences, CHU de Tunis |
| Hôpital | Dr Ayadi, Direction médicale, CHU de Tunis |
| Code à six chiffres | Différent à chaque demande |
| Horloge de départ | Mardi 16 juin 2026, 14 h 30 |

Avant chaque passage : horloge en haut, **Réinitialiser la démonstration**.

## Script de 90 secondes

| Temps | Clics | À dire |
|---|---|---|
| 0 à 10 s | Page d’accueil, puis **Explorer le cas de Fatma** | « Le dossier médical le plus répandu en Tunisie, c’est le sachet en plastique. Celui de Fatma est resté à Kairouan. » |
| 10 à 25 s | **Utiliser le cas de Fatma** (ou taper le CIN), **Rechercher**, **Oui, c’est Fatma B.**, **Envoyer le code à la patiente** | « Le Dr Souki a trouvé Fatma avec sa carte d’identité. Il ne voit encore rien de médical. » |
| 25 à 40 s | **Ouvrir la boîte de Fatma**, **Simuler la transmission du code**, **Vérifier et ouvrir** | « Fatma reçoit un code. Elle peut refuser. Elle choisit de le dire au médecin. » |
| 40 à 60 s | **Échographie cardiaque**, **Retour au dossier**, **Ajouter une note**, **Utiliser un exemple**, **Enregistrer la note** | « L’allergie d’abord. Puis l’examen fait à Sousse en mars : il n’est pas à refaire. » |
| 60 à 80 s | **Patiente** (en haut), **Retirer l’accès**, puis **Médecin** | « Fatma voit qui lit son dossier. Elle retire l’accès, et il se referme aussitôt. » |
| 80 à 90 s | Rester sur le tableau de bord | « Le dossier médical qui suit le patient. Pas l’inverse. » |

**Avec un vrai code**, la troisième ligne change : le téléphone du professeur sonne, il lit les six chiffres, vous les tapez, puis **Vérifier et ouvrir**.

## L’hôpital, 45 secondes

| Clics | À dire |
|---|---|
| **Hôpital** (en haut) | « Chaque fenêtre allumée est un dossier ouvert aujourd’hui. En ambre, il a été ouvert sans code. » |
| **Cardiologie**, **Dr Belhaj**, **Mongi R.** | « La direction suit un service, un médecin, un patient. Elle voit qui a ouvert le dossier, jamais ce qu’il contient. » |
| **Journal des accès** | « Chaque ouverture laisse une ligne. Le journal s’exporte. » |
| **Essai** | « L’hôpital commence par 30 jours gratuits, service par service. » |

## « Et si elle est inconsciente ? », 60 secondes

1. **Médecin** : **Rechercher**, taper `09644821`, **Rechercher**, **Oui, c’est Fatma B.**, **Accès d’urgence**, **Utiliser un exemple**, cocher la case, **Confirmer l’accès d’urgence**, puis **Terminer la consultation**.
2. **Hôpital** : une fenêtre ambre s’est allumée aux Urgences. **Examiner** la ligne du Dr Souki, puis **Demander des précisions**.
3. **Médecin** : la cloche, le message, **Utiliser un exemple**, **Envoyer la réponse**.
4. **Hôpital** : la cloche, la réponse du Dr Souki, puis **Classer comme justifié**. Fatma est prévenue dans ses messages.

Si le temps manque, s’arrêter après l’étape 2.

## Envoyer un vrai code

Le code part vers le téléphone ou l’adresse de la personne qui joue Fatma, après son accord. Tout le reste de la démo est inchangé, et la boîte de Fatma dans l’application reste disponible en secours.

La démo envoie 5 messages au plus par lancement de `npm start` : par exemple trois essais et un passage devant le jury.

### Choix 1 : SMS, depuis un téléphone Android de l’équipe

L’application gratuite [SMS Gateway for Android](https://github.com/capcom6/android-sms-gateway) transforme le téléphone en émetteur. Il n’y a pas de compte à créer. Les SMS sont ceux de la carte SIM, au tarif du forfait.

1. Sur le téléphone (Android 6 ou plus), installer le fichier `app-release.apk` de la [page des versions](https://github.com/capcom6/android-sms-gateway/releases). Autoriser l’envoi de SMS. Si Android bloque l’installation ou l’autorisation, voir la [FAQ](https://docs.sms-gate.app/faq/general/).
2. Dans l’application, activer **Local Server**, puis **Start Service**. L’écran affiche l’adresse locale, l’identifiant et le mot de passe.
3. Relier l’ordinateur au même réseau. Le Wi-Fi d’un campus peut empêcher deux appareils de se parler : le partage de connexion du téléphone est alors une solution à essayer.
4. Copier `.env.example` sous le nom `.env` et remplir :

```
SMS_GATEWAY_URL=192.168.1.20:8080
SMS_GATEWAY_USER=identifiant affiché
SMS_GATEWAY_PASSWORD=mot de passe affiché
```

### Choix 2 : e-mail, depuis une adresse Gmail

1. Activer la validation en deux étapes du compte, puis créer un [mot de passe d’application](https://myaccount.google.com/apppasswords). Google ne le propose pas à tous les comptes, en particulier ceux d’une école ([conditions](https://support.google.com/accounts/answer/185833)).
2. Copier `.env.example` sous le nom `.env` et remplir `MAIL_USER` et `MAIL_APP_PASSWORD`. Une connexion Internet est nécessaire. Le premier message peut arriver dans les indésirables.

### Le jour de la présentation

1. `npm start`, puis ouvrir <http://127.0.0.1:4173/#/demo>.
2. Réinitialiser d’abord, activer l’envoi ensuite : une réinitialisation ou un rechargement de la page efface le destinataire.
3. En haut, **Code simulé** : tester la liaison (aucun message ne part), saisir le numéro ou l’adresse, **Activer l’envoi réel**. Le bouton devient ambre.
4. Dérouler le script. L’écran du médecin indique si le message est parti, sans jamais montrer le code.
5. Si rien n’arrive : **Ouvrir la boîte de Fatma** et continuer avec le même code.

À répéter au moins une fois avec le même téléphone, dans la même salle. Le fichier `.env` contient des mots de passe : git l’ignore, ne le partagez pas. Les SMS envoyés restent visibles sur le téléphone de l’équipe et les e-mails dans la boîte d’envoi : à effacer après la démo.

## Ce qui est simulé

- **Connexion** : aucune identité n’est vérifiée, aucun mot de passe n’existe.
- **CIN** : le numéro est comparé à celui de Fatma, sans lien avec un registre national.
- **Boîte de Fatma** : elle est dans l’application. Un vrai SMS ou e-mail ne part que si vous l’activez.
- **Code, sessions et journal** : ils vivent en mémoire et disparaissent au rechargement. Les durées (5 et 15 minutes) et la limite de trois essais sont des choix de démonstration.
- **Hôpital** : les médecins, les patients, les chambres et les 16 jours d’activité sont inventés. Seuls les accès du Dr Souki viennent de ce que vous faites pendant la démo.
- **Lendemain** : avec **Simuler J+1**, les réponses des autres médecins et la demande de l’établissement sont générées.
- **Demande de démo** : le créneau est gardé en mémoire, rien n’est transmis.
- **Contenu médical** : valeurs, références et schéma d’échographie sont inventés.

Ce prototype montre un parcours. Ce n’est pas un système d’autorisation sûr, et il ne doit recevoir aucune donnée réelle de patient.

## Organisation du code

- `src/rules.js` : toutes les règles d’accès, sans interface. C’est la seule source de vérité.
- `src/hospital.js` : l’hôpital fictif et ce que la direction peut en voir.
- `src/fixtures.js` : patiente, examens, dates, durées et textes d’exemple.
- `src/pages/`, `src/ui/` : les écrans, dont la façade de l’hôpital (`src/ui/Facade.jsx`).
- `src/mailbox.js` : la boîte simulée. `src/delivery.js` : la demande d’envoi réel.
- `server/` : le petit serveur local. Il n’écoute que cet ordinateur et n’envoie que le message du code.

Pour modifier le code : `npm run dev`. `npm run build` met aussi à jour `Wasla_Demo.html`.

## Tests

```
npm test               règles d’accès, hôpital et serveur d’envoi
npm run test:browser   parcours complets dans Edge (après npm run build)
```

Les tests utilisent un faux téléphone et une fausse messagerie : aucun message ne part. Pour Chrome, définir d’abord `WASLA_BROWSER=chrome`. La police Open Sauce One, celle du pitch, est distribuée sous licence OFL.
