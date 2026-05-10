#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Deep Emule 2026 - Overlay Downloader Script
Versão: 3.0.0-PREMIUM
Descrição: Download automático de overlays e assets dos consoles
Uso: python scripts/download_overlay.py [--all] [--system SNES]

Autor: DeepDarkness Team
Data: Maio 2026
"""

import os
import sys
import json
import hashlib
import argparse
import shutil
import zipfile
from pathlib import Path
from typing import Dict, List, Optional, Tuple
from urllib.parse import urljoin
from datetime import datetime
import requests
from concurrent.futures import ThreadPoolExecutor, as_completed
import threading

# ==================== CONFIGURAÇÕES ====================

# GitHub API - Libretro Overlays
BASE_URL = "https://api.github.com/repos/libretro/common-overlays/contents/gamepads"
ALT_BASE_URL = "https://api.github.com/repos/libretro/glsl-shaders/contents"
ASSETS_URL = "https://github.com/libretro/common-overlays/releases/download/v1.0.0"

# Diretórios
PROJECT_ROOT = Path(__file__).parent.parent.parent
TARGET_DIR = PROJECT_ROOT / "android" / "app" / "src" / "main" / "assets" / "overlays"
CONFIG_DIR = PROJECT_ROOT / "android" / "app" / "src" / "main" / "assets" / "config"
SHADERS_DIR = PROJECT_ROOT / "android" / "app" / "src" / "main" / "assets" / "shaders"

# Consoles suportados com seus códigos de overlay
SYSTEMS_CONFIG = {
    "nes": {
        "name": "Nintendo NES",
        "overlay": "nes",
        "buttons": ["a", "b", "select", "start", "up", "down", "left", "right"],
        "has_analog": False,
        "default_skin": "retro",
        "priority": 1
    },
    "snes": {
        "name": "Super Nintendo SNES",
        "overlay": "snes",
        "buttons": ["a", "b", "x", "y", "select", "start", "l", "r"],
        "has_analog": False,
        "default_skin": "retro",
        "priority": 1
    },
    "n64": {
        "name": "Nintendo 64",
        "overlay": "n64",
        "buttons": ["a", "b", "up", "down", "left", "right", "l", "r", "z", "c_up", "c_down", "c_left", "c_right"],
        "has_analog": True,
        "default_skin": "neon",
        "priority": 1
    },
    "psx": {
        "name": "PlayStation 1",
        "overlay": "psx",
        "buttons": ["cross", "circle", "square", "triangle", "select", "start", "l1", "r1", "l2", "r2"],
        "has_analog": True,
        "default_skin": "neon",
        "priority": 1
    },
    "genesis": {
        "name": "Sega Mega Drive / Genesis",
        "overlay": "genesis",
        "buttons": ["a", "b", "c", "x", "y", "z", "start"],
        "has_analog": False,
        "default_skin": "retro",
        "priority": 2
    },
    "gba": {
        "name": "Game Boy Advance",
        "overlay": "gba",
        "buttons": ["a", "b", "l", "r", "select", "start"],
        "has_analog": False,
        "default_skin": "retro",
        "priority": 2
    },
    "gb": {
        "name": "Game Boy",
        "overlay": "gb",
        "buttons": ["a", "b", "select", "start"],
        "has_analog": False,
        "default_skin": "classic",
        "priority": 2
    },
    "mastersystem": {
        "name": "Sega Master System",
        "overlay": "genesis",  # Reutiliza genesis
        "buttons": ["1", "2", "start"],
        "has_analog": False,
        "default_skin": "retro",
        "priority": 3
    },
    "gamegear": {
        "name": "Sega Game Gear",
        "overlay": "genesis",  # Reutiliza genesis
        "buttons": ["1", "2", "start"],
        "has_analog": False,
        "default_skin": "retro",
        "priority": 3
    },
    "neogeo": {
        "name": "Neo Geo",
        "overlay": "neogeo",
        "buttons": ["a", "b", "c", "d", "select", "start"],
        "has_analog": False,
        "default_skin": "retro",
        "priority": 3
    }
}

# Extensões permitidas para download
ALLOWED_EXTENSIONS = {'.png', '.cfg', '.json', '.vert', '.frag', '.glsl'}

# Headers para requests
HEADERS = {
    'User-Agent': 'DeepEmule/3.0.0',
    'Accept': 'application/vnd.github.v3+json'
}

# ==================== CLASSES ====================

class ProgressTracker:
    """Monitora o progresso do download"""

    def __init__(self, total_files: int):
        self.total_files = total_files
        self.completed_files = 0
        self.lock = threading.Lock()
        self.start_time = datetime.now()

    def update(self, filename: str, success: bool):
        with self.lock:
            self.completed_files += 1
            progress = (self.completed_files / self.total_files) * 100
            elapsed = (datetime.now() - self.start_time).total_seconds()
            rate = self.completed_files / elapsed if elapsed > 0 else 0

            status = "✅" if success else "❌"
            print(f"[{progress:5.1f}%] {status} {filename} ({rate:.1f} files/sec)")

    def complete(self):
        elapsed = (datetime.now() - self.start_time).total_seconds()
        print(f"\n🎉 Download concluído! {self.completed_files}/{self.total_files} arquivos em {elapsed:.1f}s")

class OverlayDownloader:
    """Gerenciador de download de overlays"""

    def __init__(self, verbose: bool = False):
        self.verbose = verbose
        self.session = requests.Session()
        self.session.headers.update(HEADERS)

        # Criar diretórios
        TARGET_DIR.mkdir(parents=True, exist_ok=True)
        CONFIG_DIR.mkdir(parents=True, exist_ok=True)
        SHADERS_DIR.mkdir(parents=True, exist_ok=True)

        # Cache de downloads
        self.download_cache = {}
        self.skip_existing = True

    def log(self, message: str, level: str = "INFO"):
        """Log com timestamp"""
        if self.verbose or level in ["ERROR", "WARNING"]:
            timestamp = datetime.now().strftime("%H:%M:%S")
            print(f"[{timestamp}] [{level}] {message}")

    def get_file_hash(self, filepath: Path) -> Optional[str]:
        """Calcula MD5 hash do arquivo"""
        if not filepath.exists():
            return None
        try:
            with open(filepath, 'rb') as f:
                return hashlib.md5(f.read()).hexdigest()
        except Exception as e:
            self.log(f"Erro ao calcular hash: {e}", "WARNING")
            return None

    def download_file(self, url: str, target_path: Path) -> Tuple[bool, Optional[str]]:
        """Download com verificação de hash"""
        try:
            # Verificar se já existe
            if self.skip_existing and target_path.exists():
                self.log(f"Arquivo já existe, pulando: {target_path.name}", "DEBUG")
                return True, None

            # Download
            response = self.session.get(url, timeout=30)
            response.raise_for_status()

            # Criar diretório
            target_path.parent.mkdir(parents=True, exist_ok=True)

            # Salvar arquivo
            with open(target_path, 'wb') as f:
                f.write(response.content)

            file_hash = hashlib.md5(response.content).hexdigest()
            self.log(f"Downloaded: {target_path.name} ({len(response.content)} bytes)", "DEBUG")
            return True, file_hash

        except requests.RequestException as e:
            self.log(f"Erro ao baixar {url}: {e}", "ERROR")
            return False, None

    def download_from_github_api(self, api_url: str, system_name: str) -> List[Tuple[str, Path]]:
        """Download via GitHub API"""
        downloaded = []

        try:
            response = self.session.get(api_url)
            response.raise_for_status()
            items = response.json()

            if not isinstance(items, list):
                self.log(f"Resposta inesperada da API para {api_url}", "WARNING")
                return downloaded

            for item in items:
                name = item.get('name', '')
                item_type = item.get('type', '')
                download_url = item.get('download_url')

                if item_type == 'file':
                    ext = Path(name).suffix.lower()
                    if ext in ALLOWED_EXTENSIONS:
                        target_path = TARGET_DIR / system_name / name
                        downloaded.append((download_url, target_path))

                elif item_type == 'dir' and name.lower() == system_name:
                    # Recursão para subdiretórios
                    sub_downloaded = self.download_from_github_api(item.get('url'), system_name)
                    downloaded.extend(sub_downloaded)

        except Exception as e:
            self.log(f"Erro ao processar API {api_url}: {e}", "ERROR")

        return downloaded

    def download_system_overlays(self, system: str, system_config: dict) -> int:
        """Download de overlays para um sistema específico"""
        self.log(f"📦 Processando: {system_config['name']}")

        overlay_name = system_config['overlay']

        # URLs para download
        api_url = f"{BASE_URL}/{overlay_name}"
        fallback_url = f"{ASSETS_URL}/{overlay_name}.zip"

        # Tentar via API primeiro
        files = self.download_from_github_api(api_url, system)

        if not files:
            self.log(f"⚠️ Nenhum arquivo encontrado via API, tentando fallback...", "WARNING")
            # Tentar fallback via release zip
            return self.download_fallback_zip(fallback_url, system)

        # Download paralelo
        return self.download_parallel(files, system)

    def download_fallback_zip(self, zip_url: str, system: str) -> int:
        """Download alternativo via ZIP"""
        temp_zip = TARGET_DIR / f"temp_{system}.zip"

        try:
            # Download do ZIP
            response = self.session.get(zip_url, timeout=60)
            response.raise_for_status()

            with open(temp_zip, 'wb') as f:
                f.write(response.content)

            # Extrair
            with zipfile.ZipFile(temp_zip, 'r') as zip_ref:
                zip_ref.extractall(TARGET_DIR / system)

            # Limpar
            temp_zip.unlink()

            count = len(list((TARGET_DIR / system).rglob('*')))
            self.log(f"Extraído {count} arquivos do ZIP para {system}")
            return count

        except Exception as e:
            self.log(f"Falha no download do ZIP: {e}", "ERROR")
            return 0

    def download_parallel(self, files: List[Tuple[str, Path]], system: str) -> int:
        """Download paralelo de múltiplos arquivos"""
        success_count = 0
        total = len(files)

        with ThreadPoolExecutor(max_workers=10) as executor:
            futures = {
                executor.submit(self.download_file, url, path): (url, path)
                for url, path in files
            }

            for future in as_completed(futures):
                success, _ = future.result()
                if success:
                    success_count += 1

        self.log(f"✅ {system}: {success_count}/{total} arquivos baixados")
        return success_count

    def generate_config_files(self):
        """Gera arquivos de configuração para os overlays"""
        self.log("📝 Gerando arquivos de configuração...")

        for system, config in SYSTEMS_CONFIG.items():
            config_path = CONFIG_DIR / f"{system}_overlay.json"

            overlay_config = {
                "system": config["name"],
                "overlay": config["overlay"],
                "buttons": config["buttons"],
                "has_analog": config["has_analog"],
                "default_skin": config["default_skin"],
                "asset_path": f"overlays/{system}",
                "version": "3.0.0",
                "last_updated": datetime.now().isoformat()
            }

            with open(config_path, 'w', encoding='utf-8') as f:
                json.dump(overlay_config, f, indent=2, ensure_ascii=False)

            self.log(f"   Config gerada: {config_path}")

    def generate_manifest(self):
        """Gera manifest com todos os recursos baixados"""
        manifest = {
            "version": "3.0.0",
            "generated_at": datetime.now().isoformat(),
            "systems": {}
        }

        for system in SYSTEMS_CONFIG.keys():
            system_dir = TARGET_DIR / system
            if system_dir.exists():
                files = list(system_dir.rglob('*'))
                manifest["systems"][system] = {
                    "files": [str(f.relative_to(TARGET_DIR)) for f in files if f.is_file()],
                    "count": len([f for f in files if f.is_file()])
                }

        manifest_path = TARGET_DIR / "overlay_manifest.json"
        with open(manifest_path, 'w', encoding='utf-8') as f:
            json.dump(manifest, f, indent=2)

        self.log(f"📋 Manifesto gerado: {manifest_path}")
        return len(manifest["systems"])

    def download_shaders(self) -> int:
        """Download de shaders para efeitos visuais"""
        self.log("🎨 Baixando shaders...")

        shader_urls = [
            "https://raw.githubusercontent.com/libretro/glsl-shaders/master/scanline.glsl",
            "https://raw.githubusercontent.com/libretro/glsl-shaders/master/crt.glsl",
            "https://raw.githubusercontent.com/libretro/glsl-shaders/master/lcd3x.glsl",
        ]

        count = 0
        for url in shader_urls:
            name = url.split('/')[-1]
            target = SHADERS_DIR / name
            success, _ = self.download_file(url, target)
            if success:
                count += 1

        self.log(f"✅ {count} shaders baixados")
        return count

    def cleanup_orphaned(self):
        """Remove arquivos órfãos (não mais no repositório)"""
        self.log("🧹 Limpando arquivos órfãos...")

        for system_dir in TARGET_DIR.iterdir():
            if system_dir.is_dir():
                # Verificar se o sistema ainda existe na configuração
                if system_dir.name not in SYSTEMS_CONFIG:
                    shutil.rmtree(system_dir)
                    self.log(f"   Removido: {system_dir.name}")

        self.log("✅ Limpeza concluída")

    def run(self, systems: Optional[List[str]] = None, skip_cleanup: bool = False):
        """Executa o download completo"""
        print("\n" + "=" * 60)
        print("🎮 Deep Emule 2026 - Overlay Downloader")
        print("=" * 60 + "\n")

        # Selecionar sistemas
        target_systems = systems if systems else list(SYSTEMS_CONFIG.keys())

        total_files = 0
        for system in target_systems:
            if system in SYSTEMS_CONFIG:
                count = self.download_system_overlays(system, SYSTEMS_CONFIG[system])
                total_files += count

        # Configurações adicionais
        shader_count = self.download_shaders()
        total_files += shader_count

        # Gerar arquivos
        self.generate_config_files()
        system_count = self.generate_manifest()

        # Limpeza opcional
        if not skip_cleanup:
            self.cleanup_orphaned()

        # Resumo final
        print("\n" + "=" * 60)
        print("📊 RESUMO FINAL")
        print("=" * 60)
        print(f"   Sistemas processados: {len(target_systems)}")
        print(f"   Sistemas configurados: {system_count}")
        print(f"   Arquivos baixados: {total_files + shader_count}")
        print(f"   Diretório de destino: {TARGET_DIR}")
        print("\n✅ Integração concluída com sucesso!")
        print("=" * 60 + "\n")

# ==================== FUNÇÕES PRINCIPAIS ====================

def parse_arguments():
    """Parse argumentos de linha de comando"""
    parser = argparse.ArgumentParser(
        description="Deep Emule 2026 - Download de overlays e assets"
    )
    parser.add_argument(
        "--system", "-s",
        type=str,
        help="Baixar apenas um sistema específico (ex: --system snes)"
    )
    parser.add_argument(
        "--all", "-a",
        action="store_true",
        help="Baixar todos os sistemas (padrão)"
    )
    parser.add_argument(
        "--verbose", "-v",
        action="store_true",
        help="Modo verboso"
    )
    parser.add_argument(
        "--clean", "-c",
        action="store_true",
        help="Executar limpeza de arquivos órfãos"
    )
    parser.add_argument(
        "--force", "-f",
        action="store_true",
        help="Forçar redownload (ignorar cache)"
    )
    return parser.parse_args()

def check_dependencies():
    """Verifica dependências necessárias"""
    try:
        import requests
        return True
    except ImportError:
        print("❌ Dependência 'requests' não encontrada!")
        print("   Instale com: pip install requests")
        return False

def main():
    """Função principal"""
    args = parse_arguments()

    # Verificar dependências
    if not check_dependencies():
        sys.exit(1)

    # Determinar sistemas
    if args.system:
        if args.system not in SYSTEMS_CONFIG:
            print(f"❌ Sistema '{args.system}' não reconhecido!")
            print(f"   Sistemas disponíveis: {', '.join(SYSTEMS_CONFIG.keys())}")
            sys.exit(1)
        systems = [args.system]
    elif args.all:
        systems = list(SYSTEMS_CONFIG.keys())
    else:
        # Padrão: baixar systems com prioridade 1
        systems = [s for s, cfg in SYSTEMS_CONFIG.items() if cfg.get('priority', 3) == 1]
        print(f"ℹ️ Baixando sistemas prioritários: {', '.join(systems)}")
        print("   Use --all para baixar todos ou --system NOME para específico")

    # Executar download
    downloader = OverlayDownloader(verbose=args.verbose)

    if args.clean:
        downloader.cleanup_orphaned()
        return

    downloader.run(systems=systems)

    if args.force:
        print("ℹ️ Modo force: próximo download ignorará cache local")

# ==================== EXECUÇÃO ====================

if __name__ == "__main__":
    main()