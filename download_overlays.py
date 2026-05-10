import os
import requests
import zipfile
import shutil
from pathlib import Path

# ==================== CONFIGURAÇÃO ====================
SOURCES = {
    "libretro_overlays": {
        "url": "https://github.com/libretro/common-overlays/archive/refs/heads/master.zip",
        "extract_folder": "common-overlays-master/gamepads",
        "dest_name": "gamepads"
    },
    "pocket_arch": {
        "url": "https://github.com/stunrelay/PocketArch/archive/refs/heads/master.zip",
        "extract_folder": "PocketArch-master/assets", # Ajustar conforme estrutura do repo
        "dest_name": "pocket_assets"
    }
}

DEST_BASE = Path("android/app/src/main/assets/overlays")
TEMP_DIR = Path("temp_assets")

# ==================== LÓGICA ====================

def download_and_extract(name, info):
    print(f"\n[*] Processando {name}...")
    zip_path = TEMP_DIR / f"{name}.zip"
    
    # Download
    try:
        response = requests.get(info["url"], stream=True)
        if response.status_code == 200:
            with open(zip_path, 'wb') as f:
                shutil.copyfileobj(response.raw, f)
            print(f"✅ Download concluído: {name}")
        else:
            print(f"❌ Erro ao baixar {name}: {response.status_code}")
            return
    except Exception as e:
        print(f"❌ Falha no download {name}: {e}")
        return

    # Extração seletiva
    try:
        with zipfile.ZipFile(zip_path, 'r') as zip_ref:
            # Filtra apenas arquivos dentro da pasta desejada
            target_prefix = info["extract_folder"]
            for member in zip_ref.namelist():
                if member.startswith(target_prefix):
                    # Remove o prefixo original para salvar na pasta limpa
                    relative_path = Path(member).relative_to(target_prefix)
                    dest_file = DEST_BASE / info["dest_name"] / relative_path
                    
                    if not member.endswith('/'): # Se for arquivo
                        os.makedirs(dest_file.parent, exist_ok=True)
                        with zip_ref.open(member) as source, open(dest_file, 'wb') as target:
                            shutil.copyfileobj(source, target)
        print(f"✅ Extração seletiva concluída para {info['dest_name']}")
    except Exception as e:
        print(f"❌ Erro na extração de {name}: {e}")

def main():
    if not TEMP_DIR.exists():
        os.makedirs(TEMP_DIR)
    
    if not DEST_BASE.exists():
        os.makedirs(DEST_BASE)

    for name, info in SOURCES.items():
        download_and_extract(name, info)

    # Limpeza
    print("\n[*] Limpando arquivos temporários...")
    shutil.rmtree(TEMP_DIR)
    print("✨ Tudo pronto! Overlays salvos em: ", DEST_BASE)

if __name__ == "__main__":
    main()
