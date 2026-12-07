# Instrucciones del proyecto

## Memoria del proyecto

### Producto y estado actual

- Aplicacion estatica en espanol para repartir inventario de hielo de operaciones de EVE Online.
- La funcionalidad principal esta en `index.html`, `js/app.js` y `css/styles.css`.
- No existe `package.json`; no agregar Node.js ni dependencias para cambios estaticos salvo que el usuario lo pida.
- La interfaz oficial es dark mode, estilo CRT/pixel terminal, con identidad de `Deepwell Resource Group`.
- Las propuestas visuales anteriores ya no son oficiales; no recrearlas ni agregarlas.

### Reglas de producto implementadas

- Pesos oficiales: Minero 1, Vigilante 0.4, Combate (ratas) 0.6, Combate (PvP) 0.9, Recolector / Miasmos 0.4, Porpoise 1.2, Porpoise (Core II) 1.35, Orca 2, Orca (Industrial Core) 2.5, Rorqual 3, Rorqual (Industrial Core) 3.75.
- Operacion con titulo libre, fecha global y hora inicial en formato 24 h.
- Los pilotos iniciales se activan juntos; los posteriores se activan manualmente con HH:MM:SS.
- El sistema determina automaticamente Dia 1 o Dia 2 para cada piloto.
- Se muestran hora local del PC y hora EVE/UTC; la hora EVE es informativa.
- El inicio del piloto es angosto y muestra `Dia X` debajo. No cambiar su alineacion sin revisar la tabla completa.

### Decisiones visuales sensibles

- Inputs y selects generales miden 38px de alto.
- Funcion usa un unico chevron hacia abajo personalizado.
- Horas, minutos y Factor usan controles arriba/abajo propios; horas/minutos avanzan de 1 en 1 y Factor de 0.05 en 0.05.
- El foco global es una iluminacion dorada tipo neon, sin contorno solido.
- Horas, Minutos y Factor tienen columnas compactas de 84px.
- La tabla de pilotos conserva separacion inferior de 6px mediante `padding-bottom: 18px`; la linea divisoria debe mantenerse visible y el espacio debe quedar transparente.
- El CSS de `Dia X` esta aislado con `#pilots .time-cell` y `#pilots .day-badge`.
- El cubito pixel art oficial esta en `assets/ice-cube-favicon.png`; se usa como favicon y al final del titulo principal.
- Las fuentes `Chakra Petch` y `DM Mono` estan autoalojadas en `assets/fonts/`; no volver a agregar imports de Google Fonts.

### Panel de inventario

- El bloque `Importar inventario desde EVE / Janice` usa `.inventory-import` y tiene espaciado propio.
- La compactacion de la tabla inferior esta limitada a `.inventory > .scroll table`; no aplicar esas reglas a la tabla de pilotos.
- La tabla de inventario prioriza `Tipo de hielo` y compacta unidades/precios sin cambiar la funcionalidad.

### Despliegue

- GitHub Pages se publica con `.github/workflows/deploy-pages.yml` en cada push a `main`.
- El workflow despliega solamente `index.html`, `css/` y `js/` mediante las acciones oficiales de Pages.
- No publicar `.agents`, `.impeccable` ni `docs`.

### Verificacion habitual

- JavaScript: `node --check js\\app.js`.
- Revision visual: `.agents\\skills\\impeccable\\scripts\\impeccable.cmd shot index.html`.
- Antes de entregar cambios visuales, ejecutar el detector de Impeccable y revisar escritorio/movil.

## Node.js y dependencias

- Usa `pnpm` para toda tarea relacionada con Node.js.
- Instala dependencias con `pnpm install` o `pnpm add`.
- Ejecuta scripts con `pnpm run <script>` o `pnpm exec <comando>`.
- No uses `npm`, `yarn` ni `npx`, salvo que el usuario lo solicite explícitamente.
- Antes de añadir dependencias, comprueba si existe un `package.json` y respeta el gestor indicado por `packageManager` si está presente; en este proyecto la preferencia es siempre `pnpm`.
