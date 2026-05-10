/**
 * Deep Emule 2026 - Sistema de Shaders Nativo (C++)
 * @description Filtros CRT e Distorção de Tubo via OpenGL ES
 */

#ifndef SHADERS_NATIVE_H
#define SHADERS_NATIVE_H

const char* CRT_VERTEX_SHADER = R"(
    attribute vec4 aPosition;
    attribute vec2 aTexCoord;
    varying vec2 vTexCoord;
    void main() {
        gl_Position = aPosition;
        vTexCoord = aTexCoord;
    }
)";

const char* CRT_FRAGMENT_SHADER = R"(
    precision mediump float;
    varying vec2 vTexCoord;
    uniform sampler2D uTexture;
    uniform vec2 uResolution;

    void main() {
        // Simulação de Scanlines (Linhas de varredura)
        float scanline = sin(vTexCoord.y * uResolution.y * 3.1415) * 0.1 + 0.9;

        // Distorção de Tubo (Curvatura)
        vec2 uv = vTexCoord * 2.0 - 1.0;
        uv *= 1.0 + pow(length(uv) * 0.2, 2.0);
        uv = (uv + 1.0) * 0.5;

        if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) {
            gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0);
        } else {
            vec4 color = texture2D(uTexture, uv);
            gl_FragColor = vec4(color.rgb * scanline, 1.0);
        }
    }
)";

#endif
