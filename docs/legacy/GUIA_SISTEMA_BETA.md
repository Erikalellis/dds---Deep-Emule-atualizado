# 🔑 Guia do Sistema Beta e Distribuição

O Deep Emule Beta 2026 utiliza um sistema de validação de acesso exclusivo para 50 testadores.

## 1. Funcionamento
O aplicativo inicia bloqueado na tela `BetaScreen`. Para liberar o uso, o testador deve inserir um dos 50 códigos de 16 caracteres.
- **Validação**: Feita via Firebase Realtime Database.
- **Persistência**: Uma vez validado, o acesso é salvo no `AsyncStorage` do celular.

## 2. Gerenciamento de Códigos
- **Script Gerador**: `generate_codes.js` na raiz.
- **Lista para Testadores**: `beta_codes.txt`.
- **Banco de Dados**: `docs/master/firebase_import.json` contém o formato pronto para importar no Firebase.

## 3. Configuração do Firebase
Para que a validação funcione em novos aparelhos:
1. Crie um projeto no Firebase.
2. Ative o **Realtime Database**.
3. Importe o arquivo `firebase_import.json` na raiz do banco.
4. Atualize a URL em `lib/betaAccess.ts`:
   ```typescript
   const FIREBASE_DB_URL = 'https://SEU-PROJETO.firebaseio.com/betaCodes';
   ```

## 4. Distribuição
O APK gerado via `assembleRelease` pode ser enviado diretamente aos testadores (via Drive, Telegram, etc). Eles precisarão de um código da lista `beta_codes.txt` para jogar.
