# 🎮 GUIA DE INTEGRAÇÃO: CONTROLES DINÂMICOS COM OVERLAYS

## 📋 O que foi criado

### 1. **OrientationManager.kt**
Gerencia a rotação de tela automaticamente ao iniciar/fechar emulador

### 2. **DynamicAnalogJoystickView.kt**
Joystick flutuante estilo CoD Mobile - toque aparece onde o dedo toca, desaparece ao soltar

### 3. **DynamicControlsView.kt**
Carrega imagens PNG de botões e trata toques automaticamente

### 4. **OverlayParser.kt**
Lê arquivos .cfg do Libretro e extrai coordenadas de botões

### 5. **OverlayDownloader.kt**
Download automático de overlays do Libretro

### 6. **InputMapper.kt**
Mapeia nomes de botões para comandos Libretro

### 7. **download_overlays.py**
Script Python para download rápido e organizado

### 8. **download_overlays.gradle**
Task Gradle para download automático

---

## 🚀 COMEÇAR DO ZERO (Passo a Passo)

### PASSO 1: Download dos Overlays

#### Opção A: Python (Recomendado)
```bash
# Windows PowerShell
cd C:\Users\robso\Downloads\deep-emule-metadata-v1
python3 download_overlays.py
```

#### Opção B: Gradle
```bash
cd android
./gradlew.bat downloadGamepadOverlays
```

#### Opção C: Manual
Baixe de: https://github.com/libretro/common-overlays/tree/master/gamepads

---

### PASSO 2: Integrar em App.tsx (React Native)

```typescript
import { useEffect } from 'react';
import { View, Text } from 'react-native';

export default function EmuladorScreen() {
  useEffect(() => {
    // Força Landscape ao entrar
    SystemUI.setOrientation('landscape');
    
    return () => {
      // Retorna Portrait ao sair
      SystemUI.setOrientation('portrait');
    };
  }, []);

  return (
    <View style={{ flex: 1, backgroundColor: '#000' }}>
      {/* Tela do jogo aqui */}
      <View style={{ flex: 1 }} />
      
      {/* Joystick Dinâmico (lado esquerdo) */}
      <DynamicAnalogJoystickView
        style={{ position: 'absolute', bottom: 20, left: 20, width: 200, height: 200 }}
        onJoystickMoved={(x, y) => sendInputToEmulador(x, y)}
      />
      
      {/* Botões com Skins (lado direito) */}
      <DynamicControlsView
        style={{ position: 'absolute', bottom: 20, right: 20 }}
        onButtonPressed={(button) => emuladorNative.pressButton(button)}
        onButtonReleased={(button) => emuladorNative.releaseButton(button)}
      />
    </View>
  );
}
```

---

### PASSO 3: MainActivity.kt - Integração Completa

```kotlin
package com.deepdarkness.deepemule

import android.content.pm.ActivityInfo
import android.os.Bundle
import androidx.appcompat.app.AppCompatActivity
import com.deepdarkness.deepemule.controls.*

class GameActivity : AppCompatActivity() {
    
    private lateinit var orientationManager: OrientationManager
    private lateinit var overlayDownloader: OverlayDownloader
    private lateinit var inputMapper: InputMapper
    
    private var currentConsole: String = ""
    
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_game)
        
        // Inicializa managers
        orientationManager = OrientationManager(this)
        overlayDownloader = OverlayDownloader(this)
        inputMapper = InputMapper()
        
        // Obtém console do intent
        currentConsole = intent.getStringExtra("console") ?: "NES"
        
        // Força Landscape ao iniciar
        orientationManager.setLandscapeMode()
        
        // Carrega overlays
        loadControlsForConsole(currentConsole)
    }
    
    private fun loadControlsForConsole(consoleName: String) {
        // Encontra arquivos .cfg
        val configFiles = overlayDownloader.findConfigFiles(consoleName)
        
        if (configFiles.isEmpty()) {
            Log.w("GameActivity", "Nenhum overlay encontrado para $consoleName")
            return
        }
        
        // Carrega o primeiro overlay disponível
        val configFile = configFiles.first()
        val imageFile = overlayDownloader.findImageFile(configFile) ?: return
        
        // Parse da configuração
        val parser = OverlayParser()
        val overlay = parser.parseConfigFile(configFile) ?: return
        
        // Carrega na view de controles
        val controlsView = findViewById<DynamicControlsView>(R.id.controls_view)
        controlsView.loadFromOverlay(overlay, imageFile)
        
        // Setup de callbacks
        controlsView.onButtonPressed = { button ->
            nativeSetInputButton(button.id, true)
        }
        
        controlsView.onButtonReleased = { button ->
            nativeSetInputButton(button.id, false)
        }
        
        Log.d("GameActivity", "Overlay carregado: ${overlay.name}")
    }
    
    private fun nativeSetInputButton(buttonId: Int, pressed: Boolean) {
        // Chama função nativa do Libretro
        EmuladorLibretroNative.nativeSetInputState(buttonId, pressed)
    }
    
    override fun onDestroy() {
        super.onDestroy()
        
        // Retorna Portrait ao sair
        orientationManager.setPortraitMode()
        
        // Limpa recursos
        overlayDownloader.shutdown()
    }
    
    override fun onBackPressed() {
        // Volta Portrait antes de sair
        orientationManager.setPortraitMode()
        super.onBackPressed()
    }
}
```

---

### PASSO 4: Layout XML (activity_game.xml)

```xml
<?xml version="1.0" encoding="utf-8"?>
<FrameLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:layout_width="match_parent"
    android:layout_height="match_parent"
    android:background="@android:color/black">

    <!-- Tela do Jogo -->
    <SurfaceView
        android:id="@+id/game_surface"
        android:layout_width="match_parent"
        android:layout_height="match_parent" />

    <!-- Joystick Dinâmico (Lado Esquerdo) -->
    <com.deepdarkness.deepemule.controls.DynamicAnalogJoystickView
        android:id="@+id/joystick_left"
        android:layout_width="200dp"
        android:layout_height="200dp"
        android:layout_gravity="bottom|left"
        android:layout_margin="16dp" />

    <!-- Botões Dinâmicos (Lado Direito) -->
    <com.deepdarkness.deepemule.controls.DynamicControlsView
        android:id="@+id/controls_view"
        android:layout_width="200dp"
        android:layout_height="200dp"
        android:layout_gravity="bottom|right"
        android:layout_margin="16dp" />

</FrameLayout>
```

---

## ⚙️ CONFIGURAÇÃO NO build.gradle

Adicione no arquivo `android/app/build.gradle`:

```groovy
// No início do arquivo
apply from: 'download_overlays.gradle'

// Nas dependencies (para Kotlin coroutines)
dependencies {
    implementation 'org.jetbrains.kotlinx:kotlinx-coroutines-core:1.6.4'
    implementation 'org.jetbrains.kotlinx:kotlinx-coroutines-android:1.6.4'
}

// Na task assemble - garante download antes de compilar
preBuild {
    dependsOn downloadGamepadOverlays
}
```

---

## 📚 MAPEAMENTO DE BOTÕES POR CONSOLE

### NES
- ⬆️ = UP, ⬇️ = DOWN, ⬅️ = LEFT, ➡️ = RIGHT
- A, B, Select, Start

### SNES
- ⬆️ = UP, ⬇️ = DOWN, ⬅️ = LEFT, ➡️ = RIGHT
- A, B, X, Y, L, R, Select, Start

### PS1
- Left Stick (Analógico)
- Right Stick (Câmera)
- △, ×, ⭕, □ (Triangle, Cross, Circle, Square)
- L1, L2, R1, R2
- Select, Start

### N64
- Left Stick (Analógico primário)
- D-Pad (Separado)
- C-Buttons (4 botões)
- A, B, Z
- L, R, Start

---

## 🎯 OTIMIZAÇÕES DE PERFORMANCE

### 1. Input Lag Mínimo
```kotlin
// Sempre que receber toque, chama nativo com delay mínimo
controlsView.onButtonPressed = { button ->
    Handler(Looper.getMainLooper()).post {
        nativeSetInputButton(button.id, true)
    }
}
```

### 2. Renderização Otimizada
```kotlin
// Use SurfaceView ao invés de TextureView
// SurfaceView = menos input lag, mais performance
```

### 3. Zona Morta (Deadzone)
```kotlin
// Configure no joystick
joystickView.setDeadZone(15f)  // 15% de tolerância
```

---

## 🔧 TROUBLESHOOTING

### Problema: "Overlays não encontrados"
```bash
# Verifique se o diretório existe
ls -la app/src/main/assets/overlays/

# Se vazio, rode o download
python3 download_overlays.py
# ou
./gradlew downloadGamepadOverlays
```

### Problema: "Botões não respondem"
```kotlin
// Verifique o mapeamento
Log.d("Controls", "Botão pressionado: ${button.displayName}")

// Teste com Log
onButtonPressed = { button ->
    Log.d("TEST", "Button pressed: ${button.id}")
    nativeSetInputButton(button.id, true)
}
```

### Problema: "Tela não rotaciona"
```kotlin
// Adicione em AndroidManifest.xml
<activity
    ...
    android:screenOrientation="landscape"
    android:configChanges="orientation|keyboardHidden|screenSize"
/>
```

---

## 📦 ESTRUTURA DE ARQUIVOS ESPERADA

```
deep-emule-metadata-v1/
├── android/
│   ├── app/
│   │   ├── src/
│   │   │   └── main/
│   │   │       ├── assets/
│   │   │       │   └── overlays/  ← OVERLAYS BAIXADOS AQUI
│   │   │       │       ├── NES/
│   │   │       │       ├── SNES/
│   │   │       │       ├── PS1/
│   │   │       │       └── ...
│   │   │       ├── java/
│   │   │       │   └── com/deepdarkness/deepemule/
│   │   │       │       └── controls/
│   │   │       │           ├── OrientationManager.kt
│   │   │       │           ├── DynamicAnalogJoystickView.kt
│   │   │       │           ├── DynamicControlsView.kt
│   │   │       │           ├── OverlayParser.kt
│   │   │       │           ├── OverlayDownloader.kt
│   │   │       │           └── InputMapper.kt
│   │   │       └── res/
│   │   │           └── layout/
│   │   │               └── activity_game.xml
│   │   └── build.gradle ← (com download_overlays.gradle)
│   └── ...
├── download_overlays.py
└── ...
```

---

## ✅ CHECKLIST DE IMPLEMENTAÇÃO

- [ ] Download de overlays concluído
- [ ] Classes Kotlin criadas e compiladas
- [ ] Layout XML integrado
- [ ] MainActivity modificada
- [ ] build.gradle atualizado
- [ ] AndroidManifest.xml com rotação de tela
- [ ] Testado em device real (pelo menos Android 9+)
- [ ] Input lag < 50ms (teste em campo)
- [ ] Botões aparecem corretamente
- [ ] Joystick flutuante funciona
- [ ] Rotação automática funciona

---

## 🎯 PRÓXIMOS PASSOS

1. Execute o download de overlays
2. Compile o app
3. Teste em device
4. Ajuste tamanhos de botões conforme necessário
5. Fine-tune do deadzone e sensibilidade

**Tudo pronto! 🚀**

Para dúvidas, verifique os comentários nos arquivos .kt

