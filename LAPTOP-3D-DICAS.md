# Laptop 3D do hero — dicas de uso

Notebook 3D (Three.js + GSAP) com canvas transparente no hero da página inicial.

## Ficheiros

| Ficheiro | Função |
|---|---|
| `frontend/site/js/laptop3d.js` | Cena 3D, animação (GSAP) e ecrã do notebook |
| `frontend/site/media/laptop-poster.webp` | Imagem estática de reserva (sem WebGL) |
| `frontend/site/css/polish.css` | Estilos do palco (`.nb-stage`, `.nb-canvas`, `.nb-glow`) |
| `frontend/site/index.html` | `importmap` e GSAP (via CDN jsDelivr), palco `#nbStage` e os `<script>` |

## Opções (em `frontend/site/js/config.js`)

### Velocidade da animação

```js
window.WULU_LAPTOP_SPEED = 1;   // 1 = original (~13,5 s)
```

Por omissão é `1` (cerca de 13,5 s, a coreografia original). Valores maiores deixam a animação mais rápida (ex.: `1.5` ≈ 9 s).

### Mostrar um site real no ecrã

```js
window.WULU_LAPTOP_URL = "https://exemplo.com";
```

- Vazio (por omissão): aparece o ecrã desenhado "Wulu Tech".
- O site aparece quando a tampa está aberta e o ecrã aceso.
- A página escolhida tem de permitir ser incorporada num `iframe`. Se mostrar um ecrã em branco ou de erro, o site de destino bloqueia isso (`X-Frame-Options` ou `frame-ancestors`).
- O `iframe` está alinhado à projecção do ecrã 3D por um rectângulo, por isso o encaixe é melhor com a câmara de frente (posição final).

## Mudar o ecrã desenhado

Em `laptop3d.js`, a função `drawWebsite()` desenha o ecrã num canvas 2D (textos, botões, estatísticas). Altere os textos e as cores (`ACCENT`, `ACCENT2`) ali. Também dá para trocar por uma imagem: desenhe-a no canvas `off` (1024×640) e chame `drawScreen()`.

## Coreografia (timeline)

Tempos originais, antes da velocidade:

| Tempo | Acontece |
|---|---|
| 0–3 s | O notebook entra pela esquerda |
| 3–4 s | Estabiliza |
| 4–8 s | A tampa abre e a câmara fica de frente para o ecrã |
| 8–9,5 s | O ecrã acende e as teclas ganham retroiluminação |
| 9,5–13,5 s | Pose final com leve balanço de câmara |

Os tempos estão no bloco `TIMELINE` de `laptop3d.js` (`tl.fromTo(...)`, `tl.to(...)`).

## Aparência

- **Cores do alumínio e teclas:** materiais `aluDark`, `aluEdge`, `keyMat`. Foram clareados para destacar no fundo azul escuro.
- **Luz de contorno:** `rim`, com intensidade `2.2`.
- **Tamanho no hero:** `max-width` de `.nb-stage` em `polish.css`.
- **Esbatido da entrada:** a máscara da borda esquerda do canvas (`mask-image`) evita um corte duro quando o notebook entra.

## Desempenho e compatibilidade

- A animação arranca sozinha assim que a página carrega, sem scroll nem clique. O `IntersectionObserver` só pára de desenhar quando o notebook sai do ecrã, para poupar a placa gráfica.
- Abra o site por `http(s)` (Netlify, Express ou Live Server). Abrir o `index.html` com duplo clique (`file://`) bloqueia os módulos JavaScript e a animação não corre; aparece então a imagem de reserva.
- Em ecrãs pequenos o mapa de sombras é 1024 (2048 no desktop) e a resolução é limitada.
- Com "reduzir movimento" activo, o notebook aparece já aberto e sem balanço.
- Se o WebGL não estiver disponível, ou se o 3D não arrancar em 4 s (CDN bloqueado, `file://`), aparece `laptop-poster.webp`. Se o 3D carregar mais tarde, substitui a imagem.
- Precisa de navegador com suporte a `importmap` (Safari 16.4+, Chrome/Edge/Firefox actuais).
- Em testes sem placa gráfica a animação é lenta. Num computador ou telemóvel normal corre fluida.

## Antes de publicar

- Three.js e GSAP vêm do CDN jsDelivr com versões fixas (`three@0.160.0`, `gsap@3.12.5`). Não use `@latest`, para o site não mudar sozinho.
- Se actualizar o Three.js, mude a versão no `importmap` (a do `three` e a do `three/addons/` têm de ser iguais).
- Sem internet ou com o jsDelivr bloqueado, aparece a imagem estática de reserva.
