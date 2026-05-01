import { DOCUMENT_DIR_URI, ensureDirectory } from '@/lib/file-system';
import { gerenciadorEmulador } from '@/lib/libretro-emulador';
import { romCatalogService } from './romCatalogService';
import { romScanner, ScannedGame } from './romScanner';
import { normalizarIdSistema } from './systemTaxonomy';

function obterNomeArquivo(jogo: ScannedGame): string {
  const origem = jogo.localPath ?? jogo.caminhoArquivo ?? jogo.remotePath ?? jogo.nome ?? '';
  const semQuery = origem.split('?')[0];
  const nome = semQuery.split('/').filter(Boolean).pop() ?? semQuery;
  return decodeURIComponent(nome).toLowerCase();
}

function normalizarTexto(valor: string): string {
  return valor
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function criarIdentidade(jogo: ScannedGame): string {
  const sistema = normalizarIdSistema(jogo.plataforma);
  const nome = normalizarTexto(obterNomeArquivo(jogo));
  return `${sistema}:${nome}`;
}

function mergePreferindoLocal(existente: ScannedGame, remoto: ScannedGame): ScannedGame {
  const caminhoLocal = existente.localPath ?? existente.caminhoArquivo ?? remoto.localPath;

  return {
    ...remoto,
    ...existente,
    caminhoArquivo: caminhoLocal ?? existente.caminhoArquivo,
    localPath: caminhoLocal,
    remotePath: remoto.remotePath ?? existente.remotePath,
    source: 'local',
    isDownloaded: true,
  };
}

export async function carregarJogosLocaisDaBiblioteca(): Promise<{
  jogos: ScannedGame[];
  pastaSafSelecionada: boolean;
}> {
  const romsDir = `${DOCUMENT_DIR_URI}roms/`;
  await ensureDirectory(romsDir);

  const pastaSaf = await gerenciadorEmulador.obterPastaRomsSaf();
  const [jogosSaf, jogosLocais] = await Promise.all([
    pastaSaf ? romScanner.scanSafRoms() : Promise.resolve([]),
    romScanner.scanRoms(romsDir),
  ]);

  const unicos = new Map<string, ScannedGame>();
  [...jogosSaf, ...jogosLocais].forEach((jogo) => {
    const chave = (jogo.localPath ?? jogo.caminhoArquivo ?? jogo.id).toLowerCase();
    unicos.set(chave, jogo);
  });

  return {
    jogos: Array.from(unicos.values()),
    pastaSafSelecionada: !!pastaSaf,
  };
}

export function mesclarJogosLocaisERemotos(
  jogosLocais: ScannedGame[],
  jogosRemotos: ScannedGame[],
): ScannedGame[] {
  const merged = new Map<string, ScannedGame>();

  jogosLocais.forEach((jogo) => {
    merged.set(criarIdentidade(jogo), jogo);
  });

  jogosRemotos.forEach((jogo) => {
    const identidade = criarIdentidade(jogo);
    const existente = merged.get(identidade);

    if (!existente) {
      merged.set(identidade, jogo);
      return;
    }

    if (existente.source === 'local' || existente.isDownloaded || existente.localPath) {
      merged.set(identidade, mergePreferindoLocal(existente, jogo));
      return;
    }

    merged.set(identidade, jogo.isDownloaded ? mergePreferindoLocal(jogo, existente) : jogo);
  });

  return Array.from(merged.values()).sort((a, b) => {
    const sistema = a.plataforma.localeCompare(b.plataforma);
    if (sistema !== 0) return sistema;
    return a.nome.localeCompare(b.nome);
  });
}

export async function carregarCatalogoRemotoMesclado(jogosLocais: ScannedGame[]): Promise<ScannedGame[]> {
  const romsRemotas = await romCatalogService.fetchRemoteRoms();
  if (!romsRemotas.length) {
    return jogosLocais;
  }

  const romsComStatusLocal = await romCatalogService.marcarInstaladas(romsRemotas);
  const jogosRemotos = romsComStatusLocal.map((rom) => romScanner.converterRomRemota(rom));
  return mesclarJogosLocaisERemotos(jogosLocais, jogosRemotos);
}

