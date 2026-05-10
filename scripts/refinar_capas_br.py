import os
import requests
import json

# Deep Emule 2026 - Refinador de Capas Brasileiras
# Busca por capas de traduções e hacks BR via APIs secundárias (ex: Screenscraper / Libretro Thumbnail Repo)

THUMBNAIL_BASE_URL = "https://thumbnails.libretro.com/"
SYSTEM_MAP = {
    "nes": "Nintendo_-_Nintendo_Entertainment_System",
    "snes": "Nintendo_-_Super_Nintendo_Entertainment_System",
    "mega": "Sega_-_Mega_Drive_-_Genesis",
    "ps1": "Sony_-_PlayStation"
}

def buscar_capa_br(nome_rom, sistema):
    system_name = SYSTEM_MAP.get(sistema)
    if not system_name:
        return None
    
    # Tentar variações comuns de tradução BR
    variacoes = [
        nome_rom,
        nome_rom.replace("(Brazil)", "(USA)"), # Backup USA se não achar BR
        nome_rom + " (PT-BR)",
        nome_rom.split("(")[0].strip() # Nome limpo
    ]
    
    for var in variacoes:
        url = f"{THUMBNAIL_BASE_URL}{system_name}/Named_Boxarts/{var}.png"
        print(f"Tentando: {url}")
        res = requests.head(url)
        if res.status_code == 200:
            return url
            
    return None

def processar_biblioteca():
    # Carregar manifesto de ROMs
    try:
        with open("../android/app/src/main/assets/metadata/roms.json", "r", encoding="utf-8") as f:
            roms = json.load(f)
    except:
        print("Manifesto não encontrado.")
        return

    for rom in roms:
        if not rom.get("cover"):
            print(f"Buscando capa para: {rom['title']}")
            capa = buscar_capa_br(rom['title'], rom['system'])
            if capa:
                rom['cover'] = capa
                print(f"✅ Encontrada: {capa}")

    # Salvar de volta
    with open("../android/app/src/main/assets/metadata/roms.json", "w", encoding="utf-8") as f:
        json.dump(roms, f, indent=2)

if __name__ == "__main__":
    processar_biblioteca()
