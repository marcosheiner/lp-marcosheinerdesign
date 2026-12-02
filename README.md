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
- `dist/assets/`: fontes, ícones SVG originais e logo.

O vídeo original `dist/assets/video-hero.mp4` preenche o fundo da hero com `object-fit: cover`, reprodução automática, sem áudio e em loop, inclusive em dispositivos móveis com `playsinline`. O vídeo fica em uma camada absoluta, preservando todas as alturas e proporções já definidas para a seção.

O desktop segue a prancheta de 1920 × 5400 proporcionalmente até 1920 px. Em tablets e celulares, a ordem das seções é mantida e as colunas se reorganizam para leitura. Os espaços vazios de projetos e foto foram preservados, conforme o PDF. Para preenchê-los, substitua os elementos `.project-placeholder` e `.photo-placeholder` por imagens mantendo as respectivas classes e acrescentando textos alternativos.

Os CTAs intermediários rolam até o contato. “Entrar em contato” e Instagram abrem o perfil fornecido; “Ver mais” e Behance abrem o moodboard fornecido. Para mudar o canal de contato, edite o `href` de `.contact-button` em `index.html`.

Os dois ornamentos geométricos da referência foram transcritos em SVG, pois não vieram como arquivos separados. Os ícones disponibilizados estão incorporados como SVG no HTML e usam `currentColor` para aplicar as cores do PDF, preservando seus desenhos. Não dependem de máscaras CSS, requisições externas ou JavaScript para aparecer.
