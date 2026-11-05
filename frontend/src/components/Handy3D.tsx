import { useEffect, useRef, useState } from 'react'
import { corDoFundo, EXPRESSOES, FUNDOS, linear, PELES, SAPATOS, useAparenciaStore } from '../lib/aparencia'

export type EstadoHandy = 'parado' | 'pensando' | 'feliz' | 'agendou' | 'entrada'

/**
 * O Handy em 3D, desenhado em tempo real com WebGL2 (ray marching de campos de distância).
 * A união suave das formas dá o aspecto "inflado" das ilustrações, sem modelo nem biblioteca 3D.
 * A pose é calculada aqui no JS, a cada quadro, e chega ao shader por uniforms.
 */
const VERTEX = `#version 300 es
void main() {
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`

const FRAGMENT = `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform vec3 uCorpo;
uniform mat3 uRot;
uniform vec3 uBase[5];
uniform vec3 uPonta[5];
uniform vec3 uJoelho[2];
uniform vec3 uPe[2];
uniform vec2 uOlhar;
uniform float uPisca;
uniform float uCal;
uniform float uCalY;
uniform float uZoom;
uniform float uCamY;
uniform float uCamX;
uniform float uTempo;
// Personalização: fundo (cor de cima, de baixo e tipo), cor da luva, acessórios ligados e a cor deles
uniform vec3 uFundoA;
uniform vec3 uFundoB;
uniform float uFundoTipo;
uniform vec3 uPele;
uniform vec4 uAcess;
uniform vec3 uCorAcess;
// Humor (0 contente, 1 feliz, 2 triste, 3 com raiva, 4 chorando, 5 surpreso, 6 apaixonado, 7 sonolento)
uniform float uExpressao;
// Calçado (0 descalço, 1 tênis, 2 botas, 3 social, 4 chinelo) e a cor dele
uniform float uSapato;
uniform vec3 uCorSapato;
out vec4 saida;

const float PISO = -1.02;
const float RAIO_BASE[5] = float[5](0.23, 0.2, 0.205, 0.2, 0.2);
const float RAIO_PONTA[5] = float[5](0.15, 0.14, 0.16, 0.15, 0.15);

float smin(float a, float b, float k) {
  float h = max(k - abs(a - b), 0.0) / k;
  return min(a, b) - h * h * k * 0.25;
}
float capsula(vec3 p, vec3 a, vec3 b, float r) {
  vec3 pa = p - a, ba = b - a;
  float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
  return length(pa - ba * h) - r;
}
// Cone arredondado: afina da base (r1) até a ponta (r2) sem emenda entre as partes
float dedo(vec3 p, vec3 a, vec3 b, float r1, float r2) {
  vec3 ba = b - a;
  float l2 = dot(ba, ba), rr = r1 - r2, a2 = l2 - rr * rr, il2 = 1.0 / l2;
  vec3 pa = p - a;
  float y = dot(pa, ba), z = y - l2;
  vec3 w = pa * l2 - ba * y;
  float x2 = dot(w, w), y2 = y * y * l2, z2 = z * z * l2;
  float k = sign(rr) * rr * rr * x2;
  if (sign(z) * a2 * z2 > k) return sqrt(x2 + z2) * il2 - r2;
  if (sign(y) * a2 * y2 < k) return sqrt(x2 + y2) * il2 - r1;
  return (sqrt(x2 * a2 * il2) + y * rr) * il2 - r1;
}
float elipsoide(vec3 p, vec3 r) {
  float k0 = length(p / r), k1 = length(p / (r * r));
  return k0 * (k0 - 1.0) / k1;
}
float cilindro(vec3 p, float r, float h) {
  vec2 d = abs(vec2(length(p.xz), p.y)) - vec2(r, h);
  return min(max(d.x, d.y), 0.0) + length(max(d, 0.0));
}
float anel(vec3 p, float raio, float espessura) {
  return length(vec2(length(p.xy) - raio, p.z)) - espessura;
}
// Arco de raio r em volta do eixo +y de v, abrindo ang radianos para cada lado
float arco(vec2 v, float ang, float r) {
  v.x = abs(v.x);
  vec2 sc = vec2(sin(ang), cos(ang));
  return (sc.y * v.x > sc.x * v.y) ? length(v - sc * r) : abs(length(v) - r);
}
float dot2(vec2 v) { return dot(v, v); }
// Coração 2D (ponta em (0,0), altura ~1)
float coracao(vec2 p) {
  p.x = abs(p.x);
  if (p.y + p.x > 1.0) return sqrt(dot2(p - vec2(0.25, 0.75))) - sqrt(2.0) / 4.0;
  return sqrt(min(dot2(p - vec2(0.0, 1.0)), dot2(p - 0.5 * max(p.x + p.y, 0.0)))) * sign(p.x - p.y);
}
float caixa(vec3 p, vec3 b, float r) {
  vec3 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0) - r;
}

vec3 paraCalendario(vec3 p) {
  vec3 c = p - vec3(1.2, 0.28 + uCalY, 0.0);
  float a = 0.28, s = sin(a), k = cos(a);
  c.xz = mat2(k, -s, s, k) * c.xz;
  return c / max(uCal, 0.001);
}

// x = distância, y = material (0 corpo, 1 olho, 2 boca/sobrancelha, 3 calendário, 4 argola, 5 visto, 6 acessório, 7 escuro,
// 8 calçado, 9 branco, 10 lágrima, 12 coração)
vec2 mapa(vec3 p) {
  vec3 q = uRot * (p - uCorpo);
  // Palma achatada, larga no alto e afunilando embaixo. Os dedos não se fundem entre si, para não criar membrana.
  float palma = smin(elipsoide(q - vec3(0.05, 0.08, 0.0), vec3(0.60, 0.36, 0.21)),
                     elipsoide(q - vec3(0.0, -0.24, 0.0), vec3(0.60, 0.45, 0.22)), 0.3);
  vec3 achatado = q * vec3(1.0, 1.0, 1.1);
  float dedos = 1e3;
  for (int i = 1; i < 5; i++) {
    dedos = min(dedos, dedo(achatado, uBase[i] * vec3(1.0, 1.0, 1.1), uPonta[i] * vec3(1.0, 1.0, 1.1), RAIO_BASE[i], RAIO_PONTA[i]));
  }
  // Os dedos nascem de dentro da palma: o V entre eles é onde um encontra o outro, e a fusão com a palma não o preenche.
  float polegar = dedo(achatado, uBase[0] * vec3(1.0, 1.0, 1.1), uPonta[0] * vec3(1.0, 1.0, 1.1), RAIO_BASE[0], RAIO_PONTA[0]);
  float d = smin(smin(palma, polegar * 0.9, 0.12), dedos * 0.9, 0.1);
  for (int i = 0; i < 2; i++) {
    vec3 quadril = vec3(i == 0 ? -0.18 : 0.18, -0.6, 0.0);
    float perna = smin(capsula(q, quadril, uJoelho[i], 0.115), capsula(q, uJoelho[i], uPe[i], 0.11), 0.05);
    perna = smin(perna, elipsoide(q - uPe[i] - vec3(0.0, -0.035, 0.06), vec3(0.17, 0.095, 0.19)), 0.07);
    d = smin(d, perna, 0.05);
  }
  vec2 r = vec2(d, 0.0);

  // Calçados: cobrem o pé (um pouco maiores que ele), com sola
  if (uSapato > 0.5) {
    for (int i = 0; i < 2; i++) {
      vec3 pe = q - uPe[i];
      float sola = caixa(pe - vec3(0.0, -0.11, 0.05), vec3(0.19, 0.022, 0.23), 0.02);
      float cabedal;
      float matCab = 8.0, matSola = 7.0;
      if (uSapato < 1.5) { // tênis
        cabedal = elipsoide(pe - vec3(0.0, -0.035, 0.07), vec3(0.19, 0.11, 0.22));
        matSola = 9.0;
      } else if (uSapato < 2.5) { // botas: sobem pela perna
        cabedal = smin(elipsoide(pe - vec3(0.0, -0.035, 0.07), vec3(0.195, 0.115, 0.225)),
                       capsula(q, uPe[i], mix(uPe[i], uJoelho[i], 0.8), 0.14), 0.06);
      } else if (uSapato < 3.5) { // sapato social, preto e brilhante
        cabedal = elipsoide(pe - vec3(0.0, -0.04, 0.09), vec3(0.18, 0.1, 0.245));
        sola = caixa(pe - vec3(0.0, -0.115, 0.08), vec3(0.18, 0.012, 0.24), 0.012);
        matCab = 7.0;
      } else { // chinelo: sola colorida e tiras brancas
        sola = caixa(pe - vec3(0.0, -0.12, 0.05), vec3(0.2, 0.015, 0.24), 0.015);
        cabedal = min(capsula(pe, vec3(-0.15, -0.07, 0.0), vec3(0.0, -0.02, 0.16), 0.022),
                      capsula(pe, vec3(0.15, -0.07, 0.0), vec3(0.0, -0.02, 0.16), 0.022));
        matCab = 9.0;
        matSola = 8.0;
      }
      if (cabedal < r.x) r = vec2(cabedal, matCab);
      if (sola < r.x) r = vec2(sola, matSola);
    }
  }

  vec2 o = uOlhar * 0.018;
  float e = uExpressao;
  // Olhos (simétricos): q relativo ao olho de cada lado
  vec2 pOlho = vec2(abs(q.x - o.x), q.y - o.y) - vec2(0.175, -0.04);
  float olho;
  float matOlho = 1.0;
  if ((e > 0.5 && e < 1.5) || (e > 3.5 && e < 4.5)) {
    // feliz: olhos fechados em arco (^ ^); chorando: apertados (u u)
    vec2 v = pOlho - vec2(0.0, e < 1.5 ? -0.025 : 0.03);
    if (e > 3.5) v.y = -v.y;
    olho = length(vec2(arco(v, 1.0, 0.045), q.z - 0.3)) - 0.014;
    matOlho = 2.0;
  } else if (e > 5.5 && e < 6.5) {
    // apaixonado: corações que pulsam
    float tam = 0.12 * (1.0 + 0.08 * sin(uTempo * 6.0));
    float d2 = coracao(pOlho / tam + vec2(0.0, 0.55)) * tam;
    vec2 w = vec2(d2, abs(q.z - 0.29) - 0.022);
    olho = min(max(w.x, w.y), 0.0) + length(max(w, 0.0)) - 0.006;
    matOlho = 12.0;
  } else {
    vec3 raio = vec3(0.052, 0.065, 0.028);
    if (e > 4.5 && e < 5.5) raio = vec3(0.066, 0.086, 0.03); // surpreso: arregalados
    if (e > 6.5) raio.y *= 0.3;                              // sonolento: quase fechados
    if (e > 1.5 && e < 2.5) raio.y *= 0.85;                  // triste
    raio.y *= uPisca;
    olho = elipsoide(vec3(pOlho, q.z - 0.285), raio);
  }
  if (olho < r.x) r = vec2(olho, matOlho);

  // Boca conforme o humor
  vec2 m = q.xy - o;
  float boca;
  if (e < 0.5) boca = arco(vec2(m.x, -(m.y + 0.055)), 0.85, 0.055);                    // contente
  else if (e < 1.5) boca = arco(vec2(m.x, -(m.y + 0.035)), 1.2, 0.075);                // feliz: sorrisão
  else if (e < 2.5 || (e > 3.5 && e < 4.5)) boca = arco(vec2(m.x, m.y + 0.16), 0.8, 0.055); // triste, chorando
  else if (e < 3.5) boca = arco(vec2(m.x, m.y + 0.2), 0.5, 0.1);                       // com raiva
  else if (e < 5.5) boca = abs(length(m - vec2(0.0, -0.11)) - 0.035);                  // surpreso: "O"
  else if (e < 6.5) boca = arco(vec2(m.x, -(m.y + 0.05)), 0.95, 0.06);                 // apaixonado
  else boca = arco(vec2(m.x, -(m.y + 0.09)), 0.7, 0.03);                               // sonolento
  float sorriso = length(vec2(boca, q.z - 0.305)) - 0.012;

  // Sobrancelhas: raiva (\ /), tristeza e choro (/ \)
  if (e > 1.5 && e < 4.5) {
    bool raiva = e > 2.5 && e < 3.5;
    vec3 sq = vec3(abs(q.x - o.x), q.y - o.y, q.z);
    float sobrancelha = capsula(sq, vec3(0.1, raiva ? 0.07 : 0.12, 0.292), vec3(0.25, raiva ? 0.125 : 0.085, 0.272), 0.017);
    sorriso = min(sorriso, sobrancelha);
  }

  // Lágrimas escorrendo pelas bochechas
  if (e > 3.5 && e < 4.5) {
    for (int i = 0; i < 2; i++) {
      float lado = i == 0 ? -1.0 : 1.0;
      float f = fract(uTempo * 0.55 + float(i) * 0.5);
      vec3 c = vec3(o.x + lado * (0.2 + 0.03 * f), o.y - 0.08 - f * 0.36, 0.3 - f * 0.075);
      float gota = elipsoide(q - c, vec3(0.028, 0.042, 0.024) * (1.0 - 0.3 * f));
      if (gota < r.x) r = vec2(gota, 10.0);
    }
  }
  if (sorriso < r.x) r = vec2(sorriso, 2.0);

  // Vestuário: cada peça só é calculada se estiver ligada
  if (uAcess.x > 0.5) { // gravata-borboleta, abaixo do sorriso
    vec3 g = q - vec3(0.0, -0.27, 0.235);
    vec3 asa = vec3(abs(g.x) - 0.085, g.y / (0.55 + abs(g.x) * 5.0), g.z);
    float gravata = min(elipsoide(asa, vec3(0.085, 0.06, 0.04)), elipsoide(g, vec3(0.035, 0.035, 0.045)));
    if (gravata < r.x) r = vec2(gravata, 6.0);
  }
  if (uAcess.y > 0.5) { // óculos: aros em volta dos olhos e a ponte
    vec3 a = vec3(abs(q.x) - 0.175, q.y + 0.04, q.z - 0.305);
    float oculos = min(anel(a, 0.1, 0.017), capsula(q, vec3(-0.075, -0.02, 0.315), vec3(0.075, -0.02, 0.315), 0.016));
    if (oculos < r.x) r = vec2(oculos, 7.0);
  }
  if (uAcess.z > 0.5) { // cachecol: anel em volta da parte de baixo, com a ponta caindo na frente
    vec2 e = q.xz / vec2(0.58, 0.245);
    float volta = length(vec2((length(e) - 1.0) * 0.245, (q.y + 0.43) * 0.8)) - 0.065;
    float ponta = capsula(q, vec3(0.24, -0.46, 0.235), vec3(0.3, -0.74, 0.25), 0.055);
    float cachecol = smin(volta, ponta, 0.04);
    if (cachecol < r.x) r = vec2(cachecol, 6.0);
  }
  if (uAcess.w > 0.5) { // cartola na ponta do dedo do meio
    vec3 c = q - uPonta[2] - vec3(0.0, 0.17, 0.0);
    float copa = cilindro(c - vec3(0.0, 0.1, 0.0), 0.13, 0.13) - 0.01;
    float aba = cilindro(c - vec3(0.0, -0.03, 0.0), 0.23, 0.012) - 0.008;
    float cartola = min(copa, aba);
    float faixa = cilindro(c - vec3(0.0, 0.02, 0.0), 0.137, 0.03);
    if (cartola < r.x) r = vec2(cartola, 7.0);
    if (faixa < r.x) r = vec2(faixa, 6.0);
  }

  if (uCal > 0.01) {
    vec3 c = paraCalendario(p);
    if (length(c) < 1.1) {
      float corpo = caixa(c, vec3(0.46, 0.46, 0.06), 0.06) * uCal;
      if (corpo < r.x) r = vec2(corpo, 3.0);
      vec3 ax = vec3(abs(c.x) - 0.2, c.y, c.z);
      float argola = capsula(ax, vec3(0.0, 0.40, 0.0), vec3(0.0, 0.60, 0.0), 0.035) * uCal;
      if (argola < r.x) r = vec2(argola, 4.0);
      float visto = min(capsula(c, vec3(-0.18, -0.08, 0.07), vec3(-0.03, -0.23, 0.07), 0.05),
                        capsula(c, vec3(-0.03, -0.23, 0.07), vec3(0.22, 0.06, 0.07), 0.05)) * uCal;
      if (visto < r.x) r = vec2(visto, 5.0);
    }
  } else {
    r.x = min(r.x, 1e3);
  }
  return r;
}

vec3 normal(vec3 p) {
  const vec2 e = vec2(1.0, -1.0) * 0.0012;
  return normalize(e.xyy * mapa(p + e.xyy).x + e.yyx * mapa(p + e.yyx).x +
                   e.yxy * mapa(p + e.yxy).x + e.xxx * mapa(p + e.xxx).x);
}

float oclusao(vec3 p, vec3 n) {
  float o = 0.0, peso = 1.0;
  for (int i = 1; i <= 4; i++) {
    float h = 0.035 * float(i) * float(i) * 0.5;
    o += (h - mapa(p + n * h).x) * peso;
    peso *= 0.6;
  }
  return clamp(1.0 - 2.2 * o, 0.0, 1.0);
}

float acaso(vec2 c) {
  return fract(sin(dot(c, vec2(12.9898, 78.233))) * 43758.5453);
}

vec3 fundo(vec3 ro, vec3 rd, vec2 uv) {
  float vinheta = 1.08 - 0.16 * dot(uv, uv) / max(1.0, uRes.x * uRes.x / (uRes.y * uRes.y));
  vec3 c = uFundoA;
  if (uFundoTipo > 0.5) c = mix(uFundoB, uFundoA, smoothstep(0.0, 1.0, gl_FragCoord.y / uRes.y));
  c *= vinheta;
  if (uFundoTipo > 1.5 && uFundoTipo < 2.5) { // estrelas que piscam
    float tam = uRes.y * 0.05;
    vec2 cel = floor(gl_FragCoord.xy / tam);
    float h = acaso(cel);
    if (h > 0.86) {
      vec2 f = fract(gl_FragCoord.xy / tam) - 0.5 - (vec2(fract(h * 13.1), fract(h * 7.3)) - 0.5) * 0.6;
      float brilho = 0.55 + 0.45 * sin(uTempo * (1.5 + h * 3.0) + h * 40.0);
      c += vec3(0.9, 0.92, 1.0) * smoothstep(0.09, 0.0, length(f)) * brilho;
    }
  } else if (uFundoTipo > 2.5) { // bolinhas em quincôncio
    float tam = uRes.y * 0.09;
    vec2 g = gl_FragCoord.xy / tam;
    g.x += mod(floor(g.y), 2.0) * 0.5;
    float d = length(fract(g) - 0.5);
    c = mix(c, c * 1.25 + 0.025, smoothstep(0.17, 0.15, d));
  }
  if (rd.y < 0.0) {
    float t = (PISO - ro.y) / rd.y;
    vec3 h = ro + rd * t;
    float alt = max(uCorpo.y + 0.06, 0.0);
    vec2 v = (h.xz - uCorpo.xz) / vec2(0.75 + alt, 0.42 + alt);
    c *= 1.0 - max(0.55 - alt * 0.9, 0.0) * exp(-2.2 * dot(v, v));
  }
  return c;
}

void main() {
  float aspecto = uRes.x / uRes.y;
  vec2 uv = (2.0 * gl_FragCoord.xy - uRes) / uRes.y;
  float largura = 1.3 + 0.75 * uCal;
  // Com a cartola, a câmera recua e sobe um pouco para o chapéu caber no quadro
  float escala = max(1.42, largura / aspecto) * uZoom * (1.0 + 0.12 * uAcess.w);
  vec3 ro = vec3(0.32 * uCal + uCamX, 0.11 + uCamY + 0.14 * uAcess.w, 5.0);
  vec3 rd = normalize(vec3(uv * escala, -5.0));

  vec3 cor = fundo(ro, rd, uv);
  // esfera envolvente: raios que não a tocam nem marcham
  vec3 oc = ro - vec3(0.45 * uCal, 0.1, 0.0);
  float raio = 1.75 + 0.95 * uCal + max(uCorpo.y + 0.06, 0.0);
  float b = dot(oc, rd);
  if (b * b - dot(oc, oc) + raio * raio > 0.0) {
    float t = 3.0;
    vec2 m = vec2(1.0, -1.0);
    bool achou = false;
    for (int i = 0; i < 64; i++) {
      m = mapa(ro + rd * t);
      if (m.x < 0.0012) { achou = true; break; }
      t += m.x;
      if (t > 7.5) break;
    }
    if (achou) {
      vec3 p = ro + rd * t;
      vec3 n = normal(p);
      vec3 l = normalize(vec3(-0.45, 0.75, 0.6));
      float difusa = clamp(dot(n, l) * 0.5 + 0.5, 0.0, 1.0);
      float ao = oclusao(p, n);
      vec3 meio = normalize(l - rd);
      float brilho = 0.0, polido = 40.0;
      vec3 base = uPele;
      if (m.y == 1.0) { base = vec3(0.012, 0.01, 0.014); brilho = 1.0; polido = 90.0; }
      else if (m.y == 2.0) { base = vec3(0.02, 0.015, 0.02); }
      else if (m.y == 3.0) {
        vec3 c = paraCalendario(p);
        if (c.y > 0.26) { base = vec3(0.05, 0.17, 0.78); brilho = 0.4; polido = 60.0; }
      }
      else if (m.y == 4.0) { base = vec3(0.5, 0.52, 0.6); brilho = 0.6; }
      else if (m.y == 5.0) { base = vec3(0.92, 0.66, 0.03); brilho = 0.5; }
      else if (m.y == 6.0) { base = uCorAcess; brilho = 0.35; polido = 50.0; }
      else if (m.y == 7.0) { base = vec3(0.018, 0.018, 0.024); brilho = 0.8; polido = 80.0; }
      else if (m.y == 8.0) { base = uCorSapato; brilho = 0.3; polido = 40.0; }
      else if (m.y == 9.0) { base = vec3(0.88, 0.88, 0.9); brilho = 0.2; }
      else if (m.y == 10.0) { base = vec3(0.45, 0.75, 1.0); brilho = 1.2; polido = 120.0; }
      else if (m.y == 12.0) { base = vec3(0.85, 0.04, 0.14); brilho = 0.7; polido = 70.0; }
      else { brilho = 0.12; polido = 22.0; }

      // A luz ambiente pega a cor do fundo, como no azul original
      vec3 sombra = mix(vec3(0.62), uFundoA, 0.3) + 0.05;
      if (m.y == 1.0 || m.y == 2.0) cor = base;
      else cor = base * mix(sombra, vec3(1.08), difusa * difusa) * mix(0.55, 1.0, ao);
      cor += brilho * pow(clamp(dot(n, meio), 0.0, 1.0), polido);
      float fresnel = pow(1.0 - clamp(dot(n, -rd), 0.0, 1.0), 3.0);
      if (m.y != 1.0 && m.y != 2.0 && m.y != 7.0) cor = mix(cor, uFundoA * 0.6 + 0.4, fresnel * 0.15);
    }
  }
  saida = vec4(pow(clamp(cor, 0.0, 1.0), vec3(1.0 / 2.2)), 1.0);
}`

/** Dedos em repouso, a partir da ilustração: [base, ponta] no espaço do corpo; o primeiro é o polegar. */
const DEDOS: [number, number, number, number][] = [
  [-0.55, 0.06, -0.9, 0.24],
  [-0.29, 0.25, -0.41, 0.95],
  [0.03, 0.25, 0.06, 1.05],
  [0.3, 0.22, 0.53, 0.89],
  [0.52, 0.08, 0.83, 0.53],
]

/** Altura da queda na entrada: desacelera e quica ao tocar o chão. */
function quique(u: number): number {
  const [n, d] = [7.5625, 2.75]
  if (u < 1 / d) return n * u * u
  if (u < 2 / d) return n * (u -= 1.5 / d) * u + 0.75
  if (u < 2.5 / d) return n * (u -= 2.25 / d) * u + 0.9375
  return n * (u -= 2.625 / d) * u + 0.984375
}

interface Props {
  estado: EstadoHandy
  className?: string
  onClick?: () => void
  /** Maior que 1 afasta a câmera */
  zoom?: number
  /** Negativo sobe o personagem na tela */
  camY?: number
  /** Positivo leva o personagem para a esquerda */
  camX?: number
  /** Chamado no primeiro quadro (ou de imediato, se não houver WebGL) */
  aoIniciar?: () => void
}

export function Handy3D({ estado, className = '', onClick, zoom = 1, camY = 0, camX = 0, aoIniciar }: Props) {
  const tela = useRef<HTMLCanvasElement>(null)
  const alvo = useRef(estado)
  const [semWebgl, setSemWebgl] = useState(false)
  alvo.current = estado
  const iniciar = useRef(aoIniciar)
  iniciar.current = aoIniciar

  useEffect(() => {
    const canvas = tela.current
    const gl = canvas?.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'low-power' })
    if (!canvas || !gl) {
      setSemWebgl(true)
      iniciar.current?.()
      return
    }
    const compilar = (tipo: number, fonte: string) => {
      const s = gl.createShader(tipo)!
      gl.shaderSource(s, fonte)
      gl.compileShader(s)
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s))
      return s
    }
    const prog = gl.createProgram()!
    gl.attachShader(prog, compilar(gl.VERTEX_SHADER, VERTEX))
    gl.attachShader(prog, compilar(gl.FRAGMENT_SHADER, FRAGMENT))
    gl.linkProgram(prog)
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      console.error(gl.getProgramInfoLog(prog))
      setSemWebgl(true)
      iniciar.current?.()
      return
    }
    // biome-ignore lint/correctness/useHookAtTopLevel: gl.useProgram é WebGL, não um hook do React
    gl.useProgram(prog)
    const u = (n: string) => gl.getUniformLocation(prog, n)
    const uni = {
      res: u('uRes'), corpo: u('uCorpo'), rot: u('uRot'), base: u('uBase'), ponta: u('uPonta'),
      joelho: u('uJoelho'), pe: u('uPe'), olhar: u('uOlhar'), pisca: u('uPisca'), cal: u('uCal'), calY: u('uCalY'), zoom: u('uZoom'), camY: u('uCamY'), camX: u('uCamX'), tempo: u('uTempo'),
      fundoA: u('uFundoA'), fundoB: u('uFundoB'), fundoTipo: u('uFundoTipo'), pele: u('uPele'), acess: u('uAcess'), corAcess: u('uCorAcess'),
      expressao: u('uExpressao'), sapato: u('uSapato'), corSapato: u('uCorSapato'),
    }

    // Resolução interna: acima da tela para suavizar as bordas, reduzida sozinha se a máquina não acompanhar.
    let resolucao = Math.max(window.devicePixelRatio, 1.5)
    const ajustar = () => {
      const r = canvas.getBoundingClientRect()
      // Em tela cheia, limita o total de pixels: o custo do ray marching cresce com a área.
      const escala = Math.min(resolucao, Math.sqrt(2_000_000 / Math.max(1, r.width * r.height)))
      canvas.width = Math.max(1, Math.round(r.width * escala))
      canvas.height = Math.max(1, Math.round(r.height * escala))
      gl.viewport(0, 0, canvas.width, canvas.height)
    }
    const observador = new ResizeObserver(ajustar)
    observador.observe(canvas)
    ajustar()

    // Aparência (fundo, luva, acessórios): convertida para o shader só quando muda.
    const converter = ({ handy, paleta }: ReturnType<typeof useAparenciaStore.getState>) => {
      const f = FUNDOS[handy.fundo]
      const a = linear(corDoFundo(handy, paleta))
      return {
        fundoA: a,
        fundoB: f.tipo === 0 ? a : linear(f.b),
        fundoTipo: f.tipo,
        pele: linear(PELES[handy.pele].hex),
        acess: [handy.acessorios.gravata, handy.acessorios.oculos, handy.acessorios.cachecol, handy.acessorios.cartola].map(Number),
        corAcess: linear(handy.corAcessorio),
        expressao: EXPRESSOES[handy.expressao].valor,
        sapato: SAPATOS[handy.sapato].valor,
        corSapato: linear(handy.corSapato),
      }
    }
    let visual = converter(useAparenciaStore.getState())
    const pararDeOuvir = useAparenciaStore.subscribe((estado) => {
      visual = converter(estado)
    })

    const mouse = { x: 0, y: 0 }
    const aoMover = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect()
      mouse.x = Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width / 2)) / (r.width * 1.2)))
      mouse.y = Math.max(-1, Math.min(1, (r.top + r.height / 2 - e.clientY) / (r.height * 1.2)))
    }
    window.addEventListener('pointermove', aoMover)

    const reduzido = matchMedia('(prefers-reduced-motion: reduce)').matches
    const inicio = performance.now()
    let anterior = inicio
    let quadros = 0
    let acumulado = 0
    let raf = 0
    let inicioEntrada = -1
    const s = { pensar: 0, feliz: 0, cal: 0, ox: 0, oy: 0 }

    const quadro = (agora: number) => {
      raf = requestAnimationFrame(quadro)
      const dt = Math.min((agora - anterior) / 1000, 0.1)
      anterior = agora
      acumulado += dt
      if (++quadros === 40) {
        if (acumulado / 40 > 0.036 && resolucao > 0.6) {
          resolucao = Math.max(0.6, resolucao - 0.3)
          ajustar()
        }
        quadros = 0
        acumulado = 0
      }

      const t = reduzido ? 0 : (agora - inicio) / 1000
      const k = 1 - Math.exp(-dt * 7)
      const e = alvo.current
      s.pensar += ((e === 'pensando' ? 1 : 0) - s.pensar) * k
      s.feliz += ((e === 'feliz' ? 1 : 0) - s.feliz) * k
      s.cal += ((e === 'agendou' ? 1 : 0) - s.cal) * k
      s.ox += (mouse.x - s.ox) * k
      s.oy += (mouse.y - s.oy) * k
      const { pensar: p, cal: c } = s
      let f = s.feliz

      // Entrada: cai do alto e quica (0 a 0,8 s), acena, e salta para fora (a partir de 2,25 s).
      let extraY = 0
      let extraRoll = 0
      let extraAmp = 0
      if (e === 'entrada' && !reduzido) {
        if (inicioEntrada < 0) inicioEntrada = agora
        const tl = (agora - inicioEntrada) / 1000
        if (tl < 0.8) {
          extraY = 3.3 * (1 - quique(tl / 0.8))
          f = 0.45
        } else if (tl < 2.25) {
          const envelope = Math.min(1, (tl - 0.8) / 0.25) * Math.min(1, (2.25 - tl) / 0.2)
          extraRoll = 0.22 * Math.sin((tl - 0.8) * 7.5) * envelope
          extraAmp = 0.2 * envelope
        } else {
          extraY = ((tl - 2.25) / 0.45) ** 2 * 1.6
          f = 0.6
        }
      }

      // corpo
      const y = -0.06 + 0.025 * Math.sin(t * 2.1) + s.feliz * Math.abs(Math.sin(t * 6)) * 0.32 + p * 0.02 * Math.sin(t * 9) + extraY
      const roll = 0.05 * Math.sin(t * 1.1) + f * 0.18 * Math.sin(t * 6) + p * 0.1 * Math.sin(t * 2) - 0.2 * c + extraRoll
      const yaw = 0.45 * s.ox + 0.1 * Math.sin(t * 0.7) + 0.25 * c
      const pitch = -0.28 * s.oy - 0.14 * p
      const [sr, cr, sy, cy, sx, cx] = [Math.sin(roll), Math.cos(roll), Math.sin(yaw), Math.cos(yaw), Math.sin(pitch), Math.cos(pitch)]
      // inversa (transposta) de Rz * Ry * Rx; o WebGL lê por colunas, então estas são as linhas de Rz*Ry*Rx
      const rot = new Float32Array([
        cr * cy, cr * sy * sx - sr * cx, cr * sy * cx + sr * sx,
        sr * cy, sr * sy * sx + cr * cx, sr * sy * cx - cr * sx,
        -sy, cy * sx, cy * cx,
      ])

      // dedos: abanam em leque, mais rápido quando pensa ou comemora
      const amp = 0.035 + p * 0.14 + f * 0.2 + extraAmp
      const vel = 3 + p * 3 + f * 6 + extraAmp * 30
      const base = new Float32Array(15)
      const ponta = new Float32Array(15)
      DEDOS.forEach(([bx, by, px, py], i) => {
        const a = amp * Math.sin(t * vel + i * 0.9)
        const [dx, dy] = [px - bx, py - by]
        const [sa, ca] = [Math.sin(a), Math.cos(a)]
        base.set([bx, by, 0], i * 3)
        ponta.set([bx + dx * ca - dy * sa, by + dx * sa + dy * ca, p * 0.1 * Math.sin(t * 5 + i)], i * 3)
      })

      // pernas: paradas em pé; marcham ao pensar e correm no ar ao comemorar
      const passo = p * 0.55 + f
      const fase = t * (6 + 6 * f)
      const joelho = new Float32Array(6)
      const pe = new Float32Array(6)
      for (let i = 0; i < 2; i++) {
        const lado = i === 0 ? -1 : 1
        const a = fase + i * Math.PI
        const hx = lado * 0.18
        const ax = hx + lado * (0.03 + 0.1 * f)
        const ay = -0.84 + passo * Math.max(0, Math.sin(a)) * 0.2
        const az = passo * Math.cos(a) * 0.2
        pe.set([ax, ay, az], i * 3)
        joelho.set([(hx + ax) / 2, (-0.6 + ay) / 2, az / 2 + 0.06 * passo], i * 3)
      }

      gl.uniform2f(uni.res, canvas.width, canvas.height)
      gl.uniform3f(uni.corpo, -0.42 * c, y, 0)
      gl.uniformMatrix3fv(uni.rot, false, rot)
      gl.uniform3fv(uni.base, base)
      gl.uniform3fv(uni.ponta, ponta)
      gl.uniform3fv(uni.joelho, joelho)
      gl.uniform3fv(uni.pe, pe)
      gl.uniform2f(uni.olhar, s.ox + p * 0.3, s.oy + p * 0.9)
      gl.uniform1f(uni.pisca, !reduzido && t % 3.7 < 0.13 ? 0.1 : 1)
      gl.uniform1f(uni.cal, c)
      gl.uniform1f(uni.calY, 0.03 * Math.sin(t * 2.4))
      gl.uniform1f(uni.zoom, zoom)
      gl.uniform1f(uni.camY, camY)
      gl.uniform1f(uni.camX, camX)
      gl.uniform1f(uni.tempo, t)
      gl.uniform3fv(uni.fundoA, visual.fundoA)
      gl.uniform3fv(uni.fundoB, visual.fundoB)
      gl.uniform1f(uni.fundoTipo, visual.fundoTipo)
      gl.uniform3fv(uni.pele, visual.pele)
      gl.uniform4fv(uni.acess, visual.acess)
      gl.uniform3fv(uni.corAcess, visual.corAcess)
      gl.uniform1f(uni.expressao, visual.expressao)
      gl.uniform1f(uni.sapato, visual.sapato)
      gl.uniform3fv(uni.corSapato, visual.corSapato)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
      if (iniciar.current) {
        iniciar.current()
        iniciar.current = undefined
      }
    }
    raf = requestAnimationFrame(quadro)

    const aoPerder = (ev: Event) => {
      ev.preventDefault()
      cancelAnimationFrame(raf)
      setSemWebgl(true)
    }
    canvas.addEventListener('webglcontextlost', aoPerder)

    return () => {
      cancelAnimationFrame(raf)
      pararDeOuvir()
      observador.disconnect()
      window.removeEventListener('pointermove', aoMover)
      canvas.removeEventListener('webglcontextlost', aoPerder)
      gl.deleteProgram(prog)
    }
    // zoom e camY são fixos durante a vida do componente
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  if (semWebgl) return <SemWebgl className={className} />
  return <canvas ref={tela} role="img" aria-label="Handy, o mascote do HandyPlan, animado em 3D" onClick={onClick} className={`block ${className}`} />
}

function SemWebgl({ className }: { className: string }) {
  const fundo = useAparenciaStore((s) => corDoFundo(s.handy, s.paleta))
  return (
    <div className={`flex items-center justify-center ${className}`} style={{ backgroundColor: fundo }}>
      <img src="/icone-192.png" alt="Handy" className="h-full max-h-40 object-contain" />
    </div>
  )
}
