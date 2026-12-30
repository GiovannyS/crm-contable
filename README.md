# ContaDesk — CRM Contable (MVP Fase 1)

Gestor operativo para despachos contables en React + Vite + TypeScript + Tailwind CSS v4. Abre directamente en el panel principal con persistencia local (`localStorage`) y respaldo/restauración en JSON.

## Módulos incluidos
- **Dashboard:** tarjetas resumen, lista de próximos vencimientos con semáforo visual (verde / amarillo / rojo) y cobranza pendiente.
- **Directorio de Clientes:** búsqueda por razón social o RIF, filtros por estatus (`Activo`, `En pausa`, `Inactivo`), enlaces a WhatsApp/correo y CRUD completo.
- **Expediente del Cliente:** pestañas de **Obligaciones Fiscales**, **Bóveda de Accesos** (contraseñas ocultas con botón ver/copiar) y **Control de Honorarios**.
- **Respaldo local:** botones **Exportar Respaldo (JSON)** e **Importar Respaldo (JSON)** en la barra superior.

> **Nota de privacidad:** En esta Fase 1 los datos se guardan exclusivamente en el `localStorage` de cada navegador (con 2 clientes ficticios precargados solo la primera vez que se abre la app).

## Ejecutar en local

```bash
bun install
bun run dev
```

Compilar para producción y servir el build estático:

```bash
bun run typecheck
bun run build
npm start
```

## Migración futura a API / Backend

La capa de acceso a datos está desacoplada mediante el patrón **Repository**:
- Contrato: `src/services/repositories/interfaces.ts` (`IDataRepository`).
- Implementación actual: `src/services/repositories/localStorageRepository.ts`.
- Punto único de cambio: `src/services/repositories/index.ts`.

Para conectar un backend REST/GraphQL, crea una clase que implemente `IDataRepository` y reemplaza la instancia exportada en `src/services/repositories/index.ts`.

## Actualizar GitHub Pages

La rama `gh-pages` contiene el resultado compilado de `dist/` junto con `.nojekyll` (`vite.config.ts` usa `base: './'` para rutas relativas):

```bash
bun run build
git checkout gh-pages
rm -rf assets index.html .nojekyll
cp -r dist/. .
touch .nojekyll
git add -A && git commit -m "deploy: actualizar GitHub Pages"
git push origin gh-pages
git checkout main
```
