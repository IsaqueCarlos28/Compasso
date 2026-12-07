#!/usr/bin/env node
/**
 * Guarda anti-mojibake (QA-03).
 *
 * Detecta o padrão de corrupção em que um caractere acentuado do português foi
 * substituído por "?" (ex.: "n?o", "contrata??o", "cobran?a", "j?", "rodap?").
 *
 * A checagem é calibrada para não gerar falsos positivos com construções
 * legítimas de código:
 *  - optional chaining / chamada / índice: `x?.y`, `x?.[k]`, `fn?.(a)`
 *  - nullish coalescing: `a ?? b`
 *  - ternários com espaço: `cond ? a : b`
 *  - query strings conhecidas: `resumo?mes=`, `alunos?page=`, etc.
 *
 * Escopo: `frontend/src` e `backend/src/main/java` (mesmo escopo do QA-03).
 * Sai com código 1 se encontrar qualquer ocorrência.
 */
import { readdirSync, readFileSync } from 'node:fs'
import { dirname, extname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const frontendDir = resolve(here, '..')
const repoRoot = resolve(frontendDir, '..')

const ROOTS = [join(frontendDir, 'src'), join(repoRoot, 'backend', 'src', 'main', 'java')]
const EXTS = new Set(['.ts', '.tsx', '.java', '.css'])

// tokens de query string legítimos que contêm "?" entre letras
const URL_TOKENS = /(resumo\?mes|aulas\?inicio|alunos\?page|email\?token|senha\?token)/g
// optional chaining / chamada / índice
const OPTIONAL_CHAIN = /[A-Za-zÀ-ÿ_$)\]?]\?[.[(]/g

const SINGLE = /[A-Za-zÀ-ÿ]\?[A-Za-zÀ-ÿ]/
const DOUBLE = /[A-Za-zÀ-ÿ]\?\?[A-Za-zÀ-ÿ]/
const ENDING = /(?<![A-Za-zÀ-ÿ?])(est|at|h|pr)\?(?=[\s,.;:)])/

function* walk(dir) {
  let entries
  try {
    entries = readdirSync(dir, { withFileTypes: true })
  } catch {
    return
  }
  for (const entry of entries) {
    const full = join(dir, entry.name)
    if (entry.isDirectory()) {
      if (entry.name === 'node_modules' || entry.name === 'dist' || entry.name === 'target') continue
      yield* walk(full)
    } else if (EXTS.has(extname(entry.name))) {
      yield full
    }
  }
}

const violations = []
for (const root of ROOTS) {
  for (const file of walk(root)) {
    const lines = readFileSync(file, 'utf8').split(/\r?\n/)
    lines.forEach((line, index) => {
      const scan = line.replace(URL_TOKENS, '').replace(OPTIONAL_CHAIN, '')
      if (SINGLE.test(scan) || DOUBLE.test(scan) || ENDING.test(line)) {
        violations.push(`${file}:${index + 1}: ${line.trim()}`)
      }
    })
  }
}

if (violations.length > 0) {
  console.error(`[check-mojibake] ${violations.length} possível(is) mojibake encontrado(s):`)
  for (const item of violations) console.error('  ' + item)
  process.exit(1)
}

console.log('[check-mojibake] OK — nenhum mojibake detectado em frontend/src e backend/src/main/java.')
