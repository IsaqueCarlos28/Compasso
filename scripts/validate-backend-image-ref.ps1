#!/usr/bin/env pwsh
Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

# Valida referências de imagem Backend para Compose.
# BACKEND_IMAGE_DIGEST é obrigatório: sha256:<64 hex minúsculos>.
# BACKEND_IMAGE_TAG, se definido, deve ser sha-<40 hex minúsculos>.

function Test-ShaTag([string]$Value) {
  if ($Value -cnotmatch '^sha-[0-9a-f]{40}\z') {
    Write-Error "BACKEND_IMAGE_TAG inválido: '$Value'. Esperado: sha-<40 caracteres hexadecimais minúsculos>, ex.: sha-0123456789abcdef0123456789abcdef01234567"
    exit 1
  }
}

function Test-Digest([string]$Value) {
  if ($Value -cnotmatch '^sha256:[0-9a-f]{64}\z') {
    Write-Error "BACKEND_IMAGE_DIGEST inválido: '$Value'. Esperado: sha256:<64 caracteres hexadecimais minúsculos>"
    exit 1
  }
}

$tag = [Environment]::GetEnvironmentVariable('BACKEND_IMAGE_TAG')
if (-not [string]::IsNullOrWhiteSpace($tag)) {
  Test-ShaTag $tag
}

$digest = [Environment]::GetEnvironmentVariable('BACKEND_IMAGE_DIGEST')
if ([string]::IsNullOrWhiteSpace($digest)) {
  Write-Error "BACKEND_IMAGE_DIGEST ausente ou vazio. Defina BACKEND_IMAGE_DIGEST=sha256:<digest> do artefato publicado pelo Backend CD."
  exit 1
}

Test-Digest $digest
Write-Host "OK: referência de imagem Backend válida."