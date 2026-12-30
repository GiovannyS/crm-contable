# ContaDesk — CRM Contable

Gestor operativo para despachos contables en React + Vite + TypeScript + Tailwind CSS v4. Permite compartir una base de datos unificada entre varios usuarios usando un **repositorio privado de GitHub** (`GiovannyS/crm-contable-data`) con cifrado opcional **AES-256-GCM**, sin necesidad de backend propio.

## Módulos incluidos
- **Conexión compartida:** enlace a `data/db.json` en un repositorio privado de GitHub (sincronización automática cada 45 s, resolución de conflictos `409` y botón manual *Sincronizar*), más modo local opcional.
- **Dashboard:** tarjetas resumen, lista de próximos vencimientos con semáforo visual (verde / amarillo / rojo) y cobranza pendiente.
- **Directorio de Clientes:** búsqueda por razón social o RIF, filtros por estatus (`Activo`, `En pausa`, `Inactivo`), enlaces a WhatsApp/correo y CRUD completo.
- **Expediente del Cliente:** pestañas de **Obligaciones Fiscales**, **Bóveda de Accesos** (contraseñas ocultas con botón ver/copiar) y **Control de Honorarios**.
- **Respaldo local:** botones **Exportar** e **Importar** respaldo JSON en la barra superior.

## Cómo generar el token (Fine-Grained PAT)
1. En GitHub, ve a **Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token**.
2. En **Repository access**, elige **Only select repositories** y selecciona `crm-contable-data`.
3. En **Repository permissions → Contents**, selecciona **Read and write**.
4. Genera el token y pégalo la primera vez que se abra ContaDesk en cada navegador. *(Opcional: define una misma clave de cifrado AES-256-GCM entre las usuarias).*

## Ejecutar en local

```bash
bun install
bun run dev
```

Compilar y servir build de producción:

```bash
bun run typecheck
bun run build
npm start
```

## Arquitectura de datos

La capa de acceso a datos implementa `IDataRepository` (`src/services/repositories/interfaces.ts`):
- `src/services/repositories/githubRepository.ts` — sincronización contra la API de GitHub con cola de escrituras y cifrado AES-256-GCM (`src/utils/crypto.ts`).
- `src/services/repositories/localStorageRepository.ts` — modo local en el navegador.
- `src/services/repositories/index.ts` — fábrica `createDataRepository(config)`.

## Actualizar GitHub Pages

La rama `gh-pages` contiene el resultado compilado de `dist/` junto con `.nojekyll` (`vite.config.ts` usa `base: './'`):

```bash
bun run build
git checkout gh-pages
rm -rf assets index.html .nojekyll
cp -r dist/. .
touch .nojekyll
git add assets index.html .nojekyll && git commit -m "deploy: actualizar GitHub Pages"
git push origin gh-pages
git checkout main
```
