# Sistema de Metadados - Deep-Emule

Este sistema foi implementado para transformar a biblioteca de ROMs em uma interface visual rica,
semelhante a serviços de streaming.

## 🏗 Estrutura de Arquivos

- `/services/metadataService.ts`: Integração com a API TheGamesDB.
- `/services/cacheService.ts`: Gerenciamento de cache local via AsyncStorage.
- `/services/metadataOrchestrator.ts`: Lógica de decisão (Cache vs API).
- `/services/romScanner.ts`: Escaneamento de arquivos no sistema de arquivos do Android.
- `/utils/stringUtils.ts`: Limpeza e normalização de nomes de arquivos de ROMs.

## 🚀 Funcionalidades

1. **Identificação Inteligente**: O sistema remove automaticamente tags como `(USA)`, `(Europe)`,
   `[!]` e extensões para buscar o nome correto do jogo.
2. **Cache Agressivo**: Os metadados são salvos localmente após a primeira busca, garantindo que a
   biblioteca carregue instantaneamente nas próximas vezes.
3. **Processamento Sequencial**: Para garantir a performance e não sobrecarregar a memória ou a API,
   as ROMs são processadas uma a uma durante o escaneamento inicial.
4. **Interface "Netflix"**: A tela de biblioteca agora exibe capas de alta qualidade e nomes limpos,
   com fallbacks elegantes para quando os metadados não são encontrados.

## 🛠 Como Usar

O sistema já está integrado na tela de **Biblioteca**. Ele busca automaticamente por arquivos nas
seguintes extensões dentro da pasta de documentos do app:
`.nes, .sfc, .smc, .md, .bin, .gb, .gbc, .gba, .iso, .pbp`

### Próximos Passos Sugeridos

- **API Key**: Para resultados reais da API TheGamesDB, insira sua chave no arquivo
  `metadataService.ts`.
- **Hash Matching**: O sistema está preparado para evoluir para busca por Hash (CRC/MD5) para
  precisão de 100%.
