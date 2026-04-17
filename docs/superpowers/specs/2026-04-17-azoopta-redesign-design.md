# Azoopta - Plataforma de Adopción de Animales

## Resumen Ejecutivo

**Azoopta** es una plataforma digital que conecta protectoras de animales con adoptantes potenciales. La aplicación permite a las protectoras publicar animales disponibles, gestionar solicitudes de adopción, chatear con interesados y recibir donaciones. Un sistema de agentes IA opera en segundo plano para web scraping de nuevas protectoras, SEO automático y publicaciones en redes sociales.

**Stack:**
- Frontend: React 19 + Vite + TypeScript
- Backend: Python 3.12 + FastAPI
- Base de datos: MongoDB 7
- Búsqueda: Meilisearch (opcional, para SEO)
- Cache/Workers: Redis
- Despliegue: Docker + Docker Compose

---

## Paleta de Colores

```css
:root {
  /* Primary - Azul oscuro */
  --color-primary: #1E3A5F;
  --color-primary-light: #2D5A87;
  --color-primary-dark: #0F1F33;

  /* Secondary - Amarillo */
  --color-secondary: #F5B800;
  --color-secondary-light: #FFD54F;
  --color-secondary-dark: #C49100;

  /* Neutros */
  --color-background: #F8F9FA;
  --color-surface: #FFFFFF;
  --color-text: #1A1A1A;
  --color-text-muted: #6B7280;

  /* Estados */
  --color-success: #10B981;
  --color-error: #EF4444;
  --color-warning: #F59E0B;
  --color-info: #3B82F6;
}
```

---

## Arquitectura del Sistema

```
┌─────────────────────────────────────────────────────────────────┐
│                         FRONTEND                                 │
│                    React 19 + Vite + TS                          │
│                   ───────────────────                            │
│  ┌─────────┐  ┌─────────┐  ┌─────────┐  ┌─────────┐             │
│  │  Pages  │  │   API   │  │  Store  │  │   i18n  │             │
│  │         │  │ Client  │  │ (Zustand)│ │ (i18next)│            │
│  └─────────┘  └─────────┘  └─────────┘  └─────────┘             │
└────────────────────────────┬──────────────────────────────────────┘
                            │ HTTP/REST
                            ▼
┌─────────────────────────────────────────────────────────────────┐
│                          BACKEND                                 │
│                  Python 3.12 + FastAPI                           │
│                 ────────────────────────                         │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │                      API Routes                           │   │
│  │  /auth  /users  /entities  /animals  /adoptions  /chat  │   │
│  └──────────────────────────────────────────────────────────┘   │
│  ┌─────────┐  ┌─────────┐  ┌─────────┐  ┌─────────┐            │
│  │  Auth   │  │ Business│  │  File   │  │  Email  │            │
│  │ JWT/OAuth│  │  Logic  │  │ Upload  │  │ Service │            │
│  └─────────┘  └─────────┘  └─────────┘  └─────────┘            │
└────────────────────────────┬────────────────────────────────────┘
                             │
          ┌──────────────────┼──────────────────┐
          ▼                  ▼                  ▼
┌─────────────┐      ┌─────────────┐      ┌─────────────┐
│   MongoDB   │      │    Redis    │      │    File     │
│  (Primary)  │      │   (Cache)   │      │  (Images)   │
└─────────────┘      └─────────────┘      └─────────────┘

┌─────────────────────────────────────────────────────────────────┐
│                      AGENTES IA (Docker Services)                │
│  ────────────────────────────────────────────────────────────   │
│  ┌────────────┐  ┌────────────┐  ┌────────────┐  ┌──────────┐  │
│  │  Scraper  │  │    SEO     │  │   Social   │  │  Email   │  │
│  │  Agent    │  │   Agent    │  │   Agent    │  │  Agent   │  │
│  └────────────┘  └────────────┘  └────────────┘  └──────────┘  │
└─────────────────────────────────────────────────────────────────┘
```

---

## Diseño de Datos (MongoDB Collections)

### users
```json
{
  "_id": "ObjectId",
  "email": "string (unique)",
  "passwordHash": "string",
  "firstName": "string",
  "lastName": "string",
  "phone": "string",
  "avatar": "string (url)",
  "role": "user | admin",
  "isVerified": "boolean",
  "verificationToken": "string",
  "verificationExpires": "datetime",
  "preferredLanguage": "es | en",
  "address": {
    "street": "string",
    "city": "string",
    "province": "string",
    "postalCode": "string",
    "country": "string"
  },
  "createdAt": "datetime",
  "updatedAt": "datetime"
}
```

### entities (Protectoras)
```json
{
  "_id": "ObjectId",
  "name": "string",
  "slug": "string (unique)",
  "agencyType": "association | foundation | municipal | particular",
  "cif": "string",
  "description": "string",
  "email": "string",
  "phone": "string",
  "logo": "string (url)",
  "images": ["string (urls)"],
  "location": {
    "type": "Point",
    "coordinates": [longitude, latitude]
  },
  "address": {
    "street": "string",
    "number": "string",
    "city": "string",
    "province": "string",
    "postalCode": "string",
    "country": "string"
  },
  "manager": {
    "name": "string",
    "surname": "string",
    "email": "string",
    "phone": "string"
  },
  "socialMedia": {
    "web": "string",
    "facebook": "string",
    "instagram": "string",
    "twitter": "string"
  },
  "payment": {
    "paypalEmail": "string",
    "stripeAccountId": "string"
  },
  "isVerified": "boolean",
  "isActive": "boolean",
  "createdAt": "datetime",
  "updatedAt": "datetime"
}
```

### animals
```json
{
  "_id": "ObjectId",
  "name": "string",
  "species": "dog | cat | rabbit | bird | other",
  "breed": "string",
  "size": "small | medium | large | giant",
  "age": {
    "years": "number",
    "months": "number",
    "display": "string"
  },
  "gender": "male | female",
  "description": "string",
  "personality": ["string"],
  "medical": {
    "neutered": "boolean",
    "vaccinated": "boolean",
    "microchipped": "boolean",
    "chipNumber": "string"
  },
  "compatibility": {
    "dogFriendly": "boolean",
    "catFriendly": "boolean",
    "kidFriendly": "boolean",
    "activityLevel": "low | medium | high"
  },
  "specialNeeds": "string | null",
  "images": [{
    "url": "string",
    "isPrimary": "boolean",
    "order": "number"
  }],
  "status": "available | reserved | adopted | medical",
  "shelter": "ObjectId (ref: entities)",
  "views": "number",
  "adoptionCount": "number",
  "createdAt": "datetime",
  "updatedAt": "datetime",
  "publishedAt": "datetime"
}
```

### adoption_requests
```json
{
  "_id": "ObjectId",
  "animal": "ObjectId (ref: animals)",
  "shelter": "ObjectId (ref: entities)",
  "applicant": {
    "user": "ObjectId (ref: users) | null",
    "fullName": "string",
    "email": "string",
    "phone": "string",
    "message": "string"
  },
  "status": "new | viewed | in_progress | approved | rejected | closed",
  "conversation": [{
    "sender": "user | shelter",
    "message": "string",
    "timestamp": "datetime",
    "read": "boolean"
  }],
  "notes": [{
    "author": "ObjectId (ref: users)",
    "content": "string",
    "createdAt": "datetime"
  }],
  "assignedTo": "ObjectId (ref: users) | null",
  "timeline": [{
    "status": "string",
    "timestamp": "datetime",
    "actor": "string"
  }],
  "createdAt": "datetime",
  "updatedAt": "datetime"
}
```

### favorites
```json
{
  "_id": "ObjectId",
  "user": "ObjectId (ref: users)",
  "animals": ["ObjectId (ref: animals)"],
  "createdAt": "datetime"
}
```

### donations
```json
{
  "_id": "ObjectId",
  "shelter": "ObjectId (ref: entities)",
  "donor": {
    "name": "string",
    "email": "string"
  },
  "amount": "number",
  "currency": "EUR | USD",
  "paymentMethod": "stripe | paypal",
  "paymentId": "string",
  "status": "pending | completed | failed",
  "createdAt": "datetime"
}
```

---

## Estructura de URLs (API)

### Autenticación
```
POST   /api/auth/register          - Registro usuario
POST   /api/auth/login             - Login
POST   /api/auth/logout            - Logout
POST   /api/auth/refresh           - Refrescar token
POST   /api/auth/forgot-password   - Solicitar reset password
POST   /api/auth/reset-password    - Reset password con token
GET    /api/auth/me                - Usuario actual
```

### Usuarios
```
GET    /api/users/me               - Mi perfil
PUT    /api/users/me               - Actualizar mi perfil
POST   /api/users/me/avatar        - Subir avatar
```

### Entidades (Protectoras)
```
GET    /api/entities               - Listar protectoras (filtros: province, city, species)
GET    /api/entities/:slug         - Detalle protectora
POST   /api/entities/register      - Registro protectora
PUT    /api/entities/:id           - Actualizar protectora
GET    /api/entities/:id/animals   - Animales de protectora
```

### Animales
```
GET    /api/animals                - Listar animales (filtros complejos)
GET    /api/animals/:id           - Detalle animal
POST   /api/animals                - Crear animal (auth entity)
PUT    /api/animals/:id           - Editar animal (auth entity)
DELETE /api/animals/:id           - Eliminar animal (auth entity)
GET    /api/animals/search        - Búsqueda con geo
GET    /api/species               - Lista especies
GET    /api/breeds                - Lista razas (filtro: species)
GET    /api/sizes                 - Tamaños
GET    /api/stats                 - Estadísticas globales
```

### Adopciones
```
POST   /api/adoptions/requests     - Crear solicitud (público)
GET    /api/adoptions/myrequests  - Mis solicitudes (auth user)
GET    /api/adoptions/requests    - Lista solicitudes (auth entity)
GET    /api/adoptions/requests/:id - Detalle solicitud
PATCH  /api/adoptions/requests/:id/status - Cambiar estado
POST   /api/adoptions/requests/:id/messages - Enviar mensaje
GET    /api/adoptions/requests/:id/messages - Mensajes
POST   /api/adoptions/requests/:id/notes - Añadir nota interna
```

### Favoritos
```
GET    /api/favorites             - Mis favoritos
POST   /api/favorites/:animalId   - Añadir a favoritos
DELETE /api/favorites/:animalId   - Quitar de favoritos
POST   /api/favorites/:animalId/toggle - Toggle favorito
```

### Donaciones
```
POST   /api/donations             - Crear donación (webhook Stripe/PayPal)
GET    /api/donations/:shelterId  - Donaciones de protectora
```

### Dashboard (Entidad)
```
GET    /api/dashboard/stats       - Estadísticas generales
GET    /api/dashboard/recent-requests - Solicitudes recientes
GET    /api/dashboard/top-animals  - Animales más vistos
GET    /api/dashboard/analytics   - Análisis temporal
```

---

## Páginas del Frontend

### Públicas
```
/                           - Home con listado de animales
/animals                    - Catálogo con filtros avanzados
/animals/:id                - Detalle de animal
/shelters                   - Directorio de protectoras
/shelters/:slug            - Perfil de protectora
/search?location=...       - Búsqueda por geolocalización
/favorites                  - Favoritos (requiere auth)
/myrequests                 - Mis solicitudes (requiere auth)
/legal/terms                - Términos y condiciones
/legal/privacy              - Política de privacidad
```

### Auth
```
/login                      - Login modal/página
/register                   - Registro protectora
/register/user              - Registro usuario
/forgot-password            - Solicitar reset password
/reset-password/:token      - Reset password
/verify-email/:token        - Verificar email
```

### Dashboard Protectora
```
/entity/dashboard           - Dashboard principal
/entity/animals             - Gestión de animales
/entity/animals/new         - Añadir animal
/entity/animals/:id/edit    - Editar animal
/entity/requests            - Gestión de solicitudes
/entity/requests/:id        - Detalle de solicitud
/entity/profile             - Perfil de protectora
/entity/settings            - Configuración
/entity/donations           - Donaciones recibidas
/entity/analytics           - Estadísticas avanzadas
```

### Admin (futuro)
```
/admin                      - Dashboard admin
/admin/entities             - Gestión de protectoras
/admin/users                - Gestión de usuarios
/admin/animals              - Gestión de animales
```

---

## Diseño de Componentes UI

### Navbar
- Logo a la izquierda
- Menú central: Animales | Protectoras | Cómo funciona | Donar
- Botones derecha:Idioma | Login | (Avatar + dropdown si auth)
- Sticky on scroll
- Mobile: hamburger menu

---

## Ficha de Animal (Crear/Editar)

### Formulario de Animal - Campos

```
┌─────────────────────────────────────────────────────────────────┐
│  Nueva Ficha de Animal                              [Guardar] ✕ │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  DATOS BÁSICOS                                                 │
│  ───────────────                                                │
│  ┌─────────────────┐  ┌─────────────────┐                      │
│  │ Nombre *        │  │ Especie *       │                      │
│  │ [Leo            ]│  │ [Perro ▼        ]│                      │
│  └─────────────────┘  └─────────────────┘                      │
│                                                                 │
│  ┌─────────────────┐  ┌─────────────────┐                      │
│  │ Raza            │  │ Tamaño *        │                      │
│  │ [Mestizo        ]│  │ [Mediano ▼      ]│                      │
│  └─────────────────┘  └─────────────────┘                      │
│                                                                 │
│  ┌─────────────────┐  ┌─────────────────┐                      │
│  │ Edad (años)     │  │ Edad (meses)    │                      │
│  │ [3              ]│  │ [6              ]│                      │
│  └─────────────────┘  └─────────────────┘                      │
│                                                                 │
│  ┌─────────────────┐                                          │
│  │ Género *        │                                          │
│  │ ( ) Macho  (●) Hembra                                          │
│  └─────────────────┘                                          │
│                                                                 │
│  DESCRIPCIÓN                                                   │
│  ────────────                                                  │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │ Describe la personalidad, historia y necesidades         │   │
│  │ del animal. Cuanto más detalle, mejor para los           │   │
│  │ adoptantes.                                             │   │
│  │                                                          │   │
│  │                                                          │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                 │
│  CARACTERÍSTICAS MÉDICAS                                       │
│  ─────────────────────────                                      │
│  ☑ Esterilizado    ☑ Vacunado    ☐ Microchip                  │
│                                                                 │
│  Nº Chip (si tiene microchip):                                  │
│  ┌─────────────────────────────────────────┐                  │
│  │ [724101200XXXXXX                        ]│                  │
│  └─────────────────────────────────────────┘                  │
│                                                                 │
│  COMPATIBILIDAD                                                 │
│  ─────────────                                                  │
│  ¿Convive bien con otros perros?   ( ) Sí  ( ) No  ( ) No sé   │
│  ¿Convive bien con gatos?         ( ) Sí  ( ) No  ( ) No sé   │
│  ¿Apto para familias con niños?   ( ) Sí  ( ) No  ( ) No sé   │
│                                                                 │
│  Nivel de actividad:  ○ Bajo  ○ Medio  ● Alto                  │
│                                                                 │
│  NECESIDADES ESPECIALES                                         │
│  ─────────────────────                                          │
│  ☐ Necesidades especiales                                       │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │ [                                           ]│                  │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                 │
│  IMÁGENES                                                       │
│  ─────────                                                      │
│  Arrastra las imágenes aquí o haz clic para subir              │
│  ┌────┐ ┌────┐ ┌────┐ ┌────┐ ┌────┐ ┌────┐                  │
│  │ 📷 │ │ 📷 │ │ 📷 │ │ +  │ │    │ │    │                  │
│  │ 1  │ │ 2  │ │ 3  │ │    │ │    │ │    │                  │
│  └────┘ └────┘ └────┘ └────┘ └────┘ └────┘                  │
│  (Máximo 8 imágenes, formato JPG/PNG, máx 5MB cada una)        │
│                                                                 │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │ 📷 imagen1.jpg                          [≡] [✕]        │   │
│  │ 📷 imagen2.jpg                          [≡] [✕]        │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                 │
│  [   ← Anterior   ]                        [ Siguiente →  ]   │
└─────────────────────────────────────────────────────────────────┘
```

### Estados del Animal
```
┌─────────────────────────────────────────────────────────────────┐
│  Estado: [● Disponible ▼]                                        │
│                                                                 │
│  Disponible  - Visible públicamente, puede recibir solicitudes │
│  Reservado    - En proceso de adopción, no visible públicamente│
│  Adoptado     - Ya encontró hogar, archivado                    │
│  Médico       - Necesita tratamiento, no disponible temporalmente│
└─────────────────────────────────────────────────────────────────┘
```

---

## Gestión de Protectora (Dashboard Entidad)

### Registro de Protectora
```
┌─────────────────────────────────────────────────────────────────┐
│  Registro de Protectora/Fundación                               │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  TIPO DE ORGANIZACIÓN *                                          │
│  ( ) Asociación   ( ) Fundación   ( ) Municipal   ( ) Particular│
│                                                                 │
│  DATOS DE LA ENTIDAD                                            │
│  ───────────────────                                            │
│  Nombre de la entidad *                                          │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │ [Protectora Esperanza                                   ]│   │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                 │
│  CIF/NIF *                   Página web                         │
│  ┌────────────────┐         ┌────────────────────────────┐     │
│  │ [B12345678     ]│         │ [https://...              ]│     │
│  └────────────────┘         └────────────────────────────┘     │
│                                                                 │
│  DESCRIPCIÓN                                                    │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │ [Describe tu organización, misión, años de experiencia,  │   │
│  │  etc. Este texto aparecerá en tu perfil público.       │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                 │
│  DATOS DE CONTACTO                                              │
│  ───────────────                                                │
│  Email *                    Teléfono                             │
│  ┌────────────────┐         ┌────────────────────────────┐     │
│  │ [contacto@...] │         │ [+34 XXX XXX XXX          ]│     │
│  └────────────────┘         └────────────────────────────┘     │
│                                                                 │
│  DIRECCIÓN                                                      │
│  ─────────                                                      │
│  Calle                        Número   Piso  CP                 │
│  ┌────────────────┐ ┌────┐ ┌────┐ ┌──────────┐               │
│  │ [               ]│ │    │ │    │ │ [     ] │               │
│  └────────────────┘ └────┘ └────┘ └──────────┘               │
│                                                                 │
│  Ciudad *                   Provincia *                          │
│  ┌────────────────┐         ┌────────────────────────────┐     │
│  │ [Madrid        ]│         │ [Madrid ▼                 ]│     │
│  └────────────────┘         └────────────────────────────┘     │
│                                                                 │
│  RESPONSABLE                                                     │
│  ───────────                                                    │
│  Nombre *                  Apellidos *                           │
│  ┌────────────────┐         ┌────────────────────────────┐     │
│  │ [María          ]│         │ [García                  ]│     │
│  └────────────────┘         └────────────────────────────┘     │
│                                                                 │
│  Email responsable *          Teléfono responsable               │
│  ┌────────────────┐         ┌────────────────────────────┐     │
│  │ [maria@...]   ]│         │ [+34 XXX XXX XXX          ]│     │
│  └────────────────┘         └────────────────────────────┘     │
│                                                                 │
│  REDES SOCIALES                                                 │
│  ─────────────                                                  │
│  Facebook                   Instagram                            │
│  ┌────────────────┐         ┌────────────────────────────┐     │
│  │ [facebook.com/.]│         │ [@protectora              ]│     │
│  └────────────────┘         └────────────────────────────┘     │
│                                                                 │
│  MÉTODO DE DONACIÓN                                             │
│  ─────────────────                                              │
│  Email PayPal (para donaciones)                                 │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │ [donaciones@...]                                        │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                 │
│  LOGO                                                           │
│  ─────                                                          │
│  Arrastra tu logo aquí o haz clic para subir                    │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │                                                          │   │
│  │     [📷 Subir logo]                                    │   │
│  │     Formato: PNG/JPG, máx 2MB                          │   │
│  │                                                          │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                 │
│  ☐ Acepto los términos y condiciones                           │
│  ☐ Acepto la política de privacidad                            │
│                                                                 │
│              [Cancelar]          [Registrar protectora]         │
└─────────────────────────────────────────────────────────────────┘
```

### Dashboard de Protectora - Vista Principal
```
┌─────────────────────────────────────────────────────────────────┐
│  Dashboard                                    [@Protectora ▼]    │
├───────┬─────────────────────────────────────────────────────────┤
│       │                                                         │
│  🏠   │  ESTADÍSTICAS GENERALES                                 │
│  Dashboard                                                        │
│       │  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐  │
│  🐕   │  │   24     │ │  1,847   │ │    12    │ │   €680   │  │
│  Animales│  │Animals  │ │ Views    │ │Requests  │ │Donations │  │
│       │  └──────────┘ └──────────┘ └──────────┘ └──────────┘  │
│  📋   │                                                         │
│  Solicitudes│  ACTIVIDAD RECIENTE                                │
│       │  ───────────────                                        │
│  💬   │  ┌──────────────────────────────────────────────────┐  │
│  Mensajes│  │ 🟡 Nueva solicitud para "Luna"      hace 2h    │  │
│       │  │   María García - "Tengo un jardín grande..."    │  │
│  📊   │  │   [Ver solicitud]                                │  │
│  Analytics│ └──────────────────────────────────────────────────┘  │
│       │  ┌──────────────────────────────────────────────────┐  │
│  💰   │  │ 🟢 "Bruno" marcado como adoptado    hace 5h      │  │
│  Donaciones│  └──────────────────────────────────────────────────┘  │
│       │                                                         │
│  ⚙️   │  ANIMALES MÁS VISITADOS                                 │
│  Config│  ─────────────────────                                  │
│       │  ┌──────────────────────────────────────────────────┐  │
│  🚪   │  │ 1. 🐕 Luna       ████████████████████ 1,234 views│  │
│  Cerrar│  │ 2. 🐕 Max       ████████████████      987 views │  │
│  sesión │  │ 3. 🐕 Bella     ████████████          654 views │  │
│       │  └──────────────────────────────────────────────────┘  │
└───────┴─────────────────────────────────────────────────────────┘
```

### Gestión de Animales (Panel Entidad)
```
┌─────────────────────────────────────────────────────────────────┐
│  Mis Animales                              [+ Nuevo Animal]      │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  Filtros:  [Todos ▼]  [Todas las especies ▼]  [▼]  [🔍 Buscar]│
│                                                                 │
│  ┌───────────────────────────────────────────────────────────┐  │
│  │ ☑ │ Imagen │ Nombre    │ Estado    │ Raza     │ Acciones│  │
│  ├───┼────────┼────────────┼───────────┼──────────┼─────────┤  │
│  │ ☐ │ [🐕] │ Luna       │ 🟢 Disp.  │ Mestizo  │ [✏️][🗑]│  │
│  │ ☐ │ [🐕] │ Max        │ 🟡 Reserv. │ Labrador │ [✏️][🗑]│  │
│  │ ☐ │ [🐕] │ Bella      │ 🟢 Disp.   │ Podenco  │ [✏️][🗑]│  │
│  │ ☐ │ [🐕] │ Leo        │ 🔵 Médico  │ Mestizo  │ [✏️][🗑]│  │
│  └───────────────────────────────────────────────────────────┘  │
│                                                                 │
│  [🐕 4 animales]                    Página 1 de 3  [<] [1] [>]  │
│                                                                 │
│  Acciones masivas:  [Eliminar seleccionados]  [Cambiar estado] │
└─────────────────────────────────────────────────────────────────┘
```

### Detalle de Solicitud de Adopción
```
┌─────────────────────────────────────────────────────────────────┐
│  ← Volver a solicitudes                                          │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  SOLICITUD #1234                            Estado: 🟡 Nuevo   │
│  ─────────────────────────────────────────────────────────────  │
│                                                                 │
│  ANIMAL: 🐕 Luna                                                │
│  Solicitada por: María García                                    │
│  Email: maria@email.com | Tel: +34 XXX XXX XXX                  │
│  Fecha: 15 Abril 2026, 14:32                                    │
│                                                                 │
│  MENSAJE DEL SOLICITANTE:                                        │
│  ┌───────────────────────────────────────────────────────────┐  │
│  │ Hola, me encanta Luna! Tengo un jardín grande y mucho     │  │
│  │ tiempo para dedicarle. Ya he tenido perros antes y        │  │
│  │ conozco las responsabilidades. ¿Podríamos quedar         │  │
│  │ para conocerla?                                            │  │
│  └───────────────────────────────────────────────────────────┘  │
│                                                                 │
│  ┌───────────────────────────────────────────────────────────┐  │
│  │ ACCIONES                                                   │  │
│  │                                                            │  │
│  │  Estado: [● Nuevo ▼]                                       │  │
│  │                                                            │  │
│  │  [✓ Aprobar]  [✗ Rechazar]  [📋 En proceso]              │  │
│  └───────────────────────────────────────────────────────────┘  │
│                                                                 │
│  CONVERSACIÓN                                                   │
│  ─────────────                                                  │
│  ┌───────────────────────────────────────────────────────────┐  │
│  │ 🏠 Protectora (14:35):                                    │  │
│  │ Hola María, gracias por tu interés. Te gustaría venir    │  │
│  │ a conocer a Luna este sábado?                            │  │
│  │                                                            │  │
│  │ 👤 María (14:40):                                        │  │
│  │ ¡Perfecto! A las 11h me va muy bien.                     │  │
│  │                                                            │  │
│  │ ──────────────────────────────────────────────────────── │  │
│  │ [Escribe un mensaje...                          ] [Enviar]│  │
│  └───────────────────────────────────────────────────────────┘  │
│                                                                 │
│  NOTAS INTERNAS                                                 │
│  ─────────────                                                  │
│  ┌───────────────────────────────────────────────────────────┐  │
│  │ + Añadir nota (solo visible para tu equipo)               │  │
│  │                                                            │  │
│  │ 📝 María (directora) - hace 1h:                          │  │
│  │ "Esta persona ya adoptó con nosotros hace 2 años.        │  │
│  │  Todo fue bien."                                         │  │
│  └───────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
```

---

## Diseño de Componentes UI

### AnimalCard
```
┌────────────────────────┐
│  ┌──────────────────┐  │
│  │                  │  │
│  │    [Imagen]      │  │  ← Imagen principal
│  │                  │  │
│  └──────────────────┘  │
│  🐕 Leo                │  ← Nombre + especie
│  🏠 Protectora X       │  ← Nombre protectora
│  ────────────────────  │
│  🐕 Macho | 🐾 Mediano │  ← Iconos + texto
│  📍 Madrid              │  ← Ubicación
│  ────────────────────  │
│  [♡ 12] [👁 234]       │  ← Acciones
└────────────────────────┘
```

### AnimalDetail
```
┌──────────────────────────────────────────────────────────┐
│  ┌────────────────────────────────────────────────────┐  │
│  │                                                    │  │
│  │              [Galería de Imágenes]                │  │
│  │                                                    │  │
│  └────────────────────────────────────────────────────┘  │
│                                                          │
│  🐕 Leo, 3 años                     [♡ Guardar] [↗]    │
│  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━    │
│                                                          │
│  ┌──────────┬──────────┬──────────┬──────────┐          │
│  │ 🐾 Mediano│ ♂ Macho │ 💉 Vacunado│ 🔌 Chip │          │
│  └──────────┴──────────┴──────────┴──────────┘          │
│                                                          │
│  Descripción                                             │
│  ────────────                                            │
│  Leo es un perro juguetón y lleno de energía...          │
│                                                          │
│  ┌────────────────────────────────────────────────────┐  │
│  │  🏠 Protectora Esperanza                             │  │
│  │  📍 Madrid, Spain                                   │  │
│  │  [Ver perfil] [Ver animales]                       │  │
│  └────────────────────────────────────────────────────┘  │
│                                                          │
│  ┌────────────────────────────────────────────────────┐  │
│  │  [    Solicitar adopción    ]                      │  │
│  └────────────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────────┘
```

### Dashboard Shelter
```
┌──────────────────────────────────────────────────────────┐
│  Dashboard                                  🏠 Protectora │
├──────────────────────────────────────────────────────────┤
│                                                          │
│  ┌────────┐  ┌────────┐  ┌────────┐  ┌────────┐        │
│  │  24    │  │  1,234 │  │   8    │  │  €450  │        │
│  │Animals │  │ Views  │  │Requests│  │Donated │        │
│  └────────┘  └────────┘  └────────┘  └────────┘        │
│                                                          │
│  Recent Requests                    [+ New Animal]       │
│  ─────────────────                                      │
│  ┌──────────────────────────────────────────────────┐  │
│  │ 🟡 María G. solicitó adoptar a Luna    hace 2h     │  │
│  │   "Tengo un jardín grande y..."        [Ver]     │  │
│  └──────────────────────────────────────────────────┘  │
│  ┌──────────────────────────────────────────────────┐  │
│  │ 🟢 Carlos L. solicitó adoptar a Max     hace 5h   │  │
│  │   "Vivo en un piso con terraza..."    [Ver]     │  │
│  └──────────────────────────────────────────────────┘  │
│                                                          │
└──────────────────────────────────────────────────────────┘
```

---

## Responsive Breakpoints

```css
/* Mobile first */
@media (min-width: 640px)  { /* sm - Tablets */ }
@media (min-width: 768px)  { /* md - Small laptops */ }
@media (min-width: 1024px) { /* lg - Desktops */ }
@media (min-width: 1280px) { /* xl - Large screens */ }
```

**Grid System:**
- Mobile: 1 columna
- Tablet: 2 columnas
- Desktop: 3-4 columnas
- Grid de animales: `grid-template-columns: repeat(auto-fill, minmax(280px, 1fr))`

---

## Seguridad Backend

### Autenticación
- JWT con access token (15min) + refresh token (7 días)
- Refresh tokens almacenados en Redis con TTL
- Passwords con bcrypt (cost 12)
- Rate limiting: 5 intentos login / 15 min

### Autorización
- RBAC: user, entity, admin
- Verificación de propiedad en recursos
- Validação de inputs con Pydantic

### Headers Seguridad
```python
app.add_middleware(
    SecurityHeadersMiddleware,
    permissions_policy="geolocation=(), microphone=(), camera=()",
    cross_origin_opener_policy="same-origin",
    cross_origin_resource_policy="same-site",
    cross_origin_embedder_policy="require-corp",
    content_type_nosniff="nosniff",
    x_frame_options="DENY",
    x_content_type_options="nosniff",
    x_permitted_cross_domain_policies="none",
    referrer_policy="strict-origin-when-cross-origin",
    clearing_site_data="clear",
)
```

### CORS
- Whitelist de orígenes configurables
- Credentials: true
- Headers permitidos específicos

---

## Docker Services

```yaml
services:
  frontend:
    build: ./frontend
    ports: ["3000:3000"]
    environment:
      - VITE_API_URL=/api
    networks: [app-network]

  backend:
    build: ./backend
    ports: ["8000:8000"]
    env_file: .env
    volumes: [./uploads:/app/uploads]
    networks: [app-network]
    depends_on: [mongo, redis]

  mongo:
    image: mongo:7
    volumes: [mongo_data:/data/db]
    networks: [app-network]

  redis:
    image: redis:7-alpine
    networks: [app-network]

  # Agentes
  agent-scraper:
    build: ./agents/scraper
    networks: [app-network]
    depends_on: [backend]
    restart: unless-stopped

  agent-seo:
    build: ./agents/seo
    networks: [app-network]
    depends_on: [backend]
    restart: unless-stopped

  agent-social:
    build: ./agents/social
    networks: [app-network]
    depends_on: [backend]
    restart: unless-stopped

  nginx:
    image: nginx:alpine
    ports: ["80:80", "443:443"]
    volumes: [./nginx.conf:/etc/nginx/nginx.conf]
    networks: [app-network]
    depends_on: [frontend, backend]

networks:
  app-network:
    driver: bridge

volumes:
  mongo_data:
```

---

## Flujo de Datos - Solicitud de Adopción

```
1. Usuario ve animal en /animals/:id
2. Click "Solicitar adopción"
3. Si no está auth → Modal login/register
4. Formulario con: nombre, email, teléfono, mensaje
5. Frontend → POST /api/adoptions/requests
6. Backend:
   a. Validar datos con Pydantic
   b. Verificar animal existe y está available
   c. Crear adoption_request en MongoDB
   d. Enviar email a protectora (via Zoho/smtp)
   e. Notificar via WebSocket (opcional)
7. Frontend muestra confirmación
8. Entity ve request en /entity/requests
9. Entity puede chatear, cambiar estado, añadir notas
10. Usuario ve actualizaciones en /myrequests
```

---

## SEO y Rendimiento

### Frontend
- SSR con React Server Components (Vite plugin)
- Meta tags dinámicas por página
- Open Graph para redes sociales
- Sitemap.xml automático
- robots.txt configurado
- Lazy loading de imágenes
- Image optimization con Sharp
- Service Worker para PWA
- Core Web Vitals optimizados

### Backend
- Rate limiting global
- Cache de queries frecuentes en Redis
- Compresión gzip
- Pagination con cursor para lists grandes
- Índices en MongoDB para queries comunes

---

## Agentes IA (Services)

### Scraper Agent
- Busca protectoras en fuentes públicas
- Extrae datos: nombre, ubicación, animales, contacto
- Normaliza y guarda en MongoDB
- Detecta cambios en protectoras existentes

### SEO Agent
- Analiza contenido de protectora/animal
- Sugiere mejoras de keywords
- Genera descriptions optimizadas
- Monitorea posiciones en Google

### Social Agent
- Genera posts para Facebook/Instagram
- Publica automáticamente (con approval)
- Responde a comentarios básicos
- Genera newsletter content

### Email Marketing Agent
- Segmenta usuarios por interés
- Genera campañas personalizadas
- Automation de follow-ups

---

## Próximos Pasos (Implementation Order)

1. **Fase 1: Core MVP**
   - Backend FastAPI con auth, animals, entities
   - Frontend React con pages principales
   - Docker setup básico

2. **Fase 2: Adoptions**
   - Sistema de solicitudes
   - Chat básico
   - Dashboard entidad

3. **Fase 3: Social**
   - Favoritos
   - Donaciones
   - Notificaciones

4. **Fase 4: Agentes**
   - Scraper
   - SEO
   - Social media

---

## Features Completas del Sistema

### Frontend Features

| Feature | Descripción | Prioridad |
|---------|-------------|-----------|
| **PWA** | Service worker, manifest.json, install banner, offline support | Alta |
| **i18n** | Español (default) + Inglés, react-i18next, locale files completos | Alta |
| **Google Maps** | Maps API para mostrar protectoras/animales, Places API para autocompletado direcciones | Alta |
| **Marker Clustering** | Google Maps MarkerClusterer para agrupar markers en áreas densas | Media |
| **Stripe SDK** | Botón de donación con Stripe Checkout | Alta |
| **PayPal SDK** | Botón de donación con PayPal | Alta |
| **Chat en solicitudes** | Conversación embebida entre adoptante y protectora dentro de cada solicitud | Alta |
| **reCAPTCHA** | Google reCAPTCHA v2/v3 en formularios públicos (registro, login, solicitud) | Alta |
| **Form persistence** | localStorage para no perder datos de formularios (nuevo animal, registro) | Media |
| **Phone input** | react-phone-number-input con validación internacional (libphonenumber-js) | Alta |
| **Drag & drop imágenes** | react-dropzone + react-sortablejs para subir y reordenar galería | Alta |
| **Toast notifications** | Feedback visual para acciones del usuario | Alta |
| **Lazy loading** | Carga diferida de imágenes y componentes | Media |
| **SSR** | Server-side rendering donde sea necesario para SEO | Media |

### Backend Features

| Feature | Descripción | Prioridad |
|---------|-------------|-----------|
| **Zoho Mail API** | Envío de emails transactional via OAuth2 | Alta |
| **JWT refresh rotation** | Access token (15min) + Refresh token (7 días) con rotación automática | Alta |
| **bcrypt** | Hash de passwords con cost=12 | Alta |
| **reCAPTCHA verification** | Middleware para verificar tokens en registro y password reset | Alta |
| **XSS sanitization** | Sanitización de todos los inputs con xss library | Alta |
| **Profanity filter** | Filtro de palabras ofensivas (español) | Media |
| **GeoJSON 2dsphere** | Índices geoespaciales en MongoDB para búsqueda por ubicación | Alta |
| **Sharp optimization** | Imágenes convertidas a WebP, max 1920px, 80% calidad, auto-rotación EXIF | Alta |
| **adopted_at auto-set** | Pre-save middleware que setea timestamp cuando animal pasa a "adopted" | Alta |
| **Request assignment** | Asignar solicitudes de adopción a miembros del equipo de la protectora | Alta |
| **Internal notes** | Notas internas en solicitudes (solo visibles para la protectora) | Alta |
| **Chat messages** | Conversación entre adoptante y protectora embebida en la solicitud | Alta |
| **Timeline tracking** | Historial de cambios de estado en solicitudes | Media |
| **Time series analytics** | Dashboard con datos temporales (últimos 30 días) | Media |
| **Top animals ranking** | Ranking de animales por vistas o número de solicitudes | Media |
| **Password reset rotation** | Previous tokens marcados como "used" para evitar reuse | Alta |
| **Unique slug generation** | Slugify con sufijos numéricos cuando hay duplicados | Alta |
| **Rate limiting** | Límite de intentos en endpoints de auth (10/15min) | Alta |
| **Verification tokens** | Tokens de verificación de cuenta con TTL (24h) | Alta |

---

## Catálogo de Modelo de Datos (Actualizado)

### species (Especies)
```json
{
  "_id": "ObjectId",
  "key": "string (unique slug: dog, cat, rabbit...)",
  "name_es": "string",
  "name_en": "string",
  "active": "boolean",
  "parent": "ObjectId | null",
  "createdAt": "datetime",
  "updatedAt": "datetime"
}
```

### breeds (Razas)
```json
{
  "_id": "ObjectId",
  "species_id": "ObjectId (ref: species)",
  "slug": "string",
  "name_es": "string",
  "name_en": "string",
  "active": "boolean",
  "createdAt": "datetime",
  "updatedAt": "datetime"
}
```

### sizes (Tamaños)
```json
{
  "_id": "ObjectId",
  "slug": "string (unique: small, medium, large, giant)",
  "name_es": "string",
  "name_en": "string",
  "min_weight_kg": "number",
  "max_weight_kg": "number",
  "active": "boolean",
  "createdAt": "datetime",
  "updatedAt": "datetime"
}
```

### age_categories (Categorías de edad)
```json
{
  "_id": "ObjectId",
  "slug": "string",
  "name_es": "string",
  "name_en": "string",
  "min_years": "number",
  "max_years": "number",
  "species_id": "ObjectId | null (null = global)",
  "active": "boolean",
  "createdAt": "datetime",
  "updatedAt": "datetime"
}
```

### password_reset_tokens
```json
{
  "_id": "ObjectId",
  "accountModel": "User | Entity",
  "account": "ObjectId",
  "tokenHash": "string (SHA-256)",
  "used": "boolean",
  "expiresAt": "datetime (TTL index)",
  "createdAt": "datetime"
}
```

---

## Estados del Sistema

### Animal Status (STATUS enum)
```
DRAFT = 0        - Borrador, no visible públicamente
AVAILABLE = 1    - Visible y disponible para adopción
RESERVED = 2     - Reservado, en proceso de adopción
ADOPTED = 3      - Ya adoptado, archivado
MEDICAL = 4      - Necesita tratamiento médico
```

### Adoption Request Status
```
new          - Nueva solicitud
viewed       - Vista por la protectora
in_progress  - En proceso
attended     - Atendida/respondida
rejected     - Rechazada
archived     - Archivada
closed       - Cerrada
```

---

## API Endpoints Detallados (Completos)

### /auth
```
POST   /auth/register          - Registro usuario (con reCAPTCHA)
POST   /auth/login             - Login unificado (User o Entity)
POST   /auth/logout            - Logout
POST   /auth/refresh           - Refrescar tokens (con rotación)
POST   /auth/forgot-password   - Solicitar reset password
POST   /auth/reset-password    - Reset password con token
GET    /auth/me                - Usuario actual
```

### /users
```
GET    /users/me               - Mi perfil
PUT    /users/me               - Actualizar perfil
POST   /users/me/avatar        - Subir avatar
GET    /users/me/overview      - Stats del usuario (favoritos, solicitudes)
POST   /users/resend-verification - Reenviar email de verificación
```

### /entities
```
POST   /entities/register       - Registro entidade (con reCAPTCHA)
POST   /entities/login         - Login de entidade
PUT    /entities/:id           - Atualizar entidade
GET    /entities               - Listar entidades (filtros: active, province, city)
GET    /entities/:id           - Detalhe par ID
GET    /entities/slug/:slug    - Detalhe par slug
GET    /entities/:id/animals   - Animais de uma entidade
POST   /entities/resend-verification - Reenviar verificación
```

### /animals
```
POST   /animals                - Criar animal (auth entity, multer)
GET    /animals                - Listar animais (filtros completos)
GET    /animals/by-area        - Listar por área geográfica
GET    /animals/:id            - Detalhe de animal
PUT    /animals/:id            - Editar animal (multer)
DELETE /animals/:id            - Eliminar animal
```

### /adoptions
```
POST   /adoptions/requests          - Criar solicitud (público, reCAPTCHA optional)
GET    /adoptions/myrequests       - Mis solicitudes (auth user)
GET    /adoptions/requests          - Listar solicitudes (auth entity)
GET    /adoptions/requests/:id      - Detalhe de solicitud
PATCH  /adoptions/requests/:id/status  - Mudar estado
PATCH  /adoptions/requests/:id/assign - Asignar a usuario
GET    /adoptions/requests/:id/notes    - Listar notas internas
POST   /adoptions/requests/:id/notes     - Añadir nota interna
PATCH  /adoptions/requests/:id/notes/:noteId - Editar nota
DELETE /adoptions/requests/:id/notes/:noteId - Eliminar nota
GET    /adoptions/requests/:id/messages   - Listar mensajes (chat)
POST   /adoptions/requests/:id/messages   - Enviar mensaje
DELETE /adoptions/requests/:id/messages/:messageId - Eliminar mensaje
GET    /adoptions/requests/check/:petId  - Verificar si ya solicitó
```

### /favorites
```
GET    /favorites               - Mis favoritos
POST   /favorites/:animalId    - Añadir a favoritos
DELETE /favorites/:animalId    - Quitar de favoritos
POST   /favorites/:animalId/toggle - Toggle favorito
```

### /dashboard (Entity)
```
GET    /dashboard/stats              - Resumen de estatísticas
GET    /dashboard/recent-requests   - Solicitudes recientes
GET    /dashboard/top-animals        - Animales más vistos/solicitados
```

### /species, /breeds, /sizes, /ages
```
GET    /             - Listar todos
POST   /             - Criar (admin)
PUT    /:id          - Editar (admin)
DELETE /:id          - Eliminar (admin)
```

### /stats
```
GET    /stats/summary    - Resumen global (adoptados, nuevos, esperando, protectoras)
```

### /donations
```
POST   /donations/register   - Registrar donación (webhook)
GET    /donations/:shelterId - Donaciones de uma protectora
```

---

## Estructura de Archivos (Frontend)

```
src/
├── api/
│   ├── client.ts           # Fetch con interceptores
│   ├── authFetch.ts        # Fetch con JWT auto-refresh
│   └── endpoints/          # Endpoints por domínio
├── components/
│   ├── common/             # Button, Input, Modal, Card, etc.
│   ├── forms/              # Formularios reutilizables
│   ├── layout/             # Navbar, Sidebar, Footer
│   ├── animals/            # AnimalCard, AnimalGallery, etc.
│   ├── adoption/           # RequestForm, ChatBox, etc.
│   └── maps/              # MapView, MarkerCluster, etc.
├── pages/
│   ├── public/             # Home, Animals, AnimalDetail, Shelters
│   ├── auth/               # Login, Register, PasswordReset
│   ├── user/               # Favorites, MyRequests, Profile
│   └── entity/             # Dashboard, Animals, Requests, Settings
├── store/
│   ├── authSlice.ts        # Estado de autenticación
│   ├── languageSlice.ts    # Idioma selecionado
│   └── toastSlice.ts       # Notificações
├── hooks/
│   ├── useAuth.ts          # Hook de autenticación
│   ├── useApi.ts           # Hook para chamadas API
│   └── useFormPersistence.ts # localStorage para formularios
├── i18n/
│   ├── es.json             # Traducciones español
│   └── en.json             # Traducciones inglés
├── utils/
│   ├── validators.ts       # Yup schemas
│   └── formatters.ts       # Formatadores
└── types/
    └── api.ts              # Tipos TypeScript para API
```

---

## Antipatrones a Evitar

- ❌ No usar cookies locales para auth (usar HTTPOnly cookies)
- ❌ No guardar passwords en texto plano
- ❌ No exponer IDs internos en URLs públicas
- ❌ No hacer queries N+1 en MongoDB
- ❌ No subir imágenes sin optimización
- ❌ No ignorar rate limiting
- ❌ No hacer deploy sin HTTPS
- ❌ No hacer logout sin invalidar refresh tokens
