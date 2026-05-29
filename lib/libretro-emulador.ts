import AsyncStorage from '@react-native-async-storage/async-storage';
import { Linking, NativeEventEmitter, NativeModules, Platform } from 'react-native';
import RNFS from 'react-native-fs';
import {
  DOCUMENT_DIR_URI,
  copyLocalFile,
  deleteFile,
  downloadToFile,
  downloadToFileWithProgress,
  ensureDirectory,
  exists,
  getSelectedSafRomsDirectory,
  importContentUriToInternal,
  listSafRomEntries,
  readFileBase64,
  selectSafRomsDirectory,
  statPath,
  stripFileScheme,
  toFileUri,
  writeFileBase64,
} from './file-system';
import { resolverNomeArquivoDestinoRom, resolverUrlDownloadRom } from '@/services/romCatalogService';

const JSZipLib: any = require('jszip');

type ModuloEmuladorLibretro = {
  iniciarJogo: (caminhoRom: string, idNucleo: string, consoleType: string) => Promise<void>;
  pausar: () => void;
  retomar: () => void;
  parar: () => void;
  salvarEstado: (slot: number) => Promise<string>;
  carregarEstado: (slot: number) => Promise<void>;
  obterInformacoesSave?: (slot: number) => Promise<{ path: string; thumbnail?: string; timestamp: number } | null>;
  verificarBiosStatus?: () => Promise<Array<{ id: string, name: string, file: string, exists: boolean, required: boolean }>>;
  importarBios?: (uri: string, fileName: string) => Promise<boolean>;
  configurarFiltro?: (nome: string, ativo: boolean) => void;
  configurarPluginVideo?: (modo: number) => void;
  enviarInput?: (botao: string, pressionado: boolean) => void;
  baixarAssetsFrontend?: () => Promise<boolean>;
  baixarAssetsSystem?: () => Promise<boolean>;
  baixarCore?: (coreName: string) => Promise<string>;
  addListener?: (eventName: string) => void;
  removeListeners?: (count: number) => void;
};

export interface ProgressoDownloadEmulador {
  taskType: 'frontend' | 'system' | 'core' | string;
  item: string;
  phase: string;
  percent: number;
  downloadedBytes: number;
  totalBytes: number;
  indeterminate: boolean;
  message: string;
}

export interface ProgressoDownloadRomLink {
  percent: number;
  bytesWritten: number;
  contentLength: number;
  indeterminate: boolean;
}

const { EmuladorLibretro } = NativeModules as {
  EmuladorLibretro?: ModuloEmuladorLibretro;
};

export interface Jogo {
  id: string;
  titulo: string;
  sistema: string;
  capa?: string;
  caminhoRom: string;
  idNucleo: string;
}

export interface ConfiguracaoEmulacao {
  velocidade: number;
  filtroGrafico: string;
  som: boolean;
  vibracao: boolean;
  frameSkip: number;
}

export interface EstadoEmulador {
  emulando: boolean;
  pausado: boolean;
  fps: number;
  tempoJogo: number;
  jogoCarregado: string | null;
}

const BASE_URL_CORES = 'https://buildbot.libretro.com/nightly/android/latest/';
const BASE_URL_THUMBNAILS = 'https://thumbnails.libretro.com/';
const LINK_PASTA_JOGOS_DRIVE = 'https://drive.google.com/drive/folders/10CfeiigHkIEKSUI240Bi-DM0W2-PNaLW?usp=drive_link';

const DOCUMENT_DIR = DOCUMENT_DIR_URI;
const EVENTO_PROGRESSO_DOWNLOAD = 'emuladorDownloadProgress';

const CHAVE_PRIMEIRA_EXECUCAO = 'firstRunComplete';
const CHAVE_PASTA_ROMS_SAF = 'romsSafDirectoryUri';
const CHAVE_PRELOAD_ROMS = 'preloadRomsDone';
const CHAVE_CACHE_ZIP_EXTRAIDO = 'zipExtractionCache';
const CHAVE_CACHE_ROMS_BAIXADAS = 'downloadedRomsCache';
const CHAVE_CACHE_BIOS_PRONTA = 'biosReadyBySystem';
const DIRETORIO_PRELOAD_ASSETS = 'preload-roms';

type BiosPolicy = {
  systemId: string;
  displayName: string;
  hint: string;
};

const BIOS_POLICY_BY_CORE: Record<string, BiosPolicy> = {
  'pcsx_rearmed_libretro_android.so': {
    systemId: 'ps1',
    displayName: 'PlayStation (PS1)',
    hint: 'BIOS SCPH1001/550x costuma ser necessaria para inicializacao estavel.',
  },
  'flycast_libretro_android.so': {
    systemId: 'dreamcast',
    displayName: 'Dreamcast',
    hint: 'BIOS dc_boot.bin e dc_flash.bin devem estar disponiveis no system.',
  },
  'mednafen_saturn_libretro_android.so': {
    systemId: 'saturn',
    displayName: 'Sega Saturn',
    hint: 'BIOS de Saturn e exigida para carregar jogos em formato CD.',
  },
  'mednafen_pce_fast_libretro_android.so': {
    systemId: 'pcengine',
    displayName: 'PC Engine / TurboGrafx',
    hint: 'Jogos de CD podem exigir BIOS de PC Engine CD.',
  },
};

const BIOS_POLICY_BY_EXTENSION: Record<string, BiosPolicy> = {
  cue: BIOS_POLICY_BY_CORE['pcsx_rearmed_libretro_android.so'],
  chd: BIOS_POLICY_BY_CORE['pcsx_rearmed_libretro_android.so'],
  pbp: BIOS_POLICY_BY_CORE['pcsx_rearmed_libretro_android.so'],
  iso: BIOS_POLICY_BY_CORE['pcsx_rearmed_libretro_android.so'],
};

const MAPA_CORE_POR_EXTENSAO: Record<string, string> = {
  nes: 'fceumm_libretro_android.so',
  fds: 'fceumm_libretro_android.so',
  unif: 'fceumm_libretro_android.so',
  unf: 'fceumm_libretro_android.so',
  gba: 'mgba_libretro_android.so',
  gb: 'mgba_libretro_android.so',
  gbc: 'mgba_libretro_android.so',
  sfc: 'snes9x_libretro_android.so',
  smc: 'snes9x_libretro_android.so',
  zip: '',
  md: 'genesis_plus_gx_libretro_android.so',
  gen: 'genesis_plus_gx_libretro_android.so',
  bin: 'genesis_plus_gx_libretro_android.so',
  sms: 'genesis_plus_gx_libretro_android.so',
  gg: 'genesis_plus_gx_libretro_android.so',
  pce: 'mednafen_pce_fast_libretro_android.so',
  cue: 'pcsx_rearmed_libretro_android.so',
  chd: 'pcsx_rearmed_libretro_android.so',
  pbp: 'pcsx_rearmed_libretro_android.so',
  iso: 'pcsx_rearmed_libretro_android.so',
  n64: 'mupen64plus_next_gles3_libretro_android.so',
  z64: 'mupen64plus_next_gles3_libretro_android.so',
  v64: 'mupen64plus_next_gles3_libretro_android.so',
};

const EXTENSOES_ROM_SUPORTADAS = new Set<string>([
  'nes', 'fds', 'unif', 'unf', 'gba', 'gb', 'gbc', 'sfc', 'smc', 'md', 'gen',
  'bin', 'sms', 'gg', 'pce', 'cue', 'chd', 'pbp', 'iso', 'n64', 'z64', 'v64',
]);

const CORES_FASE_1_EMBEDDED = new Set<string>([
  'fceumm_libretro_android.so',
  'snes9x_libretro_android.so',
  'genesis_plus_gx_libretro_android.so',
]);

function obterExtensao(caminho: string): string {
  const semQuery = caminho.split('?')[0];
  return semQuery.split('.').pop()?.toLowerCase() ?? '';
}

function removerPrefixoFileUri(caminho: string): string {
  return stripFileScheme(caminho);
}

function uint8ArrayParaBase64(bytes: Uint8Array): string {
  let binario = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    const fatia = bytes.subarray(i, i + chunk);
    binario += String.fromCharCode(...fatia);
  }

  // Safe Base64 implementation for Hermes
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  let base64 = '';
  let i = 0;
  while (i < binario.length) {
    const c1 = binario.charCodeAt(i++) & 0xff;
    if (i === binario.length) {
      base64 += chars.charAt(c1 >> 2);
      base64 += chars.charAt((c1 & 0x3) << 4);
      base64 += '==';
      break;
    }
    const c2 = binario.charCodeAt(i++);
    if (i === binario.length) {
      base64 += chars.charAt(c1 >> 2);
      base64 += chars.charAt(((c1 & 0x3) << 4) | ((c2 & 0xf0) >> 4));
      base64 += chars.charAt((c2 & 0xf) << 2);
      base64 += '=';
      break;
    }
    const c3 = binario.charCodeAt(i++);
    base64 += chars.charAt(c1 >> 2);
    base64 += chars.charAt(((c1 & 0x3) << 4) | ((c2 & 0xf0) >> 4));
    base64 += chars.charAt(((c2 & 0xf) << 2) | ((c3 & 0xc0) >> 6));
    base64 += chars.charAt(c3 & 0x3f);
  }
  return base64;
}

function base64ParaUint8Array(base64: string): Uint8Array {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  const lookup = new Uint8Array(256);
  for (let i = 0; i < chars.length; i++) lookup[chars.charCodeAt(i)] = i;

  const bufferLength = base64.length * 0.75;
  const len = base64.length;
  let i = 0, p = 0;
  const bytes = new Uint8Array(bufferLength);

  for (i = 0; i < len; i += 4) {
    const encoded1 = lookup[base64.charCodeAt(i)];
    const encoded2 = lookup[base64.charCodeAt(i + 1)];
    const encoded3 = lookup[base64.charCodeAt(i + 2)];
    const encoded4 = lookup[base64.charCodeAt(i + 3)];

    bytes[p++] = (encoded1 << 2) | (encoded2 >> 4);
    bytes[p++] = ((encoded2 & 15) << 4) | (encoded3 >> 2);
    bytes[p++] = ((encoded3 & 3) << 6) | (encoded4 & 63);
  }
  return bytes;
}


function normalizarParaFileUri(caminho: string): string {
  if (caminho.startsWith('file://')) {
    return caminho;
  }

  if (caminho.startsWith('/')) {
    return `file://${caminho}`;
  }

  if (caminho.startsWith('content://')) {
    throw new Error('content:// não é executável diretamente. Importe a ROM para armazenamento interno primeiro.');
  }

  return `${DOCUMENT_DIR}${caminho.replace(/^\/+/, '')}`;
}

function normalizarNomeCore(coreName: string): string {
  const trimmed = coreName.trim();
  return trimmed.endsWith('.so') ? trimmed : `${trimmed}.so`;
}

function extrairNomeArquivo(uriOuCaminho: string): string {
  const semQuery = uriOuCaminho.split('?')[0];
  const partes = semQuery.split('/').filter(Boolean);
  return decodeURIComponent(partes[partes.length - 1] ?? `rom_${Date.now()}`);
}

function normalizarNomeArquivoParaRom(nome: string): string {
  const semSeparadores = nome.replace(/[\\/]/g, '_').trim();
  const seguro = semSeparadores.replace(/[^a-zA-Z0-9._ -]/g, '_');
  const colapsado = seguro.replace(/\s+/g, ' ').trim();
  return colapsado.length > 0 ? colapsado : `rom_${Date.now()}.zip`;
}

function ehCoreFase1(coreName: string): boolean {
  return CORES_FASE_1_EMBEDDED.has(normalizarNomeCore(coreName));
}

export function inferirNucleoPorExtensao(caminhoRom: string): string {
  return inferirCoreFromRom(caminhoRom);
}

export function inferirCoreFromRom(caminhoRom: string): string {
  const ext = obterExtensao(caminhoRom);
  const core = MAPA_CORE_POR_EXTENSAO[ext];
  if (!core) {
    throw new Error(`Extensão não suportada para core automático: .${ext}`);
  }
  return core;
}

export class GerenciadorEmulador {
  private diretorioRoms = `${DOCUMENT_DIR}roms/`;
  private diretorioCores = `${DOCUMENT_DIR}cores/`;
  private diretorioSaves = `${DOCUMENT_DIR}saves/`;
  private diretorioCapas = `${DOCUMENT_DIR}covers/`;
  private diretorioTemp = `${DOCUMENT_DIR}tmp/`;

  private estado: EstadoEmulador = {
    emulando: false,
    pausado: false,
    fps: 0,
    tempoJogo: 0,
    jogoCarregado: null,
  };

  private setupPromise: Promise<void> | null = null;
  private nativeEventEmitter: NativeEventEmitter | null = null;

  constructor() {
    if (Platform.OS === 'android' && EmuladorLibretro) {
      this.nativeEventEmitter = new NativeEventEmitter(EmuladorLibretro as any);
    }
    this.setupPromise = this.configurarPrimeiraExecucao();
  }

  escutarProgressoDownload(
    callback: (progresso: ProgressoDownloadEmulador) => void,
  ): () => void {
    if (!this.nativeEventEmitter) {
      return () => {};
    }

    const sub = this.nativeEventEmitter.addListener(EVENTO_PROGRESSO_DOWNLOAD, (evento) => {
      callback({
        taskType: String(evento?.taskType ?? ''),
        item: String(evento?.item ?? ''),
        phase: String(evento?.phase ?? ''),
        percent: Number(evento?.percent ?? 0),
        downloadedBytes: Number(evento?.downloadedBytes ?? 0),
        totalBytes: Number(evento?.totalBytes ?? -1),
        indeterminate: Boolean(evento?.indeterminate),
        message: String(evento?.message ?? ''),
      });
    });

    return () => sub.remove();
  }

  async abrirPastaJogosDrive(): Promise<boolean> {
    try {
      const suportado = await Linking.canOpenURL(LINK_PASTA_JOGOS_DRIVE);
      if (!suportado) {
        return false;
      }
      await Linking.openURL(LINK_PASTA_JOGOS_DRIVE);
      return true;
    } catch (erro) {
      this.log('Falha ao abrir pasta de jogos no Drive', erro);
      return false;
    }
  }

  private log(mensagem: string, extra?: unknown) {
    if (extra !== undefined) {
      console.log(`[Emulador] ${mensagem}`, extra);
      return;
    }
    console.log(`[Emulador] ${mensagem}`);
  }

  private async configurarPrimeiraExecucao(): Promise<void> {
    const completo = await AsyncStorage.getItem(CHAVE_PRIMEIRA_EXECUCAO);
    if (completo === '1') {
      await this.garantirDiretorios();
      await this.precarregarRomsDoApk();
      return;
    }

    this.log('Primeira execução detectada. Criando estrutura base...');
    await this.garantirDiretorios();
    await this.precarregarRomsDoApk();
    await AsyncStorage.setItem(CHAVE_PRIMEIRA_EXECUCAO, '1');
    this.log('Estrutura base criada com sucesso.');
  }

  private async precarregarRomsDoApk(): Promise<void> {
    if (Platform.OS !== 'android') return;

    const jaFeito = await AsyncStorage.getItem(CHAVE_PRELOAD_ROMS);
    if (jaFeito === '1') {
      return;
    }

    try {
      const entries = await RNFS.readDirAssets(DIRETORIO_PRELOAD_ASSETS);
      if (!entries || entries.length === 0) {
        return;
      }

      this.log('Preload de ROMs do APK iniciado...');
      await this.copiarAssetsRomsRecursivo(DIRETORIO_PRELOAD_ASSETS, this.diretorioRoms);
      await AsyncStorage.setItem(CHAVE_PRELOAD_ROMS, '1');
      this.log('Preload de ROMs do APK concluído (sem extração global).');
    } catch {
      // Se não houver assets preloaded, segue fluxo normal sem bloquear startup.
    }
  }

  private async copiarAssetsRomsRecursivo(assetPath: string, destinoBase: string): Promise<void> {
    const items = await RNFS.readDirAssets(assetPath);
    for (const item of items) {
      const origem = `${assetPath}/${item.name}`;
      const destino = `${destinoBase}${item.name}`;

      if (item.isDirectory()) {
        await ensureDirectory(`${destino}/`);
        await this.copiarAssetsRomsRecursivo(origem, `${destino}/`);
      } else {
        const info = await statPath(destino);
        if (!info.exists) {
          await RNFS.copyFileAssets(origem, stripFileScheme(destino));
        }
      }
    }
  }

  private async garantirDiretorios() {
    const diretorios = [
      this.diretorioRoms,
      this.diretorioCores,
      this.diretorioSaves,
      this.diretorioCapas,
      this.diretorioTemp,
    ];

    for (const dir of diretorios) {
      const info = await statPath(dir);
      if (!info.exists) {
        await ensureDirectory(dir);
        this.log(`Diretório criado: ${dir}`);
      }
    }
  }

  private async garantirSetupCompleto() {
    if (!this.setupPromise) {
      this.setupPromise = this.configurarPrimeiraExecucao();
    }
    await this.setupPromise;
  }

  private obterAbiPreferida(): string {
    if (Platform.OS !== 'android') {
      return 'arm64-v8a';
    }

    const constants = Platform.constants as { SupportedAbis?: string[] };
    const supported = constants?.SupportedAbis ?? [];

    if (supported.includes('arm64-v8a')) return 'arm64-v8a';
    if (supported.includes('armeabi-v7a')) return 'armeabi-v7a';
    if (supported.includes('x86_64')) return 'x86_64';
    if (supported.includes('x86')) return 'x86';
    return 'arm64-v8a';
  }

  getCorePath(coreName: string): string {
    const nome = coreName.endsWith('.so') ? coreName : `${coreName}.so`;
    return `${this.diretorioCores}${nome}`;
  }

  async downloadCore(coreName: string): Promise<string> {
    await this.garantirSetupCompleto();

    const nomeCore = coreName.endsWith('.so') ? coreName : `${coreName}.so`;
    const abi = this.obterAbiPreferida();
    const url = `${BASE_URL_CORES}${abi}/${nomeCore}.zip`;
    const zipPath = `${this.diretorioTemp}${nomeCore}.zip`;

    this.log(`Baixando core: ${nomeCore}`);
    this.log(`URL core: ${url}`);

    const resposta = await downloadToFile(url, zipPath);
    if (resposta.status !== 200) {
      throw new Error(`Falha no download do core ${nomeCore}. HTTP ${resposta.status}`);
    }

    this.log(`Core baixado em: ${zipPath}`);
    return zipPath;
  }

  async extractCore(zipPath: string): Promise<string> {
    await this.garantirSetupCompleto();

    this.log(`Extraindo core: ${zipPath}`);

    const zipBase64 = await readFileBase64(zipPath);

    const zipData = base64ParaUint8Array(zipBase64);
    const zip = await JSZipLib.loadAsync(zipData);

    const entradaCore = (Object.values(zip.files) as any[]).find((arquivo: any) => {
      if (arquivo.dir) return false;
      const nome = arquivo.name.toLowerCase();
      return nome.endsWith('.so');
    });

    if (!entradaCore) {
      throw new Error(`Nenhum arquivo .so encontrado no ZIP do core: ${zipPath}`);
    }

    const bytesCore = await entradaCore.async('uint8array');
    const base64Core = uint8ArrayParaBase64(bytesCore);
    const nomeCore = entradaCore.name.split('/').pop() ?? entradaCore.name;
    const destinoCore = `${this.diretorioCores}${nomeCore}`;

    await writeFileBase64(destinoCore, base64Core);

    const infoDestino = await statPath(destinoCore);
    if (!infoDestino.exists) {
      throw new Error(`Falha ao gravar core extraído em: ${destinoCore}`);
    }

    await deleteFile(zipPath);
    this.log(`Core extraído e ZIP removido: ${destinoCore}`);

    return destinoCore;
  }

  async ensureCoreAvailable(coreName: string): Promise<string> {
    await this.garantirSetupCompleto();

    const nomeCore = normalizarNomeCore(coreName);
    if (ehCoreFase1(nomeCore)) {
      this.log(`Core fase 1 embutido no APK: ${nomeCore}`);
      return nomeCore;
    }

    const caminhoCore = this.getCorePath(nomeCore);
    const info = await statPath(caminhoCore);

    if (info.exists) {
      this.log(`Core já disponível: ${caminhoCore}`);
      return caminhoCore;
    }

    this.log(`Core ausente. Download automático: ${nomeCore}`);
    if (EmuladorLibretro?.baixarCore) {
        return await EmuladorLibretro.baixarCore(nomeCore);
    }
    const zipPath = await this.downloadCore(nomeCore);
    return this.extractCore(zipPath);
  }

  async selecionarPastaRomsSaf(): Promise<string> {
    await this.garantirSetupCompleto();
    const directoryUri = await selectSafRomsDirectory();
    await AsyncStorage.setItem(CHAVE_PASTA_ROMS_SAF, directoryUri);
    this.log(`Pasta SAF selecionada: ${directoryUri}`);
    return directoryUri;
  }

  async obterPastaRomsSaf(): Promise<string | null> {
    const persistida = await AsyncStorage.getItem(CHAVE_PASTA_ROMS_SAF);
    if (persistida) {
      return persistida;
    }

    const uriNativa = await getSelectedSafRomsDirectory();
    if (uriNativa) {
      await AsyncStorage.setItem(CHAVE_PASTA_ROMS_SAF, uriNativa);
    }
    return uriNativa;
  }

  async listarRomsDaPastaSaf(): Promise<string[]> {
    await this.garantirSetupCompleto();
    const pasta = await this.obterPastaRomsSaf();
    if (!pasta) return [];

    const entradas = await listSafRomEntries();
    return entradas.map((entrada) => entrada.uri);
  }

  async listarRomsDaPastaSafComNomes(): Promise<Array<{ uri: string; name: string }>> {
    await this.garantirSetupCompleto();
    const pasta = await this.obterPastaRomsSaf();
    if (!pasta) return [];

    return await listSafRomEntries();
  }

  async importarRomParaInterno(origemUri: string, nomePreferencial?: string): Promise<string> {
    await this.garantirSetupCompleto();

    const ext = obterExtensao(origemUri);
    const nomeBase = (nomePreferencial ?? extrairNomeArquivo(origemUri)).replace(/[^a-zA-Z0-9._-]/g, '_');
    const nomeFinal = nomeBase.includes('.') ? nomeBase : `${nomeBase}.${ext || 'rom'}`;
    const destino = `${this.diretorioRoms}${nomeFinal}`;

    const destinoInfo = await statPath(destino);
    if (!destinoInfo.exists) {
      if (origemUri.startsWith('content://')) {
        return importContentUriToInternal(origemUri, nomeFinal);
      }

      await copyLocalFile(origemUri, destino);
      this.log(`ROM importada para interno: ${destino}`);
    }

    return normalizarParaFileUri(destino);
  }

  private async extrairRomZip(caminhoZip: string): Promise<string> {
    this.log(`Extraindo ROM ZIP: ${caminhoZip}`);

    const zipBase64 = await readFileBase64(caminhoZip);
    const zipData = base64ParaUint8Array(zipBase64);
    const zip = await JSZipLib.loadAsync(zipData);

    const entradaRom = (Object.values(zip.files) as any[]).find((arquivo: any) => {
      if (arquivo.dir) return false;
      const ext = obterExtensao(arquivo.name);
      return EXTENSOES_ROM_SUPORTADAS.has(ext);
    });

    if (!entradaRom) {
      throw new Error(`ZIP de ROM sem arquivos suportados: ${caminhoZip}`);
    }

    const bytesRom = await entradaRom.async('uint8array');
    const base64Rom = uint8ArrayParaBase64(bytesRom);
    const nomeRom = entradaRom.name.split('/').pop() ?? `rom_${Date.now()}`;
    const destino = `${this.diretorioRoms}extraido_${Date.now()}_${nomeRom}`;

    await writeFileBase64(destino, base64Rom);

    const info = await statPath(destino);
    if (!info.exists) {
      throw new Error(`Falha ao extrair ROM ZIP para: ${destino}`);
    }

    this.log(`ROM extraída para: ${destino}`);
    return destino;
  }

  private async lerCacheJson(chave: string): Promise<Record<string, string>> {
    try {
      const raw = await AsyncStorage.getItem(chave);
      if (!raw) return {};
      const parsed = JSON.parse(raw);
      return typeof parsed === 'object' && parsed ? parsed as Record<string, string> : {};
    } catch {
      return {};
    }
  }

  private async escreverCacheJson(chave: string, valor: Record<string, string>): Promise<void> {
    await AsyncStorage.setItem(chave, JSON.stringify(valor));
  }

  async extractIfNeeded(filePath: string): Promise<string> {
    await this.garantirSetupCompleto();
    const caminhoNormalizado = normalizarParaFileUri(filePath);
    if (obterExtensao(caminhoNormalizado) !== 'zip') {
      return caminhoNormalizado;
    }

    const cache = await this.lerCacheJson(CHAVE_CACHE_ZIP_EXTRAIDO);
    const cacheHit = cache[caminhoNormalizado];
    if (cacheHit) {
      const info = await statPath(cacheHit);
      if (info.exists) {
        return cacheHit;
      }
    }

    const extraido = await this.extrairRomZip(caminhoNormalizado);
    cache[caminhoNormalizado] = extraido;
    await this.escreverCacheJson(CHAVE_CACHE_ZIP_EXTRAIDO, cache);
    return extraido;
  }

  private normalizarNomeArquivoDestino(remotePath: string): string {
    return resolverNomeArquivoDestinoRom(remotePath);
  }

  async downloadRom(
    remotePath: string,
    onProgress?: (progresso: ProgressoDownloadRomLink) => void,
  ): Promise<string> {
    await this.garantirSetupCompleto();

    const caminhoRemoto = remotePath.trim().replace(/^\/+/, '');
    if (!caminhoRemoto) {
      throw new Error('remotePath inválido para download da ROM.');
    }

    const cacheDownloads = await this.lerCacheJson(CHAVE_CACHE_ROMS_BAIXADAS);
    const cachedPath = cacheDownloads[caminhoRemoto];
    if (cachedPath) {
      const cachedInfo = await statPath(cachedPath);
      if (cachedInfo.exists) {
        return cachedPath;
      }
    }

    const nomeDestino = this.normalizarNomeArquivoDestino(caminhoRemoto);
    const destino = `${this.diretorioRoms}${nomeDestino}`;
    const destinoInfo = await statPath(destino);
    if (destinoInfo.exists) {
      const fileUri = toFileUri(stripFileScheme(destino));
      cacheDownloads[caminhoRemoto] = fileUri;
      await this.escreverCacheJson(CHAVE_CACHE_ROMS_BAIXADAS, cacheDownloads);
      return fileUri;
    }

    const url = resolverUrlDownloadRom(caminhoRemoto);
    const resposta = await downloadToFileWithProgress(url, destino, (info) => {
      onProgress?.({
        percent: info.progress,
        bytesWritten: info.bytesWritten,
        contentLength: info.contentLength,
        indeterminate: info.contentLength <= 0,
      });
    });

    if (resposta.status < 200 || resposta.status > 299) {
      throw new Error(`Falha no download remoto da ROM. HTTP ${resposta.status}`);
    }

    const fileUri = toFileUri(stripFileScheme(destino));
    cacheDownloads[caminhoRemoto] = fileUri;
    await this.escreverCacheJson(CHAVE_CACHE_ROMS_BAIXADAS, cacheDownloads);
    return fileUri;
  }

  private async resolverRomFinal(caminhoRom: string): Promise<string> {
    let caminho = caminhoRom;
    if (caminho.startsWith('content://')) {
      caminho = await this.importarRomParaInterno(caminho);
    }

    caminho = normalizarParaFileUri(caminho);
    const infoInicial = await statPath(caminho);

    if (!infoInicial.exists) {
      throw new Error(`ROM não encontrada: ${caminho}`);
    }

    caminho = await this.extractIfNeeded(caminho);

    const infoFinal = await statPath(caminho);
    if (!infoFinal.exists) {
      throw new Error(`ROM final inválida após processamento: ${caminho}`);
    }

    return caminho;
  }

  async baixarNucleo(idNucleo: string): Promise<string> {
    const nomeCore = idNucleo.endsWith('.so') ? idNucleo : `${idNucleo}_libretro_android.so`;
    if (ehCoreFase1(nomeCore)) {
      return normalizarNomeCore(nomeCore);
    }
    return this.ensureCoreAvailable(nomeCore);
  }

  async buscarCapa(jogo: Jogo): Promise<string | null> {
    await this.garantirSetupCompleto();

    const sistemaFormatado = this.formatarNomeSistema(jogo.sistema);
    const tituloFormatado = encodeURIComponent(jogo.titulo);
    const url = `${BASE_URL_THUMBNAILS}${sistemaFormatado}/Named_Boxarts/${tituloFormatado}.png`;
    const localPath = `${this.diretorioCapas}${jogo.id}.png`;

    const info = await statPath(localPath);
    if (info.exists) return localPath;

    try {
      const download = await downloadToFile(url, localPath);
      if (download.status === 200) return localPath;
    } catch {
      return null;
    }
    return null;
  }

  async baixarOverlays(): Promise<boolean> {
    await this.garantirSetupCompleto();
    if (!EmuladorLibretro?.baixarAssetsFrontend) {
      this.log('Download nativo de overlays indisponível.');
      return false;
    }

    try {
      await EmuladorLibretro.baixarAssetsFrontend();
      this.log('Overlays/autoconfig baixados com sucesso.');
      return true;
    } catch (e) {
      this.log('Falha ao baixar overlays/autoconfig', e);
      return false;
    }
  }

  async baixarBios(sistema: string): Promise<boolean> {
    await this.garantirSetupCompleto();
    if (!EmuladorLibretro?.baixarAssetsSystem) {
      this.log('Download nativo de BIOS/System indisponível.');
      return false;
    }

    try {
      await EmuladorLibretro.baixarAssetsSystem();
      this.log(`Assets de system baixados com sucesso para ${sistema}.`);
      return true;
    } catch (e) {
      this.log(`Falha ao baixar assets de system para ${sistema}`, e);
      return false;
    }
  }

  private resolverPoliticaBios(romPath: string, coreSolicitado: string): BiosPolicy | null {
    const core = normalizarNomeCore(coreSolicitado);
    const porCore = BIOS_POLICY_BY_CORE[core];
    if (porCore) {
      return porCore;
    }

    const ext = obterExtensao(romPath);
    return BIOS_POLICY_BY_EXTENSION[ext] ?? null;
  }

  private async garantirBiosSobDemanda(romPath: string, coreSolicitado: string): Promise<void> {
    const politica = this.resolverPoliticaBios(romPath, coreSolicitado);
    if (!politica) {
      return;
    }

    const chaveSistema = politica.systemId;
    const cache = await this.lerCacheJson(CHAVE_CACHE_BIOS_PRONTA);
    if (cache[chaveSistema] === '1') {
      return;
    }

    this.log(`BIOS exigida para ${politica.displayName}. Iniciando download sob demanda...`);
    const sucesso = await this.baixarBios(chaveSistema);
    if (!sucesso) {
      throw new Error(
        `Nao foi possivel preparar BIOS do emulador ${politica.displayName}. ` +
        `${politica.hint} Verifique conexao e tente novamente.`,
      );
    }

    cache[chaveSistema] = '1';
    await this.escreverCacheJson(CHAVE_CACHE_BIOS_PRONTA, cache);
  }

  async atualizarNucleosFase1(): Promise<boolean> {
    await this.garantirSetupCompleto();

    const cores = Array.from(CORES_FASE_1_EMBEDDED);
    let ok = true;

    for (const core of cores) {
      try {
        if (EmuladorLibretro?.baixarCore) {
          await EmuladorLibretro.baixarCore(core);
        } else {
          await this.ensureCoreAvailable(core);
        }
      } catch (e) {
        ok = false;
        this.log(`Falha ao atualizar core ${core}`, e);
      }
    }

    return ok;
  }

  async baixarJogoExemplo(id: string, url: string): Promise<string | null> {
    await this.garantirSetupCompleto();
    const localPath = `${this.diretorioRoms}${id}.zip`;
    try {
      const download = await downloadToFile(url, localPath);
      if (download.status === 200) return localPath;
    } catch (e) {
      this.log(`Erro ao baixar jogo exemplo ${id}`, e);
    }
    return null;
  }

  async baixarRomPorLink(
    url: string,
    nomePreferencial?: string,
    onProgress?: (progresso: ProgressoDownloadRomLink) => void,
  ): Promise<string> {
    await this.garantirSetupCompleto();

    const endereco = url.trim();
    if (!/^https?:\/\//i.test(endereco)) {
      throw new Error('Link inválido. Use uma URL http(s).');
    }

    const nomeUrl = extrairNomeArquivo(endereco);
    const nomeBase = normalizarNomeArquivoParaRom(nomePreferencial?.trim() || nomeUrl || `rom_${Date.now()}.zip`);
    const temExtensao = /\.[a-zA-Z0-9]+$/.test(nomeBase);
    const nomeFinal = temExtensao ? nomeBase : `${nomeBase}.zip`;
    const destino = `${this.diretorioRoms}${nomeFinal}`;

    const resposta = await downloadToFileWithProgress(endereco, destino, (info) => {
      onProgress?.({
        percent: info.progress,
        bytesWritten: info.bytesWritten,
        contentLength: info.contentLength,
        indeterminate: info.contentLength <= 0,
      });
    });

    if (resposta.status < 200 || resposta.status > 299) {
      throw new Error(`Falha no download da ROM. HTTP ${resposta.status}`);
    }

    const romUri = toFileUri(stripFileScheme(destino));
    const ext = obterExtensao(romUri);
    if (ext === 'zip') {
      return this.extrairRomZip(romUri);
    }

    return romUri;
  }

  private formatarNomeSistema(sistema: string): string {
    const mapas: Record<string, string> = {
      NES: 'Nintendo_-_Nintendo_Entertainment_System',
      SNES: 'Nintendo_-_Super_Nintendo_Entertainment_System',
      'Mega Drive': 'Sega_-_Mega_Drive_-_Genesis',
      'Game Boy': 'Nintendo_-_Game_Boy',
      GBA: 'Nintendo_-_Game_Boy_Advance',
      PlayStation: 'Sony_-_PlayStation',
    };
    return mapas[sistema] || sistema;
  }

  async iniciarJogo(caminhoRom: string, idNucleo?: string, consoleType?: string, _config?: ConfiguracaoEmulacao) {
    await this.garantirSetupCompleto();

    if (Platform.OS !== 'android') {
      throw new Error('Emulação disponível apenas no Android.');
    }

    if (!EmuladorLibretro) {
      throw new Error('Módulo nativo EmuladorLibretro não registrado.');
    }

    this.log(`Iniciando jogo nativo. ROM: ${caminhoRom} | Core: ${idNucleo}`);

    let romResolvida = await this.resolverRomFinal(caminhoRom);
    this.log(`ROM Resolvida para caminho absoluto: ${romResolvida}`);

    const romExt = obterExtensao(romResolvida);

    const coreInferido = inferirCoreFromRom(romResolvida);
    const coreSolicitado = idNucleo && idNucleo.trim().length > 0
      ? (idNucleo.endsWith('.so') ? idNucleo : `${idNucleo}.so`)
      : coreInferido;

    this.log(`Garantindo disponibilidade do core: ${coreSolicitado}`);
    // Garante que o core está disponível antes de tentar carregar
    const caminhoCoreFinal = await this.ensureCoreAvailable(coreSolicitado);
    this.log(`Caminho final do core para o motor: ${caminhoCoreFinal}`);

    const tipoConsole = consoleType || this.formatarNomeSistema(this.inferirPlataformaPorExtensao(romExt));
    this.log(`Plataforma inferida: ${tipoConsole}`);

    const caminhoRomLimpo = removerPrefixoFileUri(romResolvida);
    this.log(`Enviando para JNI -> ROM: ${caminhoRomLimpo} | Core: ${caminhoCoreFinal}`);

    await EmuladorLibretro.iniciarJogo(
        caminhoRomLimpo,
        caminhoCoreFinal,
        tipoConsole
    );

  }

  private inferirPlataformaPorExtensao(ext: string): string {
      const mapa: Record<string, string> = {
          nes: 'NES', sfc: 'SNES', smc: 'SNES', gba: 'GBA', gb: 'GB', gbc: 'GBC',
          md: 'MD', gen: 'MD', bin: 'MD', cue: 'PS1', n64: 'N64'
      };
      return mapa[ext.toLowerCase()] || 'SNES';
  }

  pausar() {
    EmuladorLibretro?.pausar();
    this.estado.pausado = true;
  }

  retomar() {
    EmuladorLibretro?.retomar();
    this.estado.pausado = false;
  }

  parar() {
    EmuladorLibretro?.parar();
    this.estado.emulando = false;
    this.estado.jogoCarregado = null;
  }

  async salvarEstado(slot: number): Promise<string> {
    if (!EmuladorLibretro) throw new Error('Modulo nativo ausente');
    return await EmuladorLibretro.salvarEstado(slot);
  }

  async carregarEstado(slot: number): Promise<void> {
    if (!EmuladorLibretro) return;
    await EmuladorLibretro.carregarEstado(slot);
  }


  async obterInformacoesSave(slot: number) {
      if (!EmuladorLibretro?.obterInformacoesSave) return null;
      return await EmuladorLibretro.obterInformacoesSave(slot);
  }

  async verificarBiosStatus() {
    if (!EmuladorLibretro?.verificarBiosStatus) return [];
    return await EmuladorLibretro.verificarBiosStatus();
  }

  async importarBios(uri: string, fileName: string) {
    if (!EmuladorLibretro?.importarBios) return false;
    return await EmuladorLibretro.importarBios(uri, fileName);
  }

  configurarFiltro(nome: string, ativo: boolean) {
      EmuladorLibretro?.configurarFiltro?.(nome, ativo);
  }

  configurarPluginVideo(modo: number) {
      EmuladorLibretro?.configurarPluginVideo?.(modo);
  }


  enviarInput(botao: string, pressionado: boolean) {
    EmuladorLibretro?.enviarInput?.(botao, pressionado);
  }

  atualizarConfiguracao(config: ConfiguracaoEmulacao) {
    this.log('Configurações atualizadas', config);
  }

  obterEstado(): EstadoEmulador {
    return { ...this.estado };
  }
}

export const gerenciadorEmulador = new GerenciadorEmulador();
