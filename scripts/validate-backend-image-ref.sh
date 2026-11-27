#!/usr/bin/env bash
set -euo pipefail

# Valida referências de imagem Backend para Compose.
# BACKEND_IMAGE_DIGEST é obrigatório: sha256:<64 hex minúsculos>.
# BACKEND_IMAGE_TAG, se definido, deve ser sha-<40 hex minúsculos>.

validate_sha_tag() {
  local val="$1"
  if [[ ! "$val" =~ ^sha-[0-9a-f]{40}$ ]]; then
    echo "ERROR: BACKEND_IMAGE_TAG inválido: '$val'." >&2
    echo "Esperado: sha-<40 caracteres hexadecimais minúsculos>, ex.: sha-0123456789abcdef0123456789abcdef01234567" >&2
    return 1
  fi
}

validate_digest() {
  local val="$1"
  if [[ ! "$val" =~ ^sha256:[0-9a-f]{64}$ ]]; then
    echo "ERROR: BACKEND_IMAGE_DIGEST inválido: '$val'." >&2
    echo "Esperado: sha256:<64 caracteres hexadecimais minúsculos>" >&2
    return 1
  fi
}

if [[ -n "${BACKEND_IMAGE_TAG:-}" ]]; then
  validate_sha_tag "$BACKEND_IMAGE_TAG"
fi

if [[ -z "${BACKEND_IMAGE_DIGEST:-}" ]]; then
  echo "ERROR: BACKEND_IMAGE_DIGEST ausente ou vazio." >&2
  echo "Defina BACKEND_IMAGE_DIGEST=sha256:<digest> do artefato publicado pelo Backend CD." >&2
  exit 1
fi

validate_digest "$BACKEND_IMAGE_DIGEST"
echo "OK: referência de imagem Backend válida."