/**
 * model.js – Couche Modèle (MVC)
 * ─────────────────────────────────────────────────────────────────────────────
 * Responsabilités :
 *   • Définir les classes de données (Task, AdvancedTask)
 *   • Gérer l'état de la liste via le Singleton TaskModel
 * ─────────────────────────────────────────────────────────────────────────────
 */

// ══════════════════════════════════════════════════════
// 1. Classe de base : Task
// ══════════════════════════════════════════════════════

/**
 * Représente une tâche simple.
 * Propriétés :
 *   @param {number} id        – identifiant unique auto-incrémenté
 *   @param {string} title     – titre de la tâche
 *   @param {boolean} completed – état d'achèvement (false par défaut)
 */
class Task {
    constructor(id, title, completed = false) {
        this.id = id;
        this.title = title;
        this.completed = completed;
    }

    /** Bascule l'état completed */
    toggle() {
        this.completed = !this.completed;
    }

    /** Représentation textuelle de base */
    toString() {
        return `[Task #${this.id}] "${this.title}" – ${this.completed ? "✓" : "○"}`;
    }
}

// ══════════════════════════════════════════════════════
// 2. Sous-classe : AdvancedTask  (Héritage)
// ══════════════════════════════════════════════════════

/**
 * Étend Task en ajoutant une catégorie.
 * Hérite de : Task
 *   @param {string} category – "travail" | "maison" | "divers"
 */
class AdvancedTask extends Task {
    constructor(id, title, category, completed = false) {
        super(id, title, completed); // appel du constructeur parent
        this.category = category;
    }

    /** Surcharge de toString pour inclure la catégorie */
    toString() {
        return `[AdvancedTask #${this.id}] "${this.title}" [${this.category}] – ${this.completed ? "✓" : "○"}`;
    }
}

// ══════════════════════════════════════════════════════
// 3. Singleton : TaskModel
// ══════════════════════════════════════════════════════

/**
 * Singleton garantissant une unique instance de la liste des tâches.
 *
 * Pattern Singleton :
 *   • Le constructeur est privé (protection par vérification de `_instance`).
 *   • L'accès se fait exclusivement via TaskModel.getInstance().
 *
 * API publique :
 *   • addTask(task)               → void
 *   • removeTask(id)              → void
 *   • toggleTask(id)              → void
 *   • getTasks()                  → Task[]
 *   • getTasksByCategory(cat)     → AdvancedTask[]
 */
class TaskModel {
    /** @type {TaskModel|null} Instance unique conservée dans la classe */
    static _instance = null;

    /** Compteur d'ID auto-incrémenté */
    static _nextId = 1;

    /**
     * Constructeur protégé : ne doit être appelé qu'une seule fois en interne.
     * Toute tentative externe est bloquée.
     */
    constructor() {
        if (TaskModel._instance) {
            // Empêche la création d'une deuxième instance via `new TaskModel()`
            throw new Error(
                "TaskModel est un Singleton. Utilisez TaskModel.getInstance() à la place."
            );
        }

        /** @type {AdvancedTask[]} Tableau interne des tâches */
        this._tasks = [];
    }

    // ── Méthode statique d'accès à l'instance unique ──────────────────────
    /**
     * Retourne l'unique instance de TaskModel.
     * La crée si elle n'existe pas encore (initialisation paresseuse).
     * @returns {TaskModel}
     */
    static getInstance() {
        if (!TaskModel._instance) {
            // On contourne la protection en passant par la classe elle-même
            // lors du premier appel (l'instance n'existe pas encore).
            TaskModel._instance = new TaskModel();
        }
        return TaskModel._instance;
    }

    // ── Méthodes de gestion des tâches ────────────────────────────────────

    /**
     * Ajoute une tâche dans la liste.
     * @param {Task} task – instance de Task ou AdvancedTask
     */
    addTask(task) {
        if (!(task instanceof Task)) {
            throw new TypeError("addTask attend une instance de Task.");
        }
        this._tasks.push(task);
    }

    /**
     * Supprime la tâche identifiée par son id.
     * @param {number} id
     */
    removeTask(id) {
        this._tasks = this._tasks.filter(t => t.id !== id);
    }

    /**
     * Bascule l'état completed de la tâche identifiée par son id.
     * @param {number} id
     */
    toggleTask(id) {
        const task = this._tasks.find(t => t.id === id);
        if (task) task.toggle();
    }

    /**
     * Retourne toutes les tâches (copie défensive du tableau).
     * @returns {Task[]}
     */
    getTasks() {
        return [...this._tasks];
    }

    /**
     * Retourne les tâches filtrées par catégorie.
     * @param {string} category – "travail" | "maison" | "divers"
     * @returns {AdvancedTask[]}
     */
    getTasksByCategory(category) {
        return this._tasks.filter(
            t => t instanceof AdvancedTask && t.category === category
        );
    }

    /**
     * Génère et retourne un identifiant unique auto-incrémenté.
     * @returns {number}
     */
    static generateId() {
        return TaskModel._nextId++;
    }
}

// ══════════════════════════════════════════════════════
// 4. Exports (modules ES6)
// ══════════════════════════════════════════════════════
export { Task, AdvancedTask, TaskModel };
