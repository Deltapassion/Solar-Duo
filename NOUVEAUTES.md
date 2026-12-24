## Solar Duo 1.2.0 — 12 langues et traducteur intégré

- **12 langues** : français, anglais, espagnol, portugais, allemand, italien, grec, albanais, ukrainien, russe, arabe (affichage de droite à gauche) et chinois, dans l'application, les menus, la synthèse imprimée, la notice et le site.
- **Loupe de traduction** (bouton Traduire, Ctrl+L), comme dans PDF DUO : pointez un texte, il s'affiche dans la langue choisie, même sans Internet, et peut être lu à voix haute ; onglet « Écrire » pour traduire une phrase de l'élève.
- **Ensoleillement** : capitales des pays des 12 langues, recherche d'une autre ville et téléchargement de son ensoleillement moyen (NASA POWER, sinon Open-Meteo).
- **Onglets en relief sur une seule ligne**, qui s'adaptent à la largeur de l'écran.
- **Schéma des protections** : symboles des coupe-circuits à fusible, des disjoncteurs et du différentiel redessinés comme dans PDF DUO ; calibre de Q2 identique à celui du calcul.
- Notice mise à jour, avec les captures dans chaque langue.

## Solar Duo 1.1.0 — nouveau design

- **Réglages** (bouton ⚙ ou menu Affichage › Réglages, Ctrl+,) : thème automatique, clair, sombre, ciel d'Argentine, ardoise, bleu nuit, sable, forêt ou contraste élevé ; couleur principale et couleur secondaire (pastilles ou couleur personnalisée) ; fond, panneaux et barre des onglets ; papier des schémas ; taille du texte ; coins ; comme dans CÂBLE DUO et LUX DUO.
- **Boutons en relief** (option activée par défaut) et animations légères : changement d'onglet, résultats, soleil de l'en-tête ; les animations se coupent dans les Réglages.
- **Mise à jour au démarrage** : Solar Duo cherche une nouvelle version sur GitHub et propose de l'installer. Windows : l'installeur se télécharge et se lance ; Linux AppImage : la nouvelle version remplace l'ancienne et redémarre ; Mac, .deb et versions portables : le fichier est téléchargé et ouvert. L'option se décoche dans les Réglages ; « Ignorer cette version » est possible.
- Les schémas restent dessinés sur fond papier, même en thème sombre ; l'impression reste en clair.
- **Site** : page d'accueil animée (diaporama des Pyrénées, titre animé, apparitions au défilement, compteurs) et carrousel des logiciels DUO avec les liens vers toute la suite.

## Solar Duo 1.0.0 — première version

Dimensionnement d'installations photovoltaïques, en site isolé (avec batteries) ou raccordé au réseau, pour la classe comme pour un projet réel.

- **Bilan énergétique** : appareils types, coefficients Ku et Ks (tableaux NF C 15-100 / UTE C 15-105), veille, énergie journalière.
- **Panneaux** : DualSun (FLASH) et Jinko (Tiger Neo), choix des chaînes, limite de 120 V en site isolé (UTE C 15-712-2), correction par le froid.
- **Batteries** : plomb et lithium (LiFePO₄), autonomie, profondeur de décharge, groupement série / parallèle.
- **Régulateur et onduleur** : Victron (SmartSolar, Phoenix) et Studer (VarioTrack, Xtender), jusqu'à 5 kVA.
- **Câbles** : sections et chutes de tension.
- **Protections** : coupe-circuits porte-fusibles, sectionnement, disjoncteurs courant continu, parafoudres, différentiel 30 mA type A, Legrand / Schneider / ABB ; schéma unifilaire avec la mise à la terre de toutes les masses, panneaux compris ; option « − batterie à la terre » (Victron Wiring Unlimited).
- **Documentation technique** : tout le catalogue avec les liens vers les fiches des fabricants ; un clic pour choisir le matériel.
- **Exemples corrigés** : phare de la Caravelle, pavillon F4 à Tarbes, ombrière solaire.
- Enregistrement des projets (`.solarduo.json`), impression / PDF de la synthèse.
- Interface en français, anglais et espagnol ; recherche automatique des mises à jour.

### Installer

| Système | Fichier |
|---|---|
| Windows 10 / 11 | `Solar-Duo-Windows-Setup.exe` (installeur) ou `Solar-Duo-Windows.zip` (portable) |
| macOS Apple Silicon (M1, M2…) | `Solar-Duo-macOS-AppleSilicon.zip` |
| macOS Intel | `Solar-Duo-macOS-Intel.zip` |
| Linux | `Solar-Duo-x86_64.AppImage`, `solar-duo_amd64.deb` ou `Solar-Duo-Linux-x86_64.tar.gz` |

macOS : l'application n'est pas signée par un certificat Apple. Au premier lancement, faire un clic droit sur Solar Duo → **Ouvrir**, ou dans le Terminal : `xattr -cr "/Applications/Solar Duo.app"`.

Version en ligne, sans installation : https://deltapassion.github.io/Solar-Duo/app/
