export const APP_STRINGS = {
  appName: 'SaludConecta',
  portalSubtitle: 'Portal Clínico',
  common: {
    retry: 'Reintentar',
    cancel: 'Cancelar',
    confirm: 'Confirmar',
    close: 'Cerrar',
    save: 'Guardar cambios',
    loading: 'Cargando información...',
    notAvailable: 'No disponible',
    notAuthorized: 'No autorizado',
    genericError: 'Ocurrió un error al comunicarse con el servidor.',
    categoryNotAvailable:
      'La fuente no devolvió esta información en este momento. Esto no indica ausencia clínica.',
    categoryNotAuthorized:
      'Su autorización vigente no incluye el acceso a esta categoría clínica.',
    sourceNoResponse: (name: string, formattedDate: string): string =>
      `No disponible: ${name} no respondió (${formattedDate}).`,
    viewSources: 'Ver fuentes',
    updatedOn: 'Actualizado el',
    viewProvenance: 'Ver procedencia',
    viewDocument: 'Ver documento',
    viewCounterReference: 'Ver contrarreferencia',
    yearsSuffix: 'años',
    unknownAuthor: 'Autor no registrado',
    documentUnavailable:
      'El contenido binario del documento no está disponible en este momento.',
    emptyAlerts:
      'No se detectaron alertas con las reglas actuales. Esto no descarta riesgos clínicos.',
    assistantBoundary:
      'No puedo dar diagnósticos ni indicar tratamientos. Consulte con su profesional de salud.',
    assistantDisclaimerFixed: 'Informa y localiza datos; no da diagnósticos.',
  },
  categories: {
    ALLERGIES: 'Alergias',
    CONDITIONS: 'Diagnósticos',
    MEDICATIONS: 'Medicamentos',
    OBSERVATIONS: 'Resultados',
    ENCOUNTERS: 'Atenciones',
    DOCUMENTS: 'Documentos',
  } as const,
  statuses: {
    request: {
      PENDING: 'Pendiente',
      GRANTED: 'Autorizada',
      DENIED: 'Denegada',
    },
    consent: {
      ACTIVE: 'Vigente',
      EXPIRING_SOON: 'Por vencer',
      EXPIRED: 'Vencido',
      REVOKED: 'Revocado',
    },
    authorization: {
      AUTHORIZED: 'Autorizado',
      PENDING: 'Pendiente',
      NONE: 'Sin acceso',
      EMERGENCY_ACTIVE: 'Emergencia activa',
    },
    alertPriority: {
      HIGH: 'Prioridad alta',
      MEDIUM: 'Prioridad media',
      LOW: 'Prioridad baja',
    },
    alertStatus: {
      NEW: 'Nueva',
      REVIEWED: 'Revisada',
    },
    validation: {
      VALIDATED: 'Validado',
      NOT_VALIDATED: 'No validado',
      UNKNOWN: 'Validación no informada',
    },
    information: {
      NOT_AVAILABLE: 'No disponible',
      NOT_AUTHORIZED: 'No autorizado',
      AVAILABLE: 'Disponible',
      PARTIAL: 'Parcial',
    },
    source: {
      RESPONDED: 'Actualizada',
      UNAVAILABLE: 'Sin respuesta',
      ERROR: 'Sin respuesta',
      UPDATING: 'Actualizando',
    },
    reference: {
      WITH_COUNTER: 'Con contrarreferencia',
      WITHOUT_COUNTER: 'Sin contrarreferencia',
    },
    integrity: {
      MATCH_ANCHORED: 'Coincide',
      MATCH_PENDING_ANCHOR: 'Coincide (pendiente de anclaje)',
      MISMATCH: 'Discrepancia detectada',
      UNVERIFIABLE: 'No se pudo verificar',
    },
    emergency: {
      EMERGENCY: 'Acceso de emergencia',
    },
    account: {
      ACTIVE: 'Activa',
      INACTIVE: 'Inactiva',
      LOCKED: 'Bloqueada',
    },
  } as const,
  auth: {
    loginTitle: 'Ingreso al Portal Clínico',
    loginSubtitle: 'Use sus credenciales institucionales para acceder.',
    emailLabel: 'Correo electrónico',
    passwordLabel: 'Contraseña',
    signInButton: 'Ingresar',
    coldStartNotice:
      'Conectando con el servidor. La primera vez puede tardar hasta 1 minuto.',
    patientBlockedNotice:
      'Esta cuenta corresponde a un paciente. Por favor utilice la aplicación móvil SaludConecta.',
    signOutButton: 'Cerrar sesión',
    sessionWarningTitle: 'Su sesión está por vencer',
    sessionWarningBody:
      'Por seguridad clínica, su sesión cerrará en menos de 2 minutos si no confirma su continuidad.',
    keepConnected: 'Seguir conectado',
  },
} as const;
