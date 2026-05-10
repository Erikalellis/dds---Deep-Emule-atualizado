# 🔄 Sistema de Atualização e Ativação - Deep Emule v3.0

Este documento descreve como o Deep Emule gerencia novas versões e a ativação de dispositivos.

## 1. Ativação e Bloqueio (Anti-Pirataria/Beta)
Para proteger o app e gerenciar os testadores, usamos um sistema de **Device Fingerprinting** vinculado ao Firebase.

### Como funciona:
1. **Primeiro Acesso**: O app gera um ID único para o hardware do celular.
2. **Validação de Código**: O usuário insere o código beta (16 dígitos).
3. **Vínculo**: O Firebase registra: `Código <-> DeviceID`. 
   - *Nota: Um código só pode ser usado em um único aparelho.*
4. **Lista Negra (Blacklist)**: Podemos bloquear dispositivos específicos ou revogar códigos diretamente pelo console do Firebase.

## 2. Atualizações Automáticas
Como o Deep Emule é distribuído via APK (fora da Play Store), implementamos um verificador de versão nativo.

### Fluxo de Update:
1. **Check**: Ao iniciar, o app consulta `update.json` no servidor (GitHub/Firebase).
2. **Comparação**: Se `versionCode` no servidor > `versionCode` local:
3. **Notificação**: Um modal cyberpunk avisa sobre a nova versão e as mudanças (Changelog).
4. **Download**: O app baixa o novo APK e solicita permissão para instalar.

## 3. Configuração para o Desenvolvedor
Para lançar uma nova atualização:
1. Gere o novo APK.
2. Suba para o servidor de arquivos.
3. Atualize o arquivo `update.json`:
   ```json
   {
     "latestVersion": "3.1.0",
     "versionCode": 31,
     "apkUrl": "https://link-do-seu-apk.apk",
     "releaseNotes": "Novo motor de PS1 e correções de áudio."
   }
   ```

## 4. Próximos Passos de Implementação
- [ ] Integrar `react-native-device-info` para IDs reais.
- [ ] Criar o componente `UpdateModal.tsx`.
- [ ] Configurar a regra de segurança do Firebase para impedir reuso de códigos.
