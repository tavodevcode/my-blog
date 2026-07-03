# Remediación: sacar el secret LOCAL de Supabase del código trackeado

**Estado: BLOCKED** — los cambios de código están hechos y verificados como
correctos, pero `./init.sh --full` falla en `test:int` por un **typo en el
`.env` (untracked)** que NO puedo editar (fuera de alcance).

## Diagnóstico del bloqueo (una frase)
El `.env` tiene `SEED_USER_PASSWORD=gusblg-dev-2026` (le falta la "o": debería
ser `gusblog-dev-2026`, que es lo que usa `supabase/seed.sql`), así que los
sign-ins de los 6 usuarios del seed fallan con "Invalid login credentials".

### Por qué esto no salía antes
El código tenía un fallback `SEED_USER_PASSWORD = process.env... ?? 'gusblog-dev-2026'`.
Antes de este cambio, el runner de integración NO cargaba `.env`, así que
`process.env.SEED_USER_PASSWORD` era `undefined` y **ganaba el fallback correcto**.
Al empezar a cargar `.env` (requisito de la tarea para el secret), el runner ahora
ve el valor typo'd del `.env` y ese gana. `process.loadEnvFile` NO sobreescribe
vars ya presentes en el entorno, pero como la shell no exporta `SEED_USER_PASSWORD`
durante `./init.sh`, el valor del `.env` es el único y entra con su typo.

### Prueba de que el CÓDIGO es correcto (no es mi cambio lo que rompe)
Corriendo el suite int con el password correcto inyectado por la shell (sin tocar
`.env`), pasa entero:
```
Test Files  38 passed (38)
      Tests  182 passed (182)
```
(comando: exportando SUPABASE_SECRET_KEY/URL/PUB desde .env y
SEED_USER_PASSWORD="gusblog-dev-2026")

### Qué necesita el usuario/leader para desbloquear
Corregir el typo en el `.env` (untracked) del worktree:
`SEED_USER_PASSWORD=gusblg-dev-2026` → `SEED_USER_PASSWORD=gusblog-dev-2026`.
No requiere reseed. Tras eso, `./init.sh --full` debería quedar verde.
(No lo edito yo: la tarea prohíbe tocar `.env` y `.env.example`.)

## Archivos tocados (cambios de código, ya aplicados)

### 1. `.gitignore`
Añadida la línea `.env` bajo `# env` (antes solo `.env.local` y `.env*.local`).
Verificación: `git check-ignore .env` imprime `.env` (exit 0).

### 2. `src/lib/supabase/int-test-helpers.ts`
- Eliminado el literal `REDACTED_LOCAL_SUPABASE_SECRET`.
- Nuevo helper `requireEnv(name)` que lanza un error accionable si la var falta:
  `Falta la variable de entorno SUPABASE_SECRET_KEY. Defínela en .env — corre
  \`pnpm exec supabase start\` para obtener las claves del stack local.`
- `SUPABASE_SECRET_KEY = requireEnv('SUPABASE_SECRET_KEY')` (solo del entorno,
  sin fallback con secret).
- Se mantienen exportados `SUPABASE_SECRET_KEY`, `SEED_USER_PASSWORD`,
  `SEED_USER_EMAILS`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_URL` con la misma
  forma pública. `SEED_USER_PASSWORD` conserva su fallback demo (`gusblog-dev-2026`),
  que NO es un secret y no bloquea el push.
- No queda NINGÚN string que empiece por `sb_secret_` en `src/`.

### 3. `vitest.int.config.ts`
Carga `.env` antes de definir la config, para que los `*.int.test.ts` vean
`SUPABASE_SECRET_KEY` (y las demás) desde `.env`:
```ts
import process from 'node:process'
...
try {
  process.loadEnvFile(path.resolve(__dirname, '.env'))
} catch {
  // .env ausente: los tests fallarán con el mensaje accionable del helper.
}
```
Sin deps nuevas (`process.loadEnvFile` es de Node ≥20.6; aquí Node v24.13.1).
Resuelve la ruta con `__dirname` para funcionar desde la raíz del worktree.

## Fuera de alcance (no tocado)
- `src/lib/supabase/config.ts` (publishable key): intacto.
- Seed password en specs e2e: intacta.
- `.env` y `.env.example`: intactos.

## Verificaciones obligatorias

### git grep del secret (debe ir vacío) — OK
```
$ git grep -n 'REDACTED_LOCAL_SUPABASE_SECRET'
(vacío, exit 1)

$ git grep -n 'sb_secret_' -- src/
(vacío, exit 1)  # ningún prefijo sb_secret_ en el árbol
```

### git check-ignore .env — OK
```
$ git check-ignore .env
.env
(exit 0)
```

### supabase status — OK
```
$ pnpm exec supabase status  ->  UP
```

### ./init.sh --full — FALLA en test:int (por el typo del .env, NO por el código)
```
── 10. [full] Tests de integración ─────────────────────
 Test Files  4 failed | 34 passed (38)
      Tests  7 failed | 164 passed | 11 skipped (182)
 FAIL  ...middleware.int.test.ts > ... > refresca una sesión caducada ...
 Error: Sign-in de sara.lowe@gusblog.dev falló: Invalid login credentials
```
Los 7 fallos son todos "Invalid login credentials" de usuarios del seed: el
admin client (secret key) SÍ funciona (creación de usuarios OK), lo que confirma
que la carga de `.env` para `SUPABASE_SECRET_KEY` funciona; lo único roto es el
password del seed por el typo en `.env`.

## Decisión
Per reglas duras del implementer: fallo por dato en archivo fuera de mi alcance
(`.env`) → NO improviso workaround (no re-introduzco un fallback de password para
enmascarar el typo, ni toco `.env`). Paro y reporto BLOCKED. El fix es una letra
en el `.env` del worktree.
