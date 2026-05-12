import os
import shutil
from pathlib import Path

# ==================== CONFIGURAÇÃO ====================
SOURCE_DIR = Path(r"C:\Users\robso\Downloads\Nova pasta")
DEST_SKINS = Path("android/app/src/main/assets/skins")
DEST_IMAGES = Path("assets/images")

# Extensões permitidas
IMAGE_EXTENSIONS = {'.png', '.jpg', '.jpeg', '.webp', '.gif'}

# ==================== LÓGICA ====================

def import_assets():
    if not SOURCE_DIR.exists():
        print(f"❌ Pasta de origem não encontrada: {SOURCE_DIR}")
        return

    print(f"🚀 Iniciando importação de: {SOURCE_DIR}")
    
    count = 0
    for file_path in SOURCE_DIR.rglob('*'):
        if file_path.suffix.lower() in IMAGE_EXTENSIONS:
            # Decide o destino
            # Se o nome do arquivo ou pasta contiver 'background', 'skin' ou 'bg', vai para skins
            if any(key in file_path.name.lower() for key in ['skin', 'bg', 'background']):
                dest_dir = DEST_SKINS
            else:
                dest_dir = DEST_IMAGES
            
            os.makedirs(dest_dir, exist_ok=True)
            dest_file = dest_dir / file_path.name
            
            try:
                shutil.copy2(file_path, dest_file)
                print(f"✅ Importado: {file_path.name} -> {dest_dir.name}")
                count += 1
            except Exception as e:
                print(f"❌ Erro ao copiar {file_path.name}: {e}")

    print(f"\n✨ Importação concluída! {count} arquivos processados.")

if __name__ == "__main__":
    import_assets()
