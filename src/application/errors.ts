// Erreurs applicatives : la couche HTTP les traduit en codes de statut.

export class AppError extends Error {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = new.target.name;
  }
}

/** Identifiants refusés ou session expirée. */
export class AuthenticationError extends AppError {}

/** Paramètre d'entrée invalide. */
export class ValidationError extends AppError {}

/** Accès refusé à une ressource précise (la session reste valide). */
export class ForbiddenError extends AppError {}

/** Ressource inexistante (chez nous ou chez Kordis). */
export class NotFoundError extends AppError {}

/** Le service distant (Kordis) est indisponible ou a répondu de façon inattendue. */
export class UpstreamError extends AppError {}
