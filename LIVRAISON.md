# Guide de livraison : Terrain et Administration

## Adresses

| App | Utilisateurs | Adresse |
|---|---|---|
| Terrain | Techniciens (téléphone) | https://projet-anis.vercel.app/ |
| Administration | Administrateurs (ordinateur) | https://terrain-admine.vercel.app/ |

Les deux apps utilisent le même projet Supabase, donc les mêmes comptes. N'utilisez pas les
adresses GitHub Pages tant que les secrets GitHub ne sont pas renseignés.

## Avant la mise en ligne

À faire dans cet ordre :

1. **Téléphones déjà utilisés :** se connecter à Internet et vérifier s'il reste des envois en attente.
   S'ils concernent d'anciennes données de test, ne pas les synchroniser : certains pourraient
   réapparaître dans la base vidée. Si l'on est sûr que rien n'est à garder, effacer les données
   du site sur le téléphone. **Cela supprime définitivement tout ce qui n'a pas été envoyé.**
2. **Projet Supabase de test :** y exécuter `schema.sql` et les fichiers `002` à `006` du dépôt
   Terrain, puis `007` et `008` de ce dépôt. Créer un administrateur et deux techniciens, puis
   faire les essais ci-dessous.
3. **Base en ligne :** une fois les essais réussis, faire une sauvegarde, puis exécuter **seulement**
   `supabase/008_delivery_security.sql`. Ce script ne supprime aucune donnée.
4. **Vercel :** vérifier la branche de production et les variables des deux projets :
   - `VITE_SUPABASE_URL` et `VITE_SUPABASE_ANON_KEY` (clé publique). **Jamais de clé `service_role`.**
   - Pour les aperçus (Preview), utiliser la base de test.
   - Pour Terrain, `VITE_REFERRAL_BASE` : adresse de la vraie page apporteur. Si elle est vide,
     le lien et le QR code ne s'affichent pas.
   - Ces variables sont lues pendant le build : redéployer après chaque changement.
5. **Inscriptions :** tout le monde peut créer un compte technicien depuis Terrain. Si les comptes
   doivent être créés sur invitation, désactiver les inscriptions dans les réglages
   d'authentification de Supabase. Le bouton reste visible, mais l'inscription est refusée.
6. **Comptes :** vérifier qui a le rôle `admin`, et supprimer les comptes de test une fois les essais terminés.
7. **Mise en ligne :** fusionner les PR des deux dépôts, puis refaire un essai rapide sur les deux adresses.

Ne revenez pas simplement à une ancienne version de Terrain : elle ne lit pas les nouvelles
données locales, et les envois en attente ne partiraient plus.

## Essais à valider

- [ ] Administration : connexion, création, affectation, modification et import d'interventions
- [ ] Administration refusée à un technicien ; un technicien ne voit pas les interventions des autres
- [ ] Un technicien peut changer le statut d'une intervention, mais aucun autre champ (essai direct sur la base de test)
- [ ] Téléphone, hors ligne : PV avec photos et signature, fermeture puis réouverture, retour du réseau, un seul PV reçu
- [ ] Saisie d'activité avec une virgule (`7,5`)
- [ ] Stock : l'utilisation de 2 articles retire 2 ; une quantité négative ne change rien (essai direct sur la base de test)
- [ ] Deux comptes sur le même téléphone : aucune donnée mélangée
- [ ] Mise à jour de l'ancienne à la nouvelle version de Terrain, **à la même adresse**, avec des envois en attente
- [ ] Android et iPhone, app installée sur l'écran d'accueil

## Limites connues

- **Stock :** si le réseau coupe juste après un retrait, celui-ci peut être compté deux fois.
- **PV signés :** un technicien peut encore modifier ses PV par un accès direct à la base. Ils ne sont pas verrouillés.
- **Suppression :** supprimer une intervention supprime aussi ses PV.
- **Factures :** un technicien peut modifier ou supprimer ses factures par un accès direct à la base.
  La numérotation et la conformité n'ont pas été validées : ne pas utiliser ces factures comme
  documents officiels sans l'accord d'un comptable.
- **Mot de passe oublié :** les apps n'ont pas de bouton pour le réinitialiser.
- **RGPD :** l'information des personnes, les durées de conservation et les demandes de suppression
  sont à définir avant d'utiliser de vraies données.
- **Vercel :** le build ne lance pas les tests. Seul le workflow GitHub Pages les lance, et seulement
  après une mise à jour de `main`. Il faut les lancer avant de fusionner (`npm test`).

## À remettre au client

- Les deux adresses et ce guide
- Un compte administrateur à son nom, avec un mot de passe qu'il choisit lui-même
- La propriété des projets Supabase et Vercel et des dépôts GitHub, ou un accès adapté
- La procédure de sauvegarde. Une sauvegarde de la base ne contient pas les fichiers stockés
  (photos, documents) : ils doivent être sauvegardés à part.

N'envoyez jamais de mot de passe ni de clé secrète par e-mail ou messagerie, et ne les ajoutez
jamais aux dépôts GitHub.
