# Portfolio · Noha Aqaoui (v2)

Site statique (HTML, CSS, JavaScript, sans build), bilingue EN/FR, thèmes clair/sombre, monde 3D (three.js)
et avatar 3D. Publié gratuitement avec GitHub Pages : **https://noh25a.github.io**

Tout le contenu est dans `data/` : on ne touche jamais au code pour changer un texte.

| Fichier | Contenu |
|---|---|
| `data/site.json` | nom, emails, téléphone, liens GitHub/LinkedIn, chemins des CV, statistiques |
| `data/content.json` | hero, formation, expérience, compétences, langues, certifications |
| `data/projects.json` | les projets (cartes + fenêtres de détail) et les catégories des filtres |
| `data/ui.json` | textes de l'interface : menus, boutons, bulles de l'avatar, confidentialité |

Chaque texte s'écrit dans les deux langues : `{ "en": "...", "fr": "..." }`.

## Modifier le site en ligne (le plus simple)

1. Ouvrir https://github.com/noh25a/noh25a.github.io et se connecter.
2. Cliquer sur le fichier à changer (par ex. `data/projects.json`), puis sur le crayon ✏️ (« Edit this file »).
3. Modifier, puis **Commit changes**. Le site se met à jour tout seul en 1 à 2 minutes.

Pour ajouter un fichier (un CV PDF, un rapport) : dans le dossier voulu, **Add file → Upload files**.

## Ajouter un projet

Dans `data/projects.json`, copier un bloc `{ ... }` de la liste `projects` et le remplir :

```json
{
  "id": "mon-projet",                       // identifiant unique, sans espace
  "featured": false,                         // true = carte mise en avant
  "category": ["ml"],                        // clés de "categories" en haut du fichier (filtres)
  "title":    { "en": "...", "fr": "..." },
  "subtitle": { "en": "...", "fr": "..." },
  "summary":  { "en": "...", "fr": "..." },
  "metrics": [ { "en": "R² 0.90", "fr": "R² 0,90" } ],
  "stack": ["Python", "PyTorch"],
  "github": "https://github.com/noh25a/...",  // "" si pas de lien
  "demo": "",
  "report": "",
  "details": {
    "context": { "en": "...", "fr": "..." },
    "team": { "en": "Team of 3", "fr": "Équipe de 3" },   // ou null
    "role": { "en": "...", "fr": "..." },
    "architecture": [ { "en": "Step 1", "fr": "Étape 1" } ],
    "results": [ { "en": "...", "fr": "..." } ],
    "charts": []
  }
}
```

(Les commentaires `//` ci-dessus sont des explications : ne pas les recopier, le JSON ne les accepte pas.)

Graphiques possibles dans `charts` (uniquement avec de vrais chiffres) :
- barres : `{ "type": "bar", "title": {...}, "lowerIsBetter": true, "decimals": 2, "data": [ { "label": {...}, "value": 1.58 } ] }`
- jauge : `{ "type": "gauge", "title": {...}, "value": 88, "max": 100, "unit": "%" }`

Une nouvelle catégorie de filtre : l'ajouter dans `categories` (`"cle": { "en": "...", "fr": "..." }`).

**Champ manquant** : écrire `{ "todo": { "en": "...", "fr": "..." } }`. En local il s'affiche comme
`⟦À FOURNIR : …⟧` ; sur le site publié il est masqué.

## Ajouter les CV

Déposer `CV_Noha_Aqaoui_EN.pdf` et `CV_Noha_Aqaoui_FR.pdf` dans `assets/cv/`. La section CV et son
entrée de menu apparaissent automatiquement dès qu'un des deux fichiers existe.

## Statistiques de visite (GoatCounter, sans cookie)

1. Créer un compte gratuit sur https://www.goatcounter.com (choisir un code, par ex. `noh25a`).
2. Dans `data/site.json`, mettre `"goatcounter": "https://noh25a.goatcounter.com/count"`.
3. Les visites, pages, sites d'origine et téléchargements de CV (`cv-download-en` / `cv-download-fr`)
   apparaissent dans le tableau de bord GoatCounter. Rien n'est compté en local.

L'avis de confidentialité (lien en bas de page) s'adapte : il décrit les statistiques et propose de les
refuser seulement quand elles sont activées. Recommandation CNIL : ne pas garder les statistiques plus de
25 mois (supprimer les anciennes données dans les réglages GoatCounter).

## Prévisualiser sur son ordinateur

```powershell
cd C:\Users\HP\Desktop\Projects\portfolio\portfolio_v2
python -m http.server 8766
```
Puis ouvrir http://localhost:8766 (`?lang=fr` pour le français). Le double-clic sur `index.html` ne
fonctionne pas (le navigateur bloque les fichiers de données).

Pour publier une modification faite sur l'ordinateur :
```powershell
git add -A
git commit -m "Mise à jour du contenu"
git push
```

## Accessibilité et version légère

- Le monde 3D se coupe automatiquement si le système demande moins d'animations, en mode économie de
  données, sur un appareil faible, ou s'il tourne trop lentement. Bouton « Monde 3D » en bas de page.
- L'avatar se masque avec sa croix ; le choix est mémorisé.
- Fenêtres fermables avec Échap, navigation au clavier, textes alternatifs pour les graphiques.

## Crédits

three.js (MIT, `assets/vendor/three/LICENSE`), polices Inter et Orbitron (SIL OFL, `assets/fonts/`).
Monde 3D et avatar : formes générées par le code, sans modèle externe.
