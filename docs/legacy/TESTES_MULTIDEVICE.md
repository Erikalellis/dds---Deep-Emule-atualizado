# 📱 Guia de Testes Multi-Dispositivo - Deep Emule

**Objetivo**: Validar compatibilidade com Android 7.0 até 15.x em diferentes tamanhos de tela

---

## 🎯 Matriz de Testes Recomendada

### MÍNIMO (2-3 Devices)

```
Device A: Android 10, Phone 6", Snapdragon mid-range
Device B: Android 12, Phone 6.5", Snapdragon high-end
Device C: Android 7 ou 8, Phone 5", antiga ARM
```

### IDEAL (5+ Devices)

```
Device A: API 24 (Android 7.0)   - Phone 5" - 1920x1080 - ARM
Device B: API 28 (Android 9)     - Phone 6" - 2340x1080 - Snapdragon
Device C: API 29 (Android 10)    - Phone 6" - 2340x1080 - Exynos
Device D: API 31 (Android 12)    - Phone 6.5" - 2400x1080 - Snapdragon
Device E: API 34 (Android 14)    - Phone 6.7" - 2796x1290 - A17
Device F: Tablet 10" - API 31    - 2560x1600 - Snapdragon
```

---

## 📋 TESTE 1: Permissões e Inicialização

### Procedimento

1. Desinstalar app completamente
   ```bash
   adb uninstall com.deepdarkness.deepemule
   ```

2. Instalar APK limpo
   ```bash
   npm run android
   ```

3. Observar:
    - [ ] Splash screen aparece
    - [ ] Dialog de permissões aparece
    - [ ] App não trava ao solicitar
    - [ ] Funcionaria mesmo após negar permissão? (Deve abrir, sugerir ir a Settings)

4. Conceder permissões

5. App deve:
    - [ ] Abrir telaInicial sem erros
    - [ ] Mostrar "Biblioteca vazia" ou ROMs preload
    - [ ] Console não mostrar erros críticos

### Comando para ver erros

```bash
adb logcat | grep -E "(Error|Exception|FATAL|RuntimeException)"
```

---

## 📋 TESTE 2: Layout e Rotação

### Procedimento - Portrait

```
1. Abra app em portrait
   - [ ] Status bar não sobrepõe conteúdo
   - [ ] Bottom navigation visível
   - [ ] Texto legível
   - [ ] Sem scroll horizontal
   
2. Teste cada aba
   - [ ] Tela Inicial (com recent games)
   - [ ] Biblioteca (lista de ROMs)
   - [ ] Configurações
```

### Procedimento - Landscape

```
1. Rode device 90°
   - [ ] Layout reajusta automaticamente
   - [ ] Nada foi cortado
   - [ ] Bottom nav pode mudar para side nav
   - [ ] Scroll ainda funciona
   
2. Teste novamente cada aba
```

### Procedimento - Foldable (se aplicável)

```
1. Abra app em modo half-screen
   - [ ] Não quebra
   - [ ] UI se adapta
   
2. Unfold para full screen
   - [ ] Volta ao normal
```

---

## 📋 TESTE 3: Compatibilidade de ROMs

### Preparação

Antes do teste, adicione 1 ROM de cada tipo:

```
Roms/roms nes/
├── [NES] Super Mario Bros. (U).zip

Roms/roms snes/
├── [SNES] The Legend of Zelda - A Link to the Past (U).zip

Roms/roms gameboy advance/
├── [GBA] Pokemon - Fire Red Version (U).zip
```

### Teste - Carregar ROM

```
1. Ir para Biblioteca
2. Selecionar sistema (ex: NES)
3. ROM deve aparecer com:
   - [ ] Capa/Thumbnail
   - [ ] Nome do jogo correto
   - [ ] Tamanho do arquivo
   
4. Tocar ROM → Tela de Detalhes
   - [ ] Imagem grande mostra
   - [ ] Descrição carrega (ou fallback genérico)
   - [ ] Botão "Jogar" destacado
```

### Teste - Iniciar Emulação

```
1. Tocar "Jogar"
2. Tela de emulador abre
   - [ ] Núcleo carrega (~2-5s)
   - [ ] ROM executa (vê o jogo rodando)
   - [ ] Menu de pausa funciona
   - [ ] Botões de controle aparecem
   
3. Testar controles
   - [ ] D-Pad (cima/baixo/esq/dir)
   - [ ] Botões (A/B/X/Y)
   - [ ] Start/Select
   - [ ] Pause funciona
   
4. Abrir menu de Saves
   - [ ] Salvar estado (slot 1)
   - [ ] Verificar arquivo foi criado
   - [ ] Volta para emulação
   
5. Parar e voltar
   - [ ] Botão voltar sai do emulador
   - [ ] Volta para Biblioteca sem erros
```

---

## 📋 TESTE 4: Performance e Bateria

### Teste de FPS (com emulação rodando)

```
1. Ir para Emulador
2. Iniciar um jogo
3. Deixar rodando 5 minutos
4. Observar:
   - [ ] FPS estável (não cai abruptamente)
   - [ ] Sem stuttering perceptível
   - [ ] Áudio sincronizado com vídeo
   - [ ] Device não esquenta muito
```

### Teste de Consumo de RAM

```bash
# Terminal
adb shell dumpsys meminfo com.deepdarkness.deepemule

# Valores esperados:
# - Inicial: 80-150 MB
# - Com jogo rodando: 200-400 MB
# - Não deve crescer em loop (memory leak)
```

### Teste de Bateria (30 min)

```
1. Carregar dispositivo 100%
2. Deixar emulador rodando 30 minutos
3. Ver consumo:
   - [ ] Queda de bateria ~30% em 30 min (normal)
   - [ ] Device não superaquece
   - [ ] Sem throttling de performance
```

---

## 📋 TESTE 5: Conectividade

### WiFi

```
1. Conectar em WiFi 2.4GHz
   - [ ] Metadados carregam da API
   - [ ] Capas baixam corretamente
   
2. Conectar em WiFi 5GHz
   - [ ] Sem problemas
   
3. Desligar WiFi
   - [ ] App mostra offline
   - [ ] USA cache local
```

### Mobile Data (4G/5G)

```
1. Desligar WiFi, usar dados móveis
   - [ ] Metadados carregam devagar, mas carregam
   - [ ] Timeout não mata app
```

### Offline (Modo avião)

```
1. Ativar modo avião
   - [ ] App não trava
   - [ ] Usa apenas cache local
   - [ ] Mostrar mensagem "Offline"
```

### Conexão Intermitente

```
1. Ativar/desativar WiFi rapidamente 5x
   - [ ] App não trava
   - [ ] Sem crashes
   - [ ] Reconecta ao término
```

---

## 📋 TESTE 6: Armazenamento

### Espaço em Disco Suficiente (>5GB)

```
1. App abre: ✅ Normal
2. Adicionar ROMs: ✅ Sem problemas
3. Salvar estado: ✅ Sem problemas
```

### Armazenamento Baixo (500MB - 1GB)

```
1. Liberar espaço em disco
2. App abre: ✅ Deve avisar
3. Adicionar ROM grande: ❌ Mostrar erro adequado (não crash)
4. Mensagem: "Espaço insuficiente"
```

### Armazenamento Crítico (<50MB)

```
1. Disco quase cheio
2. App abre: ⚠️ Aviso crítico
3. Não permitir salvamentos
4. Oferecer limpeza de cache
```

### Cartão SD vs Armazenamento Interno

```
1. Movimento de ROMs entre SD e interno
   - [ ] Funciona
   - [ ] Sem erros
   - [ ] App reconhece em ambos locais
```

---

## 📋 TESTE 7: Diferentes Densidades de Pixel

### Tela com DPI Normal (320 DPI)

```
[ ] Ícones legíveis
[ ] Botões tamanho OK
[ ] Sem pixelização
```

### Tela com DPI Alta (480 DPI)

```
[ ] Ícones não ficam muito pequenos
[ ] Text renders bem
```

### Tela com DPI Ultra-Alta (600 DPI+)

```
[ ] Não fica ilegível
[ ] Scaling funciona
```

---

## 📋 TESTE 8: Controles

### Touchscreen

```
[ ] Todos os botões respondem ao toque
[ ] Sem lag de input
[ ] D-Pad intuitivo
[ ] Botões não se sobrepõem
```

### Controle Bluetooth Genérico

```
1. Parear controle pelo Bluetooth Settings
2. Em emulador:
   - [ ] D-Pad funciona
   - [ ] Botões A/B/X/Y mapeados
   - [ ] L1/L2/R1/R2 funcionam
   - [ ] Start/Select funcionam
   - [ ] Analógicos funcionam (se suportados)

# Verificar mapeamento:
adb shell getevent
# Pressione botões e veja evento
```

### Controle Xbox/PS4 (Se quiser suportar)

```
[ ] Xbox controle: Funciona mapeamento padrão?
[ ] PS4 controle: Funciona mapeamento padrão?
```

---

## 📋 TESTE 9: Acessibilidade

### Tamanho de Fonte

```
Configurações do Android → Tamanho da Letra
[ ] Pequeno: Legível?
[ ] Padrão: OK?
[ ] Grande: UI não quebra?
[ ] Muito Grande: Ainda funciona?
```

### Layout com Gestos

```
1. Android 10+: Desabilite buttons de navegação
   - [ ] Gestos de voltar funcionam
   - [ ] Gestos de home funcionam
   - [ ] App responde corretamente
```

---

## 📋 TESTE 10: Crashes e Erros

### Monitorar Console

```bash
adb logcat > logs.txt
# Deixar rodando durante todos testes

# Depois procure por:
grep -i "crash\|exception\|fatal\|error" logs.txt
```

### Teste de Stress

```
1. Abrir/Fechar app 10x rapidamente
   - [ ] Sem crashes
   
2. Navegar entre abas 20x rapidamente
   - [ ] Sem freezes
   
3. Iniciar/Parar emulação 5x
   - [ ] Sem memory leaks
   - [ ] RAM volta ao normal
```

---

## 📝 Template de Relatório

Para cada device, preencha:

```markdown
## Device: [Nome/Modelo]
- **Android API**: 
- **Tamanho Tela**: 
- **Processador**: 
- **RAM**: 
- **Armazenamento**: 

### Testes
- [ ] Permissões: ✅/⚠️/❌ [comentário]
- [ ] Layout portrait: ✅/⚠️/❌
- [ ] Layout landscape: ✅/⚠️/❌
- [ ] ROM aparece: ✅/⚠️/❌
- [ ] Emulação funciona: ✅/⚠️/❌ [FPS]
- [ ] Áudio OK: ✅/⚠️/❌
- [ ] Controles OK: ✅/⚠️/❌
- [ ] Nenhum crash: ✅/⚠️/❌
- [ ] Offline funciona: ✅/⚠️/❌
- [ ] RAM estável: ✅/⚠️/❌ [MB usage]

### Problemas encontrados
1. [Descrição]
   - Erro: [stack trace ou comportamento]
   - Dispositivo específico: Sim/Não
   - Severidade: Critical/High/Medium/Low

### Notas
...
```

---

## 🔧 Debugar com ADB Avançado

### Ver Logcat com Filtro

```bash
# Apenas app nosso
adb logcat com.deepdarkness.deepemule:V *:S

# Com timestamp
adb logcat -v threadtime

# Salvar em arquivo
adb logcat > app_log.txt
```

### Debugar Performance

```bash
# Profiler
adb shell dumpsys gfxinfo com.deepdarkness.deepemule

# Memória detalhada
adb shell dumpsys meminfo --file /data/meminfo.log

# Processador/Térmico
adb shell cat /proc/stat
```

### Simular Devices Diferentes

```bash
# Se usar emulator do Android Studio
emulator -avd Pixel_6_API_31
emulator -avd Pixel_Tablet_API_34
emulator -avd Nexus_S_API_24  # Antigo
```

---

## 📊 Matriz de Checagem Final

| Teste       | Phone 5" | Phone 6.5" | Tablet | API 24 | API 34 | Status |
|-------------|----------|------------|--------|--------|--------|--------|
| Permissões  | ✅        | ✅          | ✅      | ✅      | ✅      | PASS   |
| Layout      | ✅        | ✅          | ✅      | ✅      | ✅      | PASS   |
| ROM         | ✅        | ✅          | ⚠️     | ❓      | ✅      | REVIEW |
| Emulação    | ✅        | ✅          | ✅      | ❓      | ✅      | PASS   |
| Áudio       | ✅        | ✅          | ⚠️     | ❓      | ✅      | REVIEW |
| Controles   | ✅        | ✅          | ✅      | ✅      | ✅      | PASS   |
| Performance | ✅        | ✅          | ✅      | ⚠️     | ✅      | PASS   |
| Offline     | ✅        | ✅          | ✅      | ✅      | ✅      | PASS   |
| Crashes     | ✅        | ✅          | ✅      | ✅      | ✅      | PASS   |

**Legend**: ✅ Pass | ⚠️ Warning | ❌ Fail | ❓ Not tested

---

## 🎖️ Certificação de Compatibilidade

Quando passar em todos testes:

```
✅ COMPATÍVEL COM:
  - Android 7.0 - 15.x
  - Phones 5" - 7"
  - Tablets 7" - 12"
  - Processadores: ARM, Snapdragon, Exynos, A17
  - Com/sem notch
  - Landscape/Portrait
  
✅ SUPORTS:
  - NES, SNES, Genesis, N64, PS1, GBA, GB/C, PCE
  - Touchscreen e Controle Bluetooth
  - Online (WiFi/Mobile) e Offline
  
✅ PERFORMANCE:
  - RAM: <400MB em idle, <500MB em game
  - CPU: <80% usage durante emulação
  - FPS: 60fps estável ou target do jogo
```

---

**Tempo estimado**: 2-3 horas por device  
**Total para 5 devices**: 10-15 horas

Recomendado fazer todos testes antes de release pública!

