# Integração com Libretro - Deep-Emule

Este documento descreve como integrar os núcleos Libretro ao Deep-Emule para emulação real de
videogames.

## Arquitetura de Emulação

O Deep-Emule utiliza uma arquitetura em camadas para gerenciar a emulação:

```
┌─────────────────────────────────────────┐
│      Interface de Usuário (React)       │
│  (Telas, Controles, Menu de Pausa)      │
└────────────────────┬────────────────────┘
                     │
┌────────────────────▼────────────────────┐
│   Contexto de Emulação (TypeScript)     │
│  (Estado Global, Configurações)         │
└────────────────────┬────────────────────┘
                     │
┌────────────────────▼────────────────────┐
│  Gerenciador de Emulador (TypeScript)   │
│  (Lógica de Emulação, Saves, Estados)   │
└────────────────────┬────────────────────┘
                     │
┌────────────────────▼────────────────────┐
│   Módulo Nativo (C/C++ com Libretro)    │
│  (Núcleos, Renderização, Áudio)         │
└─────────────────────────────────────────┘
```

## Núcleos Libretro Suportados

| Sistema          | Núcleo          | Arquivo                       | Status    |
|------------------|-----------------|-------------------------------|-----------|
| NES              | Nestopia        | `nestopia_libretro.so`        | Planejado |
| Master System    | Genesis Plus GX | `genesis_plus_gx_libretro.so` | Planejado |
| Mega Drive       | Genesis Plus GX | `genesis_plus_gx_libretro.so` | Planejado |
| SNES             | bsnes           | `bsnes_libretro.so`           | Planejado |
| Sega CD          | Genesis Plus GX | `genesis_plus_gx_libretro.so` | Planejado |
| Neo Geo          | FinalBurn Neo   | `fbalpha2012_libretro.so`     | Planejado |
| Nintendo 64      | Mupen64Plus     | `mupen64plus_libretro.so`     | Planejado |
| PlayStation 1    | Mednafen PSX    | `mednafen_psx_libretro.so`    | Planejado |
| Game Boy         | Gambatte        | `gambatte_libretro.so`        | Planejado |
| Game Boy Advance | mGBA            | `mgba_libretro.so`            | Planejado |
| PSP              | PPSSPP          | `ppsspp_libretro.so`          | Planejado |

## Módulo Nativo (React Native Bridge)

Para integrar Libretro, é necessário criar um módulo nativo que faça bridge entre React Native e os
núcleos Libretro.

### Estrutura do Módulo Nativo

```
android/
├── app/
│   └── src/
│       └── main/
│           ├── java/
│           │   └── com/deepemule/
│           │       ├── EmuladorModule.java
│           │       ├── LibretroCore.java
│           │       └── SaveStateManager.java
│           ├── jni/
│           │   ├── Android.mk
│           │   ├── Application.mk
│           │   └── emulador.c
│           └── assets/
│               └── libretro/
│                   ├── nestopia_libretro.so
│                   ├── genesis_plus_gx_libretro.so
│                   └── ... (outros núcleos)
```

### Arquivo: EmuladorModule.java

```java
package com.deepemule;

import com.facebook.react.bridge.ReactContextBaseJavaModule;
import com.facebook.react.bridge.ReactMethod;
import com.facebook.react.bridge.Promise;
import com.facebook.react.bridge.ReadableMap;

public class EmuladorModule extends ReactContextBaseJavaModule {
    private final LibretroCore core;

    public EmuladorModule(ReactApplicationContext context) {
        super(context);
        this.core = new LibretroCore();
    }

    @Override
    public String getName() {
        return "EmuladorLibretro";
    }

    @ReactMethod
    public void iniciarJogo(String caminhoRom, String idNucleo, Promise promise) {
        try {
            core.iniciar(caminhoRom, idNucleo);
            promise.resolve("Jogo iniciado com sucesso");
        } catch (Exception e) {
            promise.reject("ERRO_INICIAR", e.getMessage());
        }
    }

    @ReactMethod
    public void pausar(Promise promise) {
        try {
            core.pausar();
            promise.resolve("Jogo pausado");
        } catch (Exception e) {
            promise.reject("ERRO_PAUSAR", e.getMessage());
        }
    }

    @ReactMethod
    public void retomar(Promise promise) {
        try {
            core.retomar();
            promise.resolve("Jogo retomado");
        } catch (Exception e) {
            promise.reject("ERRO_RETOMAR", e.getMessage());
        }
    }

    @ReactMethod
    public void parar(Promise promise) {
        try {
            core.parar();
            promise.resolve("Jogo parado");
        } catch (Exception e) {
            promise.reject("ERRO_PARAR", e.getMessage());
        }
    }

    @ReactMethod
    public void salvarEstado(int slot, Promise promise) {
        try {
            core.salvarEstado(slot);
            promise.resolve("Estado salvo no slot " + slot);
        } catch (Exception e) {
            promise.reject("ERRO_SALVAR", e.getMessage());
        }
    }

    @ReactMethod
    public void carregarEstado(int slot, Promise promise) {
        try {
            core.carregarEstado(slot);
            promise.resolve("Estado carregado do slot " + slot);
        } catch (Exception e) {
            promise.reject("ERRO_CARREGAR", e.getMessage());
        }
    }
}
```

### Arquivo: LibretroCore.java

```java
package com.deepemule;

public class LibretroCore {
    static {
        System.loadLibrary("emulador");
    }

    // Métodos nativos
    public native void iniciar(String rom, String core);
    public native void pausar();
    public native void retomar();
    public native void parar();
    public native void salvarEstado(int slot);
    public native void carregarEstado(int slot);
    public native void enviarInput(int botao, boolean pressionado);
    public native int obterFps();
}
```

## Implementação em TypeScript

O módulo `lib/libretro-emulador.ts` fornece uma interface TypeScript para o módulo nativo:

```typescript
import { NativeModules } from "react-native";

const { EmuladorLibretro } = NativeModules;

export class GerenciadorEmulador {
  async iniciarJogo(rom: string, nucleo: string) {
    return await EmuladorLibretro.iniciarJogo(rom, nucleo);
  }

  async pausar() {
    return await EmuladorLibretro.pausar();
  }

  async retomar() {
    return await EmuladorLibretro.retomar();
  }

  async parar() {
    return await EmuladorLibretro.parar();
  }

  async salvarEstado(slot: number) {
    return await EmuladorLibretro.salvarEstado(slot);
  }

  async carregarEstado(slot: number) {
    return await EmuladorLibretro.carregarEstado(slot);
  }
}
```

## Compilação dos Núcleos

Os núcleos Libretro precisam ser compilados para Android (arquitetura ARM):

```bash
# Clonar repositório Libretro
git clone https://github.com/libretro/RetroArch.git
cd RetroArch

# Compilar para Android
./configure --prefix=/path/to/android-ndk
make -f Makefile.android

# Copiar arquivos .so para assets
cp *.so ../deep-emule/android/app/src/main/assets/libretro/
```

## Fluxo de Emulação

### 1. Iniciar Jogo

```
Usuário toca "Jogar" 
    ↓
Tela de Emulador abre
    ↓
GerenciadorEmulador.iniciarJogo(rom, nucleo)
    ↓
Contexto de Emulação atualiza estado
    ↓
Módulo Nativo carrega núcleo Libretro
    ↓
Núcleo carrega ROM
    ↓
Loop de emulação inicia
    ↓
Frames são renderizados na tela
```

### 2. Salvar Estado

```
Usuário toca "Pausar" → Menu de Pausa
    ↓
Usuário toca "Salvar Jogo"
    ↓
GerenciadorEmulador.salvarEstado(slot)
    ↓
Módulo Nativo chama libretro_save_state()
    ↓
Estado é salvo em arquivo
    ↓
Menu retorna ao jogo
```

### 3. Carregar Estado

```
Usuário toca "Carregar Jogo"
    ↓
Lista de saves é exibida
    ↓
Usuário seleciona um save
    ↓
GerenciadorEmulador.carregarEstado(slot)
    ↓
Módulo Nativo chama libretro_load_state()
    ↓
Estado é restaurado
    ↓
Jogo continua do ponto salvo
```

## Mapeamento de Controles

Os controles virtuais na tela são mapeados para inputs do Libretro:

```typescript
const MAPEAMENTO_BOTOES = {
  CIMA: RETRO_DEVICE_ID_JOYPAD_UP,
  BAIXO: RETRO_DEVICE_ID_JOYPAD_DOWN,
  ESQUERDA: RETRO_DEVICE_ID_JOYPAD_LEFT,
  DIREITA: RETRO_DEVICE_ID_JOYPAD_RIGHT,
  A: RETRO_DEVICE_ID_JOYPAD_A,
  B: RETRO_DEVICE_ID_JOYPAD_B,
  X: RETRO_DEVICE_ID_JOYPAD_X,
  Y: RETRO_DEVICE_ID_JOYPAD_Y,
  L: RETRO_DEVICE_ID_JOYPAD_L,
  R: RETRO_DEVICE_ID_JOYPAD_R,
  SELECT: RETRO_DEVICE_ID_JOYPAD_SELECT,
  START: RETRO_DEVICE_ID_JOYPAD_START,
};
```

## Callbacks Libretro

O módulo nativo implementa os callbacks necessários do Libretro:

```c
// Renderização de vídeo
void video_callback(const void *data, unsigned width, unsigned height, size_t pitch) {
    // Enviar frame para tela
}

// Processamento de áudio
size_t audio_callback(const int16_t *data, size_t frames) {
    // Enviar áudio para speaker
}

// Input
int16_t input_state_callback(unsigned port, unsigned device, unsigned index, unsigned id) {
    // Retornar estado dos botões
}

// Logging
void log_callback(enum retro_log_level level, const char *fmt, ...) {
    // Registrar mensagens
}
```

## Otimizações de Performance

Para garantir boa performance em dispositivos Android:

1. **Frame Skipping**: Pular frames quando necessário para manter velocidade
2. **Upscaling**: Usar filtros de upscaling para melhorar qualidade gráfica
3. **Throttling de Áudio**: Sincronizar áudio com vídeo
4. **Cache de Shader**: Compilar shaders uma única vez
5. **Gerenciamento de Memória**: Liberar recursos não utilizados

## Troubleshooting

### Jogo não inicia

- Verificar se o caminho da ROM está correto
- Verificar se o núcleo está disponível
- Verificar logs do módulo nativo

### Áudio não funciona

- Verificar se permissão de áudio está concedida
- Verificar configuração de volume
- Verificar se callback de áudio está sendo chamado

### Controles não respondem

- Verificar mapeamento de botões
- Verificar se input callback está recebendo dados
- Testar com gamepad físico

### Crashes

- Verificar se há memory leaks no módulo nativo
- Verificar se núcleo é compatível com Android
- Verificar versão do Android e arquitetura do dispositivo

## Próximos Passos

1. Compilar núcleos Libretro para Android
2. Criar módulo nativo React Native
3. Implementar callbacks Libretro
4. Testar emulação com diferentes ROMs
5. Otimizar performance
6. Adicionar suporte a cheats e patches

## Referências

- [Libretro Documentation](https://docs.libretro.com/)
- [RetroArch Source Code](https://github.com/libretro/RetroArch)
- [React Native Native Modules](https://reactnative.dev/docs/native-modules-android)
- [Android NDK Documentation](https://developer.android.com/ndk)

---

**Desenvolvido pela Deep Darkness Studios**
