// Un seul fichier JS pour les deux pages (consigne e3-3) :
// - index.html : liste des arbres, recherche, filtres, formulaire de contact
// - arbre.html : page d'un arbre (arbre.html?id=3)
// Tout en bas, on regarde quelle page est ouverte et on lance la bonne partie.

// =================================================================
// 1. Commun aux deux pages
// =================================================================

// Charge data.json. Renvoie une promesse qui donne le tableau des arbres.
function chargerArbres() {
  return fetch("./data.json").then(function (reponse) {
    if (!reponse.ok) {
      throw new Error("Erreur de chargement : " + reponse.status);
    }
    return reponse.json();
  });
}

// Met en minuscules et enlève les accents : « erable » trouve aussi « Érable »
function simplifier(texte) {
  return texte.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim();
}

const messageErreur = "<p class='etat etat-erreur' role='alert'>⚠️ Impossible de charger les arbres. Vérifiez votre connexion internet, puis rechargez la page.</p>";

// =================================================================
// 2. Page d'accueil (index.html)
// =================================================================

const conteneur = document.getElementById("liste-cartes");
const champRecherche = document.getElementById("recherche");

// Collection complète gardée en mémoire. La recherche filtre une copie, jamais ce tableau.
let tousLesArbres = [];

// Génère une carte par arbre. Chaque carte mène à la page de l'arbre (brief : écran « arbre »).
function afficherArbres(liste) {
  if (liste.length === 0) {
    conteneur.innerHTML = "<p class='etat etat-vide'>Aucun arbre ne correspond à votre recherche ou à vos filtres. Essayez d'enlever un critère.</p>";
    return;
  }

  conteneur.innerHTML = liste.map(function (arbre) {
    return `
      <article class="carte">
        <a class="carte-lien" href="arbre.html?id=${arbre.id}">
          <img src="${arbre.image}" alt="" width="160" height="160" loading="lazy">
          <h3>${arbre.nom}</h3>
        </a>
      </article>
    `;
  }).join("");
}

// ---------------------------------------------------------------
// Recherche (e3-4) + filtres des boîtes de dialogue
// Règle : à l'intérieur d'un critère, les cases cochées s'additionnent (OU) ;
// entre deux critères différents, l'arbre doit respecter les deux (ET).
// Un critère sans aucune case cochée ne filtre rien.
// ---------------------------------------------------------------

// Toutes les cases à cocher des boîtes de dialogue
const toutesLesCases = document.querySelectorAll('.options input[type="checkbox"]');

// Filtres APPLIQUÉS : copie des cases cochées, prise au clic sur « Valider » ou « Rechercher ».
// Cocher une case ne change rien tant qu'on n'a pas validé.
// Forme : { "disposition": ["opposees"], "bord": ["decoupe"], ... }
let filtresAppliques = {};

// Renvoie les valeurs appliquées d'un groupe de cases, ex. ["opposees", "alternes"]
function valeursCochees(nomGroupe) {
  return filtresAppliques[nomGroupe] || [];
}

// Critère à deux niveaux (type → forme, bord découpé → précision).
// Ex. « Feuille simple » coché sans précision = toutes les feuilles simples ;
// « Feuille simple » + « Palmée » = seulement les feuilles simples palmées.
function correspondDeuxNiveaux(valeurParent, valeurDetail, nomParent, sousGroupes) {
  const parentsCoches = valeursCochees(nomParent);
  if (parentsCoches.length === 0) {
    return true; // critère non utilisé
  }

  return parentsCoches.some(function (parent) {
    const detailsCoches = valeursCochees(sousGroupes[parent]);
    // La valeur parent de l'arbre peut être déduite du détail (cas du bord)
    const parentArbre = typeof valeurParent === "function" ? valeurParent(parent) : valeurParent;
    if (parentArbre !== parent) {
      return false;
    }
    return detailsCoches.length === 0 || detailsCoches.includes(valeurDetail);
  });
}

// Bords qui appartiennent à chaque famille de la boîte « Bord de la feuille »
const famillesBord = {
  "decoupe": ["crenele", "lobe"],
  "non-decoupe": ["lisse", "ondule", "dente", "doublement-dente"]
};

function correspondAuxFiltres(arbre) {
  // 1. Feuille ou aiguille
  const structures = valeursCochees("structure");
  if (structures.length > 0 && !structures.includes(arbre.feuilleAiguille)) {
    return false;
  }

  // 2. Feuillage en hiver (persistant vaut true/false, les cases valent "true"/"false")
  const feuillages = valeursCochees("persistant");
  if (feuillages.length > 0 && !feuillages.includes(String(arbre.persistant))) {
    return false;
  }

  // 3. Critères de feuille. Exception (voir etiquettes.md) : si « Aiguilles » est coché,
  //    ces critères ne concernent pas les conifères, qui restent affichés.
  if (arbre.feuilleAiguille === "aiguilles" && structures.includes("aiguilles")) {
    return true;
  }

  // Type et forme de feuille
  if (!correspondDeuxNiveaux(arbre.typeFeuille, arbre.formeFeuille, "type-feuille", {
    "simple": "type-feuille-simple",
    "composee": "type-feuille-composee"
  })) {
    return false;
  }

  // Disposition sur le rameau
  const dispositions = valeursCochees("disposition");
  if (dispositions.length > 0 && !dispositions.includes(arbre.dispositionRameaux)) {
    return false;
  }

  // Bord de la feuille (la famille « découpé / non découpé » se déduit du bord)
  const familleDeLArbre = function (famille) {
    return famillesBord[famille].includes(arbre.bordFeuille) ? famille : null;
  };
  if (!correspondDeuxNiveaux(familleDeLArbre, arbre.bordFeuille, "bord", {
    "decoupe": "bord-decoupe",
    "non-decoupe": "bord-non-decoupe"
  })) {
    return false;
  }

  return true;
}

function correspondALaRecherche(arbre, motCle) {
  return simplifier(arbre.nom).includes(motCle) ||
    simplifier(arbre.description).includes(motCle);
}

// Applique en même temps la recherche et les filtres appliqués
function mettreAJourCartes() {
  // Données pas encore chargées (ou erreur) : on garde le message d'état affiché
  if (tousLesArbres.length === 0) {
    return;
  }

  const motCle = simplifier(champRecherche.value);

  const resultats = tousLesArbres.filter(function (arbre) {
    return correspondALaRecherche(arbre, motCle) && correspondAuxFiltres(arbre);
  });

  afficherArbres(resultats);
}

// Copie l'état des cases dans filtresAppliques, puis met les cartes à jour
function appliquerFiltres() {
  filtresAppliques = {};
  toutesLesCases.forEach(function (caseACocher) {
    if (caseACocher.checked) {
      filtresAppliques[caseACocher.name] = valeursCochees(caseACocher.name).concat(caseACocher.value);
    }
  });
  afficherNombreFiltres();
  sauvegarderEtat();
  mettreAJourCartes();
}

// Remet les cases dans l'état des derniers filtres appliqués (annule les changements non validés)
function annulerChangements() {
  toutesLesCases.forEach(function (caseACocher) {
    caseACocher.checked = valeursCochees(caseACocher.name).includes(caseACocher.value);
  });
}

// Affiche le nombre de filtres appliqués dans le bouton « Filtrer la sélection »
function afficherNombreFiltres() {
  const badge = document.getElementById("nb-filtres");
  let total = 0;
  Object.keys(filtresAppliques).forEach(function (nomGroupe) {
    total = total + filtresAppliques[nomGroupe].length;
  });
  badge.textContent = total;
  badge.hidden = total === 0;
  badge.setAttribute("aria-label", total + " filtre(s) appliqué(s)");
}

// ---------------------------------------------------------------
// Mémoire des filtres pendant la visite (sessionStorage)
// Sans ça, revenir d'une page arbre recharge l'accueil et efface les filtres.
// sessionStorage s'efface à la fermeture de l'onglet. try/catch : il peut être bloqué.
// ---------------------------------------------------------------
const cleMemoire = "arboris-filtres";

function sauvegarderEtat() {
  try {
    sessionStorage.setItem(cleMemoire, JSON.stringify({
      filtres: filtresAppliques,
      recherche: champRecherche.value
    }));
  } catch (erreur) {
    // Pas de mémoire disponible : l'application fonctionne quand même
  }
}

function restaurerEtat() {
  try {
    const etat = JSON.parse(sessionStorage.getItem(cleMemoire));
    if (etat) {
      filtresAppliques = etat.filtres || {};
      champRecherche.value = etat.recherche || "";
    }
  } catch (erreur) {
    filtresAppliques = {};
  }
  annulerChangements(); // les cases reprennent l'état des filtres appliqués
  afficherNombreFiltres();
}

// Petit message de confirmation sous « Supprimer les filtres », qui s'efface après 1,5 s
let minuterieMessage = null;

// Le bouton devient vert un court instant (animation CSS « .clic »)
function flashBouton(bouton) {
  bouton.classList.remove("clic");
  void bouton.offsetWidth; // force le navigateur à « oublier » l'animation pour pouvoir la rejouer
  bouton.classList.add("clic");
  // Une fois le flash terminé, le bouton retrouve son style normal (soulignement vert clair au survol)
  bouton.addEventListener("animationend", function () {
    bouton.classList.remove("clic");
  }, { once: true });
}

function afficherConfirmation(texte) {
  const message = document.getElementById("message-filtres");
  message.textContent = texte;
  message.classList.add("visible");

  // Nouveau clic avant la fin : on repart pour 1,5 s au lieu de cumuler les minuteries
  clearTimeout(minuterieMessage);
  minuterieMessage = setTimeout(function () {
    message.classList.remove("visible");
  }, 1500);
}

// ---------------------------------------------------------------
// Position de défilement : au retour d'une page arbre, on revient
// à l'endroit de la liste où l'on avait cliqué (au lieu du haut de la page).
// ---------------------------------------------------------------
const clePosition = "arboris-position";

function memoriserPosition() {
  try {
    sessionStorage.setItem(clePosition, String(window.scrollY));
  } catch (erreur) {
    // Pas de mémoire disponible : on reviendra simplement en haut
  }
}

// À appeler une fois les cartes affichées (sinon la page est trop courte pour défiler)
function restaurerPosition() {
  try {
    const position = sessionStorage.getItem(clePosition);
    if (position !== null) {
      sessionStorage.removeItem(clePosition); // une seule fois : une nouvelle visite repart du haut
      // "instant" : pas de défilement animé ici, on veut être directement au bon endroit
      window.scrollTo({ top: Number(position), behavior: "instant" });
    }
  } catch (erreur) {
    // Rien à restaurer
  }
}

function demarrerAccueil() {
  restaurerEtat();

  // Clic sur une carte : on mémorise où l'on se trouve dans la liste
  conteneur.addEventListener("click", function (event) {
    if (event.target.closest(".carte-lien")) {
      memoriserPosition();
    }
  });

  // État 1 — Chargement
  conteneur.innerHTML = "<p class='etat etat-chargement'>Chargement des arbres en cours...</p>";

  chargerArbres()
    .then(function (donnees) {
      // État 3 — Vide
      if (donnees.length === 0) {
        conteneur.innerHTML = "<p class='etat etat-vide'>Aucun arbre enregistré pour le moment.</p>";
        return;
      }

      // État 2 — Succès (avec les filtres éventuellement restaurés)
      tousLesArbres = donnees;
      mettreAJourCartes();
      restaurerPosition();
    })
    .catch(function (erreur) {
      // État 4 — Erreur
      console.error("Détail technique :", erreur);
      conteneur.innerHTML = messageErreur;
    });

  // À chaque lettre tapée
  champRecherche.addEventListener("input", function () {
    sauvegarderEtat();
    mettreAJourCartes();
  });

  // « Valider » (chaque critère) et « Rechercher » (liste des critères) : on applique
  document.querySelectorAll(".dialogue-action").forEach(function (bouton) {
    bouton.addEventListener("click", appliquerFiltres);
  });

  // Croix « × » : on ferme sans appliquer, les cases reviennent à leur état précédent
  document.querySelectorAll(".dialogue-fermer").forEach(function (croix) {
    croix.addEventListener("click", annulerChangements);
  });

  // « Supprimer les filtres » : tout décocher, vider la recherche, réafficher les 36 arbres
  document.querySelector(".btn-secondaire").addEventListener("click", function (event) {
    event.preventDefault();
    flashBouton(event.currentTarget);
    // Y avait-il quelque chose à supprimer ? (pour adapter le message)
    const avaitDesFiltres = Object.keys(filtresAppliques).length > 0 || champRecherche.value !== "";

    toutesLesCases.forEach(function (caseACocher) {
      caseACocher.checked = false;
    });
    champRecherche.value = "";
    appliquerFiltres();

    afficherConfirmation(avaitDesFiltres
      ? "✓ Filtres supprimés · " + tousLesArbres.length + " arbres affichés"
      : "Aucun filtre à supprimer");
  });

  // e3-4 — Formulaire de contact : pas de rechargement de la page
  const formulaire = document.getElementById("form-contact");

  formulaire.addEventListener("submit", function (event) {
    event.preventDefault();

    const nom = document.getElementById("champ-nom").value.trim();
    const message = document.getElementById("champ-message").value.trim();

    if (nom.length === 0 || message.length === 0) {
      return; // Les champs sont marqués required, le navigateur prévient déjà
    }

    document.getElementById("confirmation").hidden = false;
    formulaire.reset(); // vide les champs après l'envoi
  });
}

// =================================================================
// 3. Page d'un arbre (arbre.html?id=…)
// =================================================================

const ficheArbre = document.getElementById("fiche-arbre");

// Textes et schémas affichés pour chaque valeur de data.json.
// Les schémas sont les mêmes que dans les boîtes de critères : on apprend le vocabulaire.
const libelles = {
  feuilleAiguille: {
    "aiguilles": { texte: "Aiguilles", schema: "aiguilles" },
    "feuille-plane": { texte: "Feuille plane", schema: "feuille-plane" }
  },
  dispositionRameaux: {
    "opposees": { texte: "Opposées", schema: "opposees" },
    "alternes": { texte: "Alternes", schema: "alternes" }
  },
  bordFeuille: {
    "crenele": { texte: "Crénelé", schema: "bord-crenele" },
    "lobe": { texte: "Lobé", schema: "bord-lobe" },
    "lisse": { texte: "Lisse", schema: "bord-lisse" },
    "ondule": { texte: "Ondulé", schema: "bord-ondule" },
    "dente": { texte: "Denté", schema: "bord-dente" },
    "doublement-dente": { texte: "Doublement denté", schema: "bord-doublement-dente" }
  }
};

// Une ligne de la liste « À reconnaître » : [schéma] critère / valeur
function ligneCaracteristique(critere, texte, schema) {
  return `
    <li>
      <img src="images/criteres/${schema}.svg" alt="" width="56" height="56">
      <span><small>${critere}</small><strong>${texte}</strong></span>
    </li>
  `;
}

// Construit la liste des caractéristiques. Les conifères (valeurs null) n'ont que
// la ligne « Feuille ou aiguille » et « Feuillage en hiver » : pas de lignes vides.
function caracteristiques(arbre) {
  let lignes = "";
  const structure = libelles.feuilleAiguille[arbre.feuilleAiguille];
  lignes += ligneCaracteristique("Feuille ou aiguille", structure.texte, structure.schema);

  if (arbre.typeFeuille !== null) {
    const type = arbre.typeFeuille === "simple" ? "Simple" : "Composée";
    const forme = arbre.formeFeuille === "pennee" ? "pennée" : "palmée";
    lignes += ligneCaracteristique("Type de feuille", type + " " + forme, arbre.typeFeuille + "-" + arbre.formeFeuille);
  }
  if (arbre.dispositionRameaux !== null) {
    const disposition = libelles.dispositionRameaux[arbre.dispositionRameaux];
    lignes += ligneCaracteristique("Disposition sur le rameau", disposition.texte, disposition.schema);
  }
  if (arbre.bordFeuille !== null) {
    const bord = libelles.bordFeuille[arbre.bordFeuille];
    lignes += ligneCaracteristique("Bord de la feuille", bord.texte, bord.schema);
  }

  lignes += ligneCaracteristique(
    "Feuillage en hiver",
    arbre.persistant ? "Persistant (reste vert)" : "Caduc (tombe en automne)",
    arbre.persistant ? "persistant" : "caduc"
  );
  return lignes;
}

function afficherFicheArbre(arbre) {
  document.title = "Arboris — " + arbre.nom;

  ficheArbre.innerHTML = `
    <article class="page-arbre">
      <header class="page-arbre-entete">
        <a class="dialogue-retour" href="index.html" aria-label="Retour à la liste des arbres">←</a>
        <h1>${arbre.nom}</h1>
      </header>

      <div class="page-arbre-contenu">
        <figure class="page-arbre-photo">
          <img src="${arbre.image}" alt="Photo : ${arbre.nom}">
          <figcaption>Photo : ${arbre.credit} — Wikimedia Commons</figcaption>
        </figure>

        <div class="page-arbre-infos">
          <section class="infos-bloc" aria-labelledby="titre-apropos">
            <h2 id="titre-apropos">À propos</h2>
            <p>${arbre.description}</p>
            <p class="hauteur"><strong>Hauteur :</strong> jusqu'à ${arbre.hauteurMax} m</p>
          </section>

          <section class="infos-bloc" aria-labelledby="titre-reconnaitre">
            <h2 id="titre-reconnaitre">À reconnaître</h2>
            <ul class="caracteristiques">
              ${caracteristiques(arbre)}
            </ul>
          </section>
        </div>
      </div>
    </article>
  `;
}

function demarrerPageArbre() {
  // L'id de l'arbre est dans l'adresse : arbre.html?id=3
  const id = Number(new URLSearchParams(window.location.search).get("id"));

  // État 1 — Chargement
  ficheArbre.innerHTML = "<p class='etat etat-chargement'>Chargement de l'arbre en cours...</p>";

  chargerArbres()
    .then(function (donnees) {
      const arbre = donnees.find(function (element) {
        return element.id === id;
      });

      // État vide : id absent ou inconnu (lien cassé, adresse tapée à la main)
      if (!arbre) {
        ficheArbre.innerHTML = "<p class='etat etat-vide'>Cet arbre est introuvable. <a href='index.html'>Retour à la liste des arbres</a></p>";
        return;
      }

      // État 2 — Succès
      afficherFicheArbre(arbre);
    })
    .catch(function (erreur) {
      // État 4 — Erreur
      console.error("Détail technique :", erreur);
      ficheArbre.innerHTML = messageErreur;
    });
}

// =================================================================
// 4. Démarrage : on lance la partie qui correspond à la page ouverte
// =================================================================

if (conteneur) {
  demarrerAccueil();
} else if (ficheArbre) {
  demarrerPageArbre();
}
