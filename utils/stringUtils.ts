/**
 * Utilitários de manipulação de strings para o Deep Emule.
 */

export const limparNomeRom = (nomeArquivo: string): string => {
  if (!nomeArquivo) return "Desconhecido";

  // 1. Remover extensão
  let nome = nomeArquivo.replace(/\.[^/.]+$/, "");

  // 2. Explodir por caminhos e pegar apenas o nome do arquivo final
  nome = nome.split(/[/\\]/).pop() || nome;

  // 3. Explodir por espaços, underscores ou hifens para detectar lixo de servidor
  const lixos = ["primary", "download", "dds", "roms", "dds-roms", "dds_roms"];
  let partes = nome.split(/[_\s-]/).filter(p => p.length > 0);

  // Remove as primeiras partes se forem lixo conhecido (case-insensitive)
  while (partes.length > 0 && lixos.includes(partes[0].toLowerCase())) {
    partes.shift();
  }

  // 4. Remove siglas de sistema que sobram no início
  const siglas = ["NES", "SNES", "GB", "GBC", "GBA", "MD", "GEN", "N64", "PS1", "MASTER", "SMS", "MEGA", "DRIVE", "MEGADRIVE"];
  while (partes.length > 0 && siglas.includes(partes[0].toUpperCase())) {
    partes.shift();
  }

  // 5. Junta as partes e limpa tags de região (USA), (J), [!]
  nome = partes.join(" ");
  nome = nome.replace(/\s*[\(\[][^\]\)]*[\)\]]/g, "");

  // 6. Limpeza final de underscores residuais (alguns servidores usam __)
  nome = nome.replace(/_{1,}/g, " ").replace(/\s+/g, " ").trim();

  // 7. Se após limpar não sobrar nada ou ficar muito curto, volta ao básico
  if (nome.length < 2) {
    nome = nomeArquivo.replace(/\.[^/.]+$/, "").replace(/[_-]/g, " ").trim();
  }

  return nome;
};

export const formatarNomeComSistema = (nome: string, sistema: string): string => {
  const nomeLimpo = limparNomeRom(nome);
  return `${nomeLimpo} - ${sistema}`;
};
