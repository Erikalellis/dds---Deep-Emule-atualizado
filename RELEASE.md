# do 🚀 How to Release — Deep-Emule

## Fluxo de work (dia a dia)

```
Push para [master/main/develop]
  → GitHub Actions roda automaticamente
  → APK Debug gerado e disponível em "Actions → Artifacts"
```

```
Criar uma tag Git  →  GitHub Actions gera APK Release + publica GitHub Release público
```

---

## Criar uma nova versão (release)

### 1. Atualizar `package.json`
```jsonc
{
  "version": "1.1.0"   // ← incremente aqui (semver)
}
```

### 2. Commitar as mudanças
```bash
git add .
git commit -m "chore: bump version to 1.1.0"
```

### 3. Criar a tag
```bash
git tag v1.1.0
git push origin master --tags
```

Isso é suficiente. O GitHub Actions vai:
- Compilar o APK Release
- Criar automaticamente um "Release" no GitHub com o APK anexado

---

## Arquivos que NÃO vão para o repositório

| Pasta | Motivo | Como obter |
|---|---|---|
| `cores-pack/` | ~2 GB de binários Libretro | Baixar do site oficial do RetroArch |
| `bios-pack/` | ~120 MB, possível copyright | Extrair do hardware original |

> **Documentar no app** onde o usuário deve colocar esses arquivos após instalar o APK.

### Novo fluxo recomendado (on-demand)

- Nao versionar `bios-pack/` e `cores-pack/`.
- O app baixa core/BIOS apenas quando o jogo realmente precisar.
- O primeiro boot de um sistema com BIOS obrigatoria exige internet.
- Embutir apenas ROMs de exemplo por sistema para manter APK menor.

---

## Estrutura de pastas no GitHub

```
deep-emule/
├── .github/
│   └── workflows/
│       └── build-apk.yml    ← CI/CD aqui!
├── android/                 ← código nativo Android
├── app/                     ← telas React Native
├── components/              ← componentes
├── services/                ← metadata, cache, scanner
└── ...                      ← resto do código
```

---

## Secrets necessários no GitHub (futuro — APK assinado)

Para gerar um APK **Release assinado** com sua keystore:

1. Gere a keystore:
   ```bash
   keytool -genkey -v -keystore deep-emule.jks -alias deep-emule \
           -keyalg RSA -keysize 2048 -validity 10000
   ```

2. Adicione ao GitHub → **Settings → Secrets → Actions**:
   | Secret | Valor |
   |---|---|
   | `KEYSTORE_BASE64` | `base64 -i deep-emule.jks` |
   | `KEYSTORE_PASSWORD` | sua senha da keystore |
   | `KEY_ALIAS` | `deep-emule` |
   | `KEY_PASSWORD` | sua senha da key |

3. Atualize o workflow para usar a keystore — veja o template em [react-native docs](https://reactnative.dev/docs/signed-apk-android).

 