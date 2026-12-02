# Marcos Heiner — Landing page

Reprodução do layout de `LP.pdf` em HTML5, CSS3 e JavaScript puro. As fontes, ícones e logo são os arquivos oficiais fornecidos. Sem dependências de execução ou etapa de compilação.

## Abrir

Abra `dist/index.html` no navegador. Para servir por HTTP, execute na pasta deste projeto:

```powershell
python -m http.server 8080 --bind 127.0.0.1 --directory dist
```

Acesse `http://127.0.0.1:8080`.

## Arquivos

- `dist/index.html`: conteúdo, seções e links.
- `dist/styles.css`: fontes locais, cores, medidas do PDF, responsividade e transições.
- `dist/script.js`: entradas suaves e navegação da galeria, com respeito a movimento reduzido.
- `dist/parallax.js`: profundidade na rolagem, com atualizações agrupadas por frame.
- `dist/hero-video.js`: reprodução silenciosa e botão de toque quando o autoplay é bloqueado.
- `dist/assets/`: fontes, ícones SVG originais e logo.

A foto fornecida está em `dist/assets/marcos-heiner.jpg`, no quadro da seção “Sobre mim”. O arquivo JPEG original foi preservado, com enquadramento responsivo por `object-fit: cover` e `object-position: center 35%`.

O vídeo da hero oferece primeiro `dist/assets/video-hero-h264.mp4` (H.264 Constrained Baseline, nível 3.1, YUV 4:2:0, 1280 × 720, 24 fps, sem áudio e com fast start), compatível com Safari antigo. O WebM `dist/assets/video-hero-v2.webm` permanece como alternativa. Ambos reproduzem automaticamente, sem áudio, em loop e com `playsinline`. O poster `dist/assets/video-hero-poster.jpg` aparece antes da reprodução. Se o navegador bloquear o autoplay, o botão “Reproduzir vídeo” permite iniciar por toque.

A hero ocupa a altura visível do navegador com `100dvh` e fallback em `100vh`. O cabeçalho e o conteúdo ficam em fluxo flexível, com espaçamento adaptado para telas baixas e celulares na horizontal. Em monitores acima de 1920 px, o fundo da hero preenche toda a largura da tela. Em alturas extremas ou com ampliação do texto, a seção pode crescer para manter todo o conteúdo acessível.

## Publicação na Cloudflare Workers

Publique a raiz deste projeto, que contém `wrangler.jsonc`, `cloudflare-worker.mjs` e `dist/`. O comando de implantação é `npx wrangler deploy`. Em Workers Builds conectado ao GitHub, configure a raiz do repositório e use esse comando de deploy; não há etapa de build do site.

No Windows/PowerShell, com Node.js instalado, execute na pasta do projeto:

```powershell
npx.cmd wrangler login
npx.cmd wrangler deploy
```

O primeiro comando abre a autenticação na sua conta Cloudflare. O segundo atualiza o Worker `lp` existente nessa conta. Se houver mais de uma conta, selecione a que hospeda `lp.marcosheinerdesign.workers.dev`. Enviar somente `dist/` pelo upload de arquivos estáticos não inclui o Worker necessário para a correção dos intervalos de vídeo.

O Worker chama-se `lp`, correspondendo ao endereço fornecido. A configuração mantém os arquivos estáticos em `dist/` e encaminha apenas os dois vídeos ao Worker. `cloudflare-worker.mjs` implementa `Accept-Ranges: bytes`, respostas `206 Partial Content`, intervalos abertos/sufixos e `416` para intervalos impossíveis. Isso atende às requisições de vídeo do Safari, que não são tratadas automaticamente pelo serviço Workers Assets. As demais rotas continuam usando a entrega estática.

Referências: [suporte WebM no Safari 17.4](https://webkit.org/blog/15063/webkit-features-in-safari-17-4/), [byte ranges no Safari](https://developer.apple.com/library/archive/documentation/AppleApplications/Reference/SafariWebContent/CreatingVideoforSafarioniPhone/CreatingVideoforSafarioniPhone.html) e [limitação de Range no Workers Assets](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/#range-requests).

Para verificar os intervalos HTTP e o comportamento do botão de reprodução: `node --test tests/video-compat.test.mjs`. A reprodução no iPhone físico deve ser conferida após a publicação.

## Animações

Os indicadores da hero contam de zero até +100 e +50 quando ficam visíveis, durante 1,6 segundo. Os valores finais ficam disponíveis para leitores de tela sem anunciar cada atualização. Cada título é revelado ao entrar na tela, com intervalo de 140 ms entre as palavras. As fontes e as quebras de linha originais são mantidas. Os efeitos de entrada, os contadores e a flutuação dos botões são rearmados quando saem completamente da tela e reiniciam a cada retorno, tanto ao descer quanto ao subir a página.

Os botões flutuam até 4 px em ciclos de 8 a 9 segundos. O movimento pausa no hover e no foco, preservando os efeitos de interação existentes. Com movimento reduzido, os valores e títulos aparecem diretamente e as animações são desativadas. Sem JavaScript, os textos e valores finais continuam visíveis.

A lista de serviços aparece em cascata quando a coluna entra na tela. O primeiro item começa após 120 ms e os seguintes têm intervalos de 160 ms, com transição de 550 ms por item. Cada linha surge com opacidade e deslocamento vertical de 14 px, sem alterar seus espaços. O observador de entrada existente rearma a cascata ao sair da tela e repete ao retornar. Com movimento reduzido, a lista aparece diretamente.

## Parallax

As cinco seções têm camadas com deslocamentos discretos na rolagem: vídeo da hero, galeria, ornamento de serviços, foto e grupo de botões de contato. Os títulos e textos permanecem estáveis. Os limites são de 48 px para o vídeo e o ornamento, 24 px para a foto, 18 px para a galeria e 16 px para o contato. No mobile, a intensidade cai para 45%.

Vídeo e foto têm uma pequena área de sobra para evitar bordas vazias durante o movimento; o deslocamento do vídeo também é limitado a 5% da altura da hero. A camada de parallax usa `translate`, preservando as animações de entrada e a inclinação 3D dos cards. As leituras e escritas são agrupadas com `requestAnimationFrame`, sem loop contínuo quando a página está parada. O efeito é desativado com movimento reduzido e as atualizações pausam enquanto a aba está oculta.

## Rolagem

A roda do mouse tem amortecimento com `requestAnimationFrame`, sem dependências externas. O toque, o teclado, o zoom e os controles nativos de rolagem permanecem disponíveis. A galeria horizontal e outros elementos com rolagem interna têm prioridade sobre a rolagem da página. Links internos mantêm a navegação suave nativa. Ativar movimento reduzido interrompe o amortecimento e apresenta imediatamente os conteúdos e os números finais.

A barra geral usa trilha verde escura (`#162802`) e indicador verde claro (`#dafea4`), com estilos padrão e compatibilidade WebKit. A barra da galeria horizontal continua oculta.

As seções de projetos, serviços, sobre, contato e rodapé preenchem toda a largura disponível, sem limite central de 1920 px ou faixas laterais. No desktop, suas medidas acompanham proporcionalmente a largura da tela com base na prancheta original. A hero mantém a escala aprovada em monitores grandes e a altura adaptada à área visível. Em tablets e celulares, a ordem das seções é mantida e as colunas se reorganizam para leitura.

## Galeria de projetos do Behance

A galeria aceita arraste com mouse, deslize com toque, trackpad horizontal, roda do mouse e teclado (setas esquerda/direita, Home e End). A seta avança um card por vez e volta ao início ao chegar ao fim. A roda do mouse libera a rolagem vertical da página nas extremidades. As transições respeitam a preferência por movimento reduzido.

As seis capas oficiais foram obtidas pelas páginas públicas de incorporação do Behance e salvas em `dist/assets/projects/`, em WebP. A ordem corresponde aos seis links fornecidos. Cada card abre o projeto correspondente em uma nova aba. As imagens carregam localmente, sem depender de consultas ao Behance durante a visita. Os cards acompanham a proporção original de 808 × 632 para mostrar a capa inteira.

Os cards usam o efeito “Inclinar em 3D” fornecido: força 14, avanço de 12 px e transição de 0,18 s. O JavaScript mede a posição do mouse na moldura estável; o CSS aplica a inclinação na capa. O espaço ao redor e a perspectiva acompanham a largura dos cards para evitar cortes nas bordas. Ao sair, rolar ou arrastar, a capa volta à posição normal. O efeito não se aplica a toque ou movimento reduzido.

| Ordem | Projeto | Arquivo |
| --- | --- | --- |
| 1 | Social media para médico — 231496259 | `behance-231496259.webp` |
| 2 | Social media para construtora imobiliária — 219595677 | `behance-219595677.webp` |
| 3 | Criativos para móveis planejados — 219494519 | `behance-219494519.webp` |
| 4 | Criativos para construtora de imóveis — 219304161 | `behance-219304161.webp` |
| 5 | Social media para móveis planejados — 219604203 | `behance-219604203.webp` |
| 6 | Post Social Media Design — 202763403 | `behance-202763403.webp` |

Para adicionar outro projeto, salve a capa em `dist/assets/projects/` e duplique um card dentro de `#project-gallery`:

```html
<div class="project-card">
  <a class="project-card-link fx-tilt" href="LINK_DO_PROJETO" target="_blank" rel="noopener noreferrer" draggable="false">
    <img src="assets/projects/capa.webp" alt="Capa e descrição do projeto" width="808" height="632" loading="lazy" decoding="async" draggable="false">
  </a>
</div>
```

O código adapta a navegação ao número de itens. A largura dos cards é configurada em `--project-card-width`; a altura acompanha automaticamente a proporção das capas.

Os CTAs intermediários rolam até o contato. “Entrar em contato” abre o WhatsApp configurado; Instagram abre o perfil fornecido. “Ver mais” e o botão social do Behance abrem o perfil do Behance. Para mudar o canal de contato, edite o `href` de `.contact-button` em `index.html`.

Os dois ornamentos geométricos da referência foram transcritos em SVG, pois não vieram como arquivos separados. Os ícones disponibilizados estão incorporados como SVG no HTML e usam `currentColor` para aplicar as cores do PDF, preservando seus desenhos. Não dependem de máscaras CSS, requisições externas ou JavaScript para aparecer.
