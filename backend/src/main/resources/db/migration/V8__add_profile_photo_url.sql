-- Foto de perfil pública referenciada por URL externa.
-- A coluna é opcional para preservar perfis já cadastrados sem foto; a página
-- pública usa as iniciais do professor quando o valor é nulo ou a imagem falha.
--
-- TODO(storage): quando o upload real for habilitado, continuar persistindo apenas
-- a URL pública retornada pelo provedor. Credenciais e binários não pertencem ao banco.
ALTER TABLE perfil_publico
    ADD COLUMN foto_url VARCHAR(1000);
