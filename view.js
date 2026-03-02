/**
 * view.js – Couche Vue (MVC)
 * ─────────────────────────────────────────────────────────────────────────────
 * Responsabilités :
 *   • Définir la classe abstraite TaskRenderer (Abstraction)
 *   • Fournir trois renderers concrets : Work, Home, Other
 *   • Exposer TaskListView qui orchestre l'affichage de la liste
 * ─────────────────────────────────────────────────────────────────────────────
 */

import { AdvancedTask } from './model.js';

// ══════════════════════════════════════════════════════
// 1. Classe abstraite : TaskRenderer  (Abstraction)
// ══════════════════════════════════════════════════════

/**
 * Classe abstraite servant de contrat pour tous les renderers de tâches.
 *
 * Règles d'Abstraction :
 *   • On ne peut pas instancier TaskRenderer directement.
 *   • Toute sous-classe DOIT implémenter la méthode `render(task)`.
 *
 * @abstract
 */
class TaskRenderer {
    constructor() {
        // ── Protection contre l'instanciation directe ──────────────────────
        if (new.target === TaskRenderer) {
            throw new Error(
                "TaskRenderer est une classe abstraite et ne peut pas être instanciée directement."
            );
        }
    }

    /**
     * Méthode abstraite – doit être surchargée par les sous-classes.
     * Génère et retourne un élément <li> représentant la tâche.
     *
     * @abstract
     * @param {AdvancedTask} task
     * @returns {HTMLLIElement}
     */
    render(task) {
        throw new Error(`La méthode render() doit être implémentée par ${this.constructor.name}.`);
    }

    // ── Méthode protégée partagée : crée le squelette HTML d'un item ──────
    /**
     * Construit l'élément <li> de base commun à tous les renderers.
     * Les sous-classes appellent cette méthode puis y ajoutent leur style.
     *
     * @protected
     * @param {AdvancedTask} task
     * @returns {HTMLLIElement}
     */
    _buildBaseItem(task) {
        const li = document.createElement('li');
        li.classList.add('task-item');
        if (task.completed) li.classList.add('completed');
        li.dataset.id = task.id;
        li.dataset.category = task.category;

        // Badge catégorie
        const badge = document.createElement('span');
        badge.classList.add('task-badge');
        badge.textContent = task.category;

        // Titre
        const title = document.createElement('span');
        title.classList.add('task-title');
        title.textContent = task.title;

        // Checkbox "terminée"
        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.classList.add('task-check');
        checkbox.checked = task.completed;
        checkbox.title = 'Marquer comme terminée';

        // Bouton supprimer
        const deleteBtn = document.createElement('button');
        deleteBtn.classList.add('task-delete');
        deleteBtn.textContent = '✕';
        deleteBtn.title = 'Supprimer';

        li.append(checkbox, badge, title, deleteBtn);
        return li;
    }
}

// ══════════════════════════════════════════════════════
// 2. Renderer concret : WorkTaskRenderer  (travail → rouge)
// ══════════════════════════════════════════════════════

/**
 * Affiche les tâches de catégorie "travail" avec un accent rouge.
 * @extends TaskRenderer
 */
class WorkTaskRenderer extends TaskRenderer {
    /**
     * @param {AdvancedTask} task
     * @returns {HTMLLIElement}
     */
    render(task) {
        const li = this._buildBaseItem(task);
        // Couleur définie via la variable CSS --color-travail (rouge #ef4444)
        // La classe CSS .task-item[data-category="travail"] gère la couleur.
        // On peut aussi ajouter un indicateur visuel supplémentaire ici.
        li.style.setProperty('--accent', '#ef4444');
        return li;
    }
}

// ══════════════════════════════════════════════════════
// 3. Renderer concret : HomeTaskRenderer  (maison → bleu)
// ══════════════════════════════════════════════════════

/**
 * Affiche les tâches de catégorie "maison" avec un accent bleu.
 * @extends TaskRenderer
 */
class HomeTaskRenderer extends TaskRenderer {
    /**
     * @param {AdvancedTask} task
     * @returns {HTMLLIElement}
     */
    render(task) {
        const li = this._buildBaseItem(task);
        li.style.setProperty('--accent', '#3b82f6');
        return li;
    }
}

// ══════════════════════════════════════════════════════
// 4. Renderer concret : OtherTaskRenderer  (divers → vert)
// ══════════════════════════════════════════════════════

/**
 * Affiche les tâches de catégorie "divers" avec un accent vert.
 * @extends TaskRenderer
 */
class OtherTaskRenderer extends TaskRenderer {
    /**
     * @param {AdvancedTask} task
     * @returns {HTMLLIElement}
     */
    render(task) {
        const li = this._buildBaseItem(task);
        li.style.setProperty('--accent', '#22c55e');
        return li;
    }
}

// ══════════════════════════════════════════════════════
// 5. Fabrique de renderers : RendererFactory
// ══════════════════════════════════════════════════════

/**
 * Retourne le renderer approprié selon la catégorie.
 * Centralise la logique de sélection pour éviter les if/else dispersés.
 *
 * @param {string} category – "travail" | "maison" | "divers"
 * @returns {TaskRenderer}
 */
function getRenderer(category) {
    switch (category) {
        case 'travail': return new WorkTaskRenderer();
        case 'maison': return new HomeTaskRenderer();
        case 'divers': return new OtherTaskRenderer();
        default:
            console.warn(`Catégorie inconnue "${category}", utilisation de OtherTaskRenderer.`);
            return new OtherTaskRenderer();
    }
}

// ══════════════════════════════════════════════════════
// 6. Vue principale : TaskListView
// ══════════════════════════════════════════════════════

/**
 * Orchestre le rendu de la liste de tâches dans le DOM.
 *
 * Interactions avec le DOM :
 *   • #task-list  → <ul> contenant les items
 *   • #task-count → compteur affiché en bas
 *
 * Callbacks exposés au Contrôleur :
 *   • onToggle(id)  → appelé quand l'utilisateur coche une tâche
 *   • onDelete(id)  → appelé quand l'utilisateur clique sur "✕"
 */
class TaskListView {
    constructor() {
        /** @type {HTMLUListElement} */
        this._listEl = document.getElementById('task-list');
        /** @type {HTMLParagraphElement} */
        this._countEl = document.getElementById('task-count');

        // Callbacks injectés par le contrôleur (pattern Observateur léger)
        this.onToggle = null; // (id: number) => void
        this.onDelete = null; // (id: number) => void
    }

    // ── Rendu complet de la liste ──────────────────────────────────────────
    /**
     * Vide la liste puis recrée tous les éléments à partir du tableau fourni.
     *
     * @param {AdvancedTask[]} tasks – tableau de tâches à afficher
     */
    render(tasks) {
        // Vider la liste courante
        this._listEl.innerHTML = '';

        if (tasks.length === 0) {
            const empty = document.createElement('li');
            empty.classList.add('empty-message');
            empty.textContent = 'Aucune tâche pour le moment. Ajoutez-en une !';
            this._listEl.appendChild(empty);
        } else {
            tasks.forEach(task => {
                // Sélectionner le renderer selon la catégorie
                const renderer = getRenderer(task.category);
                // Générer l'élément DOM
                const li = renderer.render(task);

                // ── Attacher les listeners sur l'item généré ──
                const checkbox = li.querySelector('.task-check');
                const deleteBtn = li.querySelector('.task-delete');

                checkbox.addEventListener('change', () => {
                    if (typeof this.onToggle === 'function') this.onToggle(task.id);
                });

                deleteBtn.addEventListener('click', () => {
                    if (typeof this.onDelete === 'function') this.onDelete(task.id);
                });

                this._listEl.appendChild(li);
            });
        }

        // Mettre à jour le compteur
        this._updateCount(tasks);
    }

    // ── Mise à jour du compteur ────────────────────────────────────────────
    /**
     * Affiche le nombre de tâches totales et terminées.
     * @private
     * @param {AdvancedTask[]} tasks
     */
    _updateCount(tasks) {
        const total = tasks.length;
        const completed = tasks.filter(t => t.completed).length;
        this._countEl.textContent =
            total === 0
                ? ''
                : `${completed} / ${total} tâche${total > 1 ? 's' : ''} terminée${completed > 1 ? 's' : ''}`;
    }
}

// ══════════════════════════════════════════════════════
// 7. Exports
// ══════════════════════════════════════════════════════
export {
    TaskRenderer,
    WorkTaskRenderer,
    HomeTaskRenderer,
    OtherTaskRenderer,
    getRenderer,
    TaskListView,
};
