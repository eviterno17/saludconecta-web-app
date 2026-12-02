# SaludConecta — Portal Clínico Web (Angular 19)

Aplicación web para los roles `PROFESSIONAL` y `ADMIN` de la red clínica SaludConecta (MINSA), conectada al API Gateway.

## Requisitos

- Node.js 22+
- npm 10+
- Navegador compatible con Chrome/Edge Headless para pruebas Karma

## Modos de ejecución

### 1. Conectado al API Gateway en Render (por defecto)

Configurado en `src/environments/environment.ts` (`https://saludconecta-api-gateway.onrender.com`, timeout de `75000 ms` por cold start):

```bash
npm ci
npm start
```

### 2. Modo Mock (sin backend)

```bash
npx ng serve --configuration=mock
```

### 3. API Gateway local (`http://localhost:8080`)

```bash
npx ng serve --configuration=local
```

## Verificación

```bash
npm run lint
npm run test:ci
npm run build
```

## Rutas principales

- `/login`: Inicio de sesión (`PROFESSIONAL` / `ADMIN`).
- `/professional/home`: Buscador por documento, pacientes recientes y alertas críticas.
- `/professional/requests`: Estado de solicitudes de acceso enviadas.
- `/professional/patients/:patientId/*`: Resumen, Historial, Resultados, Documentos, Alertas, Fuentes FHIR, Procedencia y Asistente clínico.
- `/admin/professionals`: Gestión y alta/desactivación de personal de salud.
- `/admin/emergency-reviews`: Revisión administrativa de accesos de emergencia.
- `/profile`: Datos de cuenta y cambio de contacto.
