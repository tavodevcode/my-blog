#!/usr/bin/env bash
# init.sh — Verificación e inicialización del entorno (gusblog)
#
# Este script lo ejecuta el agente al COMENZAR una sesión y antes de
# declarar cualquier tarea como `done`. Si falla, la sesión no debe avanzar.
#
# Modos:
#   ./init.sh          rápido (~30-60s): entorno, arnés, lint, typecheck, unit
#   ./init.sh --full   + supabase status, test:int, build, e2e (requiere Docker)
#
# Salida esperada: códigos de salida claros y bloques marcados con [OK]/[FAIL].

set -u
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[0;33m'
NC='\033[0m'

ok()    { printf "${GREEN}[OK]${NC}    %s\n" "$1"; }
warn()  { printf "${YELLOW}[WARN]${NC}  %s\n" "$1"; }
fail()  { printf "${RED}[FAIL]${NC}  %s\n" "$1"; }

EXIT_CODE=0
FULL=0
if [ "${1:-}" = "--full" ]; then FULL=1; fi

echo "── 1. Verificando entorno ─────────────────────────────"

if ! command -v node >/dev/null 2>&1; then
  fail "node no está instalado"
  exit 1
fi
NODE_MAJOR=$(node -p 'process.versions.node.split(".")[0]')
if [ "$NODE_MAJOR" -lt 20 ]; then
  fail "Se requiere Node >= 20 (actual: $(node --version))"
  exit 1
fi
ok "node -> $(node --version)"

if ! command -v pnpm >/dev/null 2>&1; then
  fail "pnpm no está instalado (npm y yarn están prohibidos en este repo)"
  exit 1
fi
ok "pnpm -> $(pnpm --version)"

if [ ! -d "node_modules" ]; then
  fail "Falta node_modules/ — ejecuta: pnpm install"
  exit 1
fi
ok "node_modules presente"

echo ""
echo "── 2. Política de package manager ──────────────────────"

if [ ! -f "pnpm-lock.yaml" ]; then
  fail "Falta pnpm-lock.yaml (el único lockfile permitido)"
  EXIT_CODE=1
else
  ok "pnpm-lock.yaml presente"
fi
for badlock in package-lock.json yarn.lock; do
  if [ -f "$badlock" ]; then
    fail "Lockfile prohibido: $badlock (solo se permite pnpm). Bórralo y usa pnpm."
    EXIT_CODE=1
  fi
done
[ ! -f package-lock.json ] && [ ! -f yarn.lock ] && ok "Sin lockfiles de npm/yarn"

echo ""
echo "── 3. Verificando archivos base del arnés ──────────────"

for f in AGENTS.md feature_list.json progress/current.md docs/architecture.md docs/conventions.md docs/verification.md docs/design-map.md CHECKPOINTS.md my-blog.ui.lib.pen supabase/config.toml .husky/pre-commit; do
  if [ ! -f "$f" ]; then
    fail "Falta archivo base: $f"
    EXIT_CODE=1
  else
    ok "Existe $f"
  fi
done

echo ""
echo "── 4. Validando feature_list.json ──────────────────────"

node -e '
const data = JSON.parse(require("fs").readFileSync("feature_list.json", "utf8"))
const valid = new Set(data.rules.valid_status)
const inProgress = data.features.filter(f => f.status === "in_progress")
if (inProgress.length > 1) {
  console.log(`[FAIL]  Hay ${inProgress.length} features en in_progress (máximo 1)`)
  process.exit(1)
}
for (const f of data.features) {
  if (!valid.has(f.status)) {
    console.log(`[FAIL]  Estado inválido en feature ${f.id}: ${f.status}`)
    process.exit(1)
  }
}
console.log(`[OK]    feature_list.json válido (${data.features.length} features, ${inProgress.length} in_progress)`)
' || EXIT_CODE=1

echo ""
echo "── 5. Tokens: sin hex fuera de globals.css ─────────────"

HEX_VIOLATIONS=$(grep -rEn '#[0-9a-fA-F]{3,8}\b' src/ --include='*.ts' --include='*.tsx' --include='*.css' 2>/dev/null | grep -v 'src/app/globals.css' || true)
if [ -n "$HEX_VIOLATIONS" ]; then
  fail "Literales hex de color fuera de src/app/globals.css:"
  echo "$HEX_VIOLATIONS"
  EXIT_CODE=1
else
  ok "Cero literales hex fuera de globals.css"
fi

echo ""
echo "── 6. Lint (neostandard) ───────────────────────────────"

if pnpm run -s lint >/tmp/gusblog_lint.log 2>&1; then
  ok "pnpm lint limpio"
else
  fail "Lint con errores (tail de /tmp/gusblog_lint.log):"
  tail -15 /tmp/gusblog_lint.log
  EXIT_CODE=1
fi

echo ""
echo "── 7. Typecheck (tsc --noEmit) ─────────────────────────"

if pnpm run -s typecheck >/tmp/gusblog_tsc.log 2>&1; then
  ok "Typecheck limpio"
else
  fail "Errores de tipos (tail de /tmp/gusblog_tsc.log):"
  tail -15 /tmp/gusblog_tsc.log
  EXIT_CODE=1
fi

echo ""
echo "── 8. Tests unitarios (vitest) ─────────────────────────"

if pnpm run -s test:unit >/tmp/gusblog_unit.log 2>&1; then
  ok "Tests unitarios verdes"
  grep -E 'Test Files|Tests ' /tmp/gusblog_unit.log | head -2
else
  fail "Hay tests rotos (tail de /tmp/gusblog_unit.log):"
  tail -15 /tmp/gusblog_unit.log
  EXIT_CODE=1
fi

if [ "$FULL" -eq 1 ]; then
  echo ""
  echo "── 9. [full] Supabase local ────────────────────────────"

  if pnpm exec supabase status >/dev/null 2>&1; then
    ok "Supabase local arriba"
  else
    fail "Supabase local no responde — ejecuta: pnpm exec supabase start (requiere Docker)"
    EXIT_CODE=1
  fi

  echo ""
  echo "── 10. [full] Tests de integración ─────────────────────"

  if [ $EXIT_CODE -eq 0 ] && pnpm run -s test:int >/tmp/gusblog_int.log 2>&1; then
    ok "Tests de integración verdes"
  elif [ $EXIT_CODE -ne 0 ]; then
    warn "Saltado (errores previos)"
  else
    fail "Integración rota (tail de /tmp/gusblog_int.log):"
    tail -15 /tmp/gusblog_int.log
    EXIT_CODE=1
  fi

  echo ""
  echo "── 11. [full] Build de producción ──────────────────────"

  if [ $EXIT_CODE -eq 0 ] && pnpm run -s build >/tmp/gusblog_build.log 2>&1; then
    ok "Build de producción OK"
  elif [ $EXIT_CODE -ne 0 ]; then
    warn "Saltado (errores previos)"
  else
    fail "Build rota (tail de /tmp/gusblog_build.log):"
    tail -15 /tmp/gusblog_build.log
    EXIT_CODE=1
  fi

  echo ""
  echo "── 12. [full] E2E (playwright) ─────────────────────────"

  if [ $EXIT_CODE -eq 0 ] && pnpm run -s e2e >/tmp/gusblog_e2e.log 2>&1; then
    ok "E2E verdes"
  elif [ $EXIT_CODE -ne 0 ]; then
    warn "Saltado (errores previos)"
  else
    fail "E2E rotos (tail de /tmp/gusblog_e2e.log):"
    tail -15 /tmp/gusblog_e2e.log
    EXIT_CODE=1
  fi
fi

echo ""
echo "── Resumen ─────────────────────────────────────────────"

if [ $EXIT_CODE -eq 0 ]; then
  ok "Entorno listo. Puedes empezar a trabajar."
else
  fail "Entorno NO está listo. Resuelve los errores antes de avanzar."
fi

exit $EXIT_CODE
