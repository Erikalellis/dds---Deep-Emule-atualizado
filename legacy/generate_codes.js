#!/usr/bin/env node
/**
 * Deep Emule 2026 - Gerador de Códigos Beta
 * Gera 50 códigos únicos de 16 caracteres para distribuição limitada
 *
 * Uso: node generate_codes.js
 */

const fs = require('fs');
const crypto = require('crypto');

// ==================== CONFIGURAÇÕES ====================
const QUANTIDADE = 50;
const TAMANHO_CODIGO = 16;
const ARQUIVO_SAIDA = 'beta_codes.json';
const ARQUIVO_TEXTO = 'beta_codes.txt';
const ARQUIVO_FIREBASE = 'firebase_import.json';

function gerarCodigo() {
    const hex = crypto.randomBytes(TAMANHO_CODIGO / 2).toString('hex').toUpperCase();
    return hex.match(/.{4}/g).join('-');
}

function main() {
    console.log('\n🚀 Gerando códigos beta para Deep Emule...\n');

    const codigos = new Set();
    while (codigos.size < QUANTIDADE) {
        codigos.add(gerarCodigo());
    }

    const listaCodigos = Array.from(codigos);

    // 1. Salvar JSON Completo
    const jsonData = {
        generatedAt: new Date().toISOString(),
        codes: listaCodigos.map(code => ({
            code: code.replace(/-/g, ''),
            displayCode: code,
            used: false
        }))
    };
    fs.writeFileSync(ARQUIVO_SAIDA, JSON.stringify(jsonData, null, 2));

    // 2. Salvar TXT para envio
    let txtContent = "CÓDIGOS DE ACESSO BETA - DEEP EMULE 2026\n\n";
    listaCodigos.forEach((c, i) => {
        txtContent += `${(i+1).toString().padStart(2)}. ${c}\n`;
    });
    fs.writeFileSync(ARQUIVO_TEXTO, txtContent);

    // 3. Gerar arquivo de importação Firebase
    const firebaseData = {};
    listaCodigos.forEach(code => {
        firebaseData[code.replace(/-/g, '')] = {
            used: false,
            createdAt: new Date().toISOString()
        };
    });
    fs.writeFileSync(ARQUIVO_FIREBASE, JSON.stringify({ betaCodes: firebaseData }, null, 2));

    console.log(`✅ ${QUANTIDADE} códigos gerados com sucesso!`);
    console.log(`├─ ${ARQUIVO_TEXTO} (Para enviar aos testadores)`);
    console.log(`└─ ${ARQUIVO_FIREBASE} (Para importar no Firebase Realtime Database)`);

    console.log('\nTop 5 códigos para teste imediato:');
    listaCodigos.slice(0, 5).forEach(c => console.log(` - ${c}`));
}

main();
