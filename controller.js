/**
 * controller.js – Couche Contrôleur (MVC)
 * ─────────────────────────────────────────────────────────────────────────────
 * Responsabilités :
 *   • Écouter les événements utilisateur (submit du formulaire, filtres)
 *   • Orchestrer Modèle ↔ Vue sans que l'un connaisse l'autre
 *   • Utiliser le Singleton TaskModel pour toutes les modifications d'état
 *   • Créer des AdvancedTask et les passer au Modèle
 *   • Demander à la Vue de se mettre à jour
 * ─────────────────────────────────────────────────────────────────────────────
 */

import { AdvancedTask, TaskModel } from './model.js';
import { TaskListView } from './view.js';

// ══════════════════════════════════════════════════════
// Classe : TaskController
// ══════════════════════════════════════════════════════

/**
 * Contrôleur principal de l'application.
 * Il est instancié une seule fois au démarrage (voir bas de fichier).
 */
class TaskController {
    constructor() {
        // ── Récupération du Singleton (Modèle) ────────────────────────────
        /** @type {TaskModel} – instance unique garantie par le Singleton */
        this._model = TaskModel.getInstance();

        // ── Instanciation de la Vue ───────────────────────────────────────
        /** @type {TaskListView} */
        this._view = new TaskListView();

        // ── Filtre actif (par défaut : toutes) ───────────────────────────
        /** @type {string} "all" | "travail" | "maison" | "divers" */
        this._activeFilter = 'all';

        // ── Câblage des callbacks Vue → Contrôleur ────────────────────────
        // Le contrôleur injecte ses méthodes dans la vue (pas de dépendances croisées)
        this._view.onToggle = (id) => this._handleToggle(id);
        this._view.onDelete = (id) => this._handleDelete(id);

        // ── Câblage des événements DOM ────────────────────────────────────
        this._bindEvents();

        // ── Peuplement initial (tâches d'exemple) ────────────────────────
        this._seedInitialTasks();

        // ── Premier rendu ─────────────────────────────────────────────────
        this._refresh();
    }

    // ══════════════════════════════════════════════════
    // Méthodes privées – gestion des événements
    // ══════════════════════════════════════════════════

    /**
     * Attache tous les event-listeners au DOM.
     * @private
     */
    _bindEvents() {
        // ── Formulaire d'ajout ───────────────────────────────────────────
        const form = document.getElementById('task-form');
        form.addEventListener('submit', (event) => this._handleSubmit(event));

        // ── Boutons de filtrage ───────────────────────────────────────────
        const filterBtns = document.querySelectorAll('.filter-btn');
        filterBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                // Retirer la classe active de tous les boutons
                filterBtns.forEach(b => b.classList.remove('active'));
                // Activer le bouton cliqué
                btn.classList.add('active');
                // Mettre à jour le filtre courant
                this._activeFilter = btn.dataset.filter;
                // Rafraîchir l'affichage
                this._refresh();
            });
        });
    }

    // ── Handler : soumission du formulaire ────────────────────────────────
    /**
     * Récupère les valeurs du formulaire, crée un AdvancedTask,
     * l'ajoute au Singleton et rafraîchit la vue.
     *
     * @private
     * @param {SubmitEvent} event
     */
    _handleSubmit(event) {
        // Empêcher le rechargement de la page
        event.preventDefault();

        // ── Lecture des champs ───────────────────────────────────────────
        const titleInput = document.getElementById('task-title');
        const categorySelect = document.getElementById('task-category');

        const title = titleInput.value.trim();
        const category = categorySelect.value; // "travail" | "maison" | "divers"

        // ── Validation minimale ──────────────────────────────────────────
        if (!title) {
            titleInput.focus();
            return;
        }

        // ── Création de l'AdvancedTask ────────────────────────────────────
        const id = TaskModel.generateId();    // ID unique via le Singleton
        const task = new AdvancedTask(id, title, category); // héritage de Task

        // ── Ajout via le Singleton ────────────────────────────────────────
        this._model.addTask(task);

        // ── Réinitialisation du formulaire ────────────────────────────────
        titleInput.value = '';
        titleInput.focus();

        // ── Si un filtre de catégorie était actif, on revient à "Toutes"
        //    pour que l'utilisateur voie immédiatement sa nouvelle tâche.
        // (Comportement optionnel — peut être retiré selon la préférence UX)
        // this._activeFilter = 'all';

        // ── Rafraîchissement de la vue ────────────────────────────────────
        this._refresh();
    }

    // ── Handler : toggle (cocher / décocher) ──────────────────────────────
    /**
     * Bascule l'état "completed" d'une tâche puis raffraîchit la vue.
     * @private
     * @param {number} id
     */
    _handleToggle(id) {
        this._model.toggleTask(id);
        this._refresh();
    }

    // ── Handler : suppression ─────────────────────────────────────────────
    /**
     * Supprime la tâche puis rafraîchit la vue.
     * @private
     * @param {number} id
     */
    _handleDelete(id) {
        this._model.removeTask(id);
        this._refresh();
    }

    // ══════════════════════════════════════════════════
    // Méthodes privées – rendu
    // ══════════════════════════════════════════════════

    /**
     * Récupère la liste filtrée depuis le Modèle et demande à la Vue
     * de se rerendre complètement.
     * @private
     */
    _refresh() {
        let tasks;

        if (this._activeFilter === 'all') {
            // Toutes les tâches
            tasks = this._model.getTasks();
        } else {
            // Seulement celles de la catégorie sélectionnée
            tasks = this._model.getTasksByCategory(this._activeFilter);
        }

        this._view.render(tasks);
    }

    // ══════════════════════════════════════════════════
    // Données d'amorçage (facultatif – utile pour la démo)
    // ══════════════════════════════════════════════════

    /**
     * Insère quelques tâches d'exemple au démarrage pour que la liste
     * ne soit pas vide lors de la première ouverture.
     * @private
     */
    _seedInitialTasks() {
        const samples = [
            { title: 'Préparer la réunion de lundi', category: 'travail' },
            { title: 'Faire les courses', category: 'maison' },
            { title: 'Lire un chapitre de roman', category: 'divers' },
            { title: 'Rendre le rapport mensuel', category: 'travail' },
            { title: 'Tondre la pelouse', category: 'maison' },
        ];

        samples.forEach(({ title, category }) => {
            const id = TaskModel.generateId();
            const task = new AdvancedTask(id, title, category);
            this._model.addTask(task);
        });
    }
}

// ══════════════════════════════════════════════════════
// Point d'entrée : instanciation du Contrôleur
// ══════════════════════════════════════════════════════

/**
 * On attend que le DOM soit prêt avant de démarrer l'application.
 * DOMContentLoaded garantit que tous les éléments HTML sont disponibles.
 */
document.addEventListener('DOMContentLoaded', () => {
    // Création unique du contrôleur → démarre toute l'application MVC
    new TaskController();
});
