# Arquitetura de Emulador Multi-Sistema com Libretro

## Visão Geral

A arquitetura do emulador segue um padrão em camadas que separa a interface de usuário da lógica de
emulação:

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

## Camadas

### 1. Interface de Usuário (React Native)

- Componentes de telas (Home, Biblioteca, Configurações, Emulador)
- Controles virtuais e menu de pausa
- Navegação entre telas
- Feedback visual e haptics

### 2. Contexto de Emulação (TypeScript)

- Gerencia estado global da emulação
- Fornece hooks para componentes
- Sincroniza configurações
- Persiste dados em AsyncStorage

### 3. Gerenciador de Emulador (TypeScript)

- Interface com módulo nativo
- Gerencia ciclo de vida do jogo
- Controla saves e loads
- Monitora performance (FPS)

### 4. Módulo Nativo (C/C++)

- Carrega e executa núcleos Libretro
- Renderiza vídeo
- Processa áudio
- Recebe input do usuário

## Fluxo de Dados

### Iniciar Jogo

```
Usuário toca "Jogar"
  ↓
Tela de Emulador abre
  ↓
useEmulacao().iniciarJogo(rom, nucleo)
  ↓
GerenciadorEmulador.iniciarJogo()
  ↓
Módulo Nativo carrega núcleo
  ↓
Núcleo carrega ROM
  ↓
Loop de emulação inicia
  ↓
Frames renderizados na tela
```

### Salvar Estado

```
Usuário toca "Pausar"
  ↓
Menu de pausa abre
  ↓
Usuário toca "Salvar"
  ↓
useEmulacao().salvarEstado(slot)
  ↓
Módulo Nativo salva estado
  ↓
AsyncStorage registra metadados
  ↓
Confirmação exibida
```

## Núcleos Libretro Suportados

| Sistema          | Núcleo          | Arquivo                       | Extensões        |
|------------------|-----------------|-------------------------------|------------------|
| NES              | Nestopia        | `nestopia_libretro.so`        | .nes, .zip       |
| Master System    | Genesis Plus GX | `genesis_plus_gx_libretro.so` | .sms, .zip       |
| Mega Drive       | Genesis Plus GX | `genesis_plus_gx_libretro.so` | .md, .gen, .zip  |
| SNES             | bsnes           | `bsnes_libretro.so`           | .sfc, .smc, .zip |
| Sega CD          | Genesis Plus GX | `genesis_plus_gx_libretro.so` | .cue, .iso, .zip |
| Neo Geo          | FinalBurn Neo   | `fbalpha2012_libretro.so`     | .zip, .7z        |
| Nintendo 64      | Mupen64Plus     | `mupen64plus_libretro.so`     | .z64, .n64, .zip |
| PlayStation 1    | Mednafen PSX    | `mednafen_psx_libretro.so`    | .cue, .iso, .zip |
| Game Boy         | Gambatte        | `gambatte_libretro.so`        | .gb, .gbc, .zip  |
| Game Boy Advance | mGBA            | `mgba_libretro.so`            | .gba, .zip       |
| PSP              | PPSSPP          | `ppsspp_libretro.so`          | .iso, .cso, .zip |

## Estrutura de Diretórios

```
projeto-emulador/
├── app/
│   ├── (tabs)/
│   │   ├── _layout.tsx          # Layout das abas
│   │   ├── index.tsx            # Tela inicial
│   │   ├── biblioteca.tsx       # Biblioteca de jogos
│   │   └── configuracoes.tsx    # Configurações
│   ├── _layout.tsx              # Layout raiz
│   ├── detalhes-jogo.tsx        # Detalhes do jogo
│   └── emulador.tsx             # Tela de emulação
├── components/
│   ├── screen-container.tsx     # Container com SafeArea
│   ├── haptic-tab.tsx           # Botão de aba com haptics
│   └── ui/
│       └── icon-symbol.tsx      # Mapeamento de ícones
├── hooks/
│   ├── use-colors.ts            # Hook de cores do tema
│   ├── use-color-scheme.ts      # Hook de modo escuro/claro
│   └── use-auth.ts              # Hook de autenticação
├── lib/
│   ├── libretro-emulador.ts     # Gerenciador Libretro
│   ├── contexto-emulacao.tsx    # Contexto de emulação
│   ├── utils.ts                 # Funções utilitárias
│   └── theme-provider.tsx       # Provedor de tema
├── assets/
│   └── images/
│       ├── icon.png             # Ícone principal
│       ├── splash-icon.png      # Ícone splash
│       ├── favicon.png          # Favicon
│       ├── android-icon-foreground.png
│       └── android-icon-background.png
├── android/
│   └── app/src/main/
│       ├── java/com/emulador/
│       │   ├── EmuladorModule.java
│       │   ├── LibretroCore.java
│       │   └── SaveStateManager.java
│       ├── jni/
│       │   ├── Android.mk
│       │   ├── Application.mk
│       │   └── emulador.c
│       └── assets/libretro/
│           ├── nestopia_libretro.so
│           ├── genesis_plus_gx_libretro.so
│           └── ... (outros núcleos)
├── app.config.ts                # Configuração Expo
├── theme.config.js              # Paleta de cores
├── tailwind.config.js           # Configuração Tailwind
├── package.json                 # Dependências
└── README.md                    # Documentação
```

## Paleta de Cores (Cyberpunk Neon)

| Cor                | Hex       | Uso                   |
|--------------------|-----------|-----------------------|
| Primária (Cyan)    | `#00F0FF` | Botões, destaques     |
| Secundária (Verde) | `#00FF33` | Elementos secundários |
| Fundo              | `#0A0A0A` | Background principal  |
| Superfície         | `#1A1A2E` | Cards, modais         |
| Texto              | `#FFFFFF` | Texto principal       |
| Muted              | `#808080` | Texto secundário      |
| Erro               | `#FF0000` | Estados de erro       |

## Mapeamento de Controles

Os controles virtuais mapeiam para inputs Libretro:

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

O módulo nativo implementa callbacks necessários:

- `video_callback()` - Renderização de vídeo
- `audio_callback()` - Processamento de áudio
- `input_state_callback()` - Leitura de input
- `log_callback()` - Logging de mensagens

## Otimizações de Performance

1. **Frame Skipping** - Pular frames quando necessário
2. **Upscaling** - Melhorar qualidade gráfica
3. **Throttling de Áudio** - Sincronizar com vídeo
4. **Cache de Shader** - Compilar shaders uma única vez
5. **Gerenciamento de Memória** - Liberar recursos não utilizados
