# Custom Chromatic Studio

Aplicação web estática, mobile-first, sem backend. O processamento de áudio acontece no navegador.

## Executar
Abra `index.html` em um navegador moderno. Para melhor compatibilidade com Web Audio e importação de arquivos, hospede em HTTPS (por exemplo GitHub Pages).

## Publicar no GitHub Pages
1. Crie um repositório e envie todos os arquivos mantendo as pastas.
2. Em Settings → Pages, selecione a branch `main` e a pasta `/ (root)`.
3. Salve e abra a URL publicada.

## Recursos na versão 0.1
- Importar múltiplos samples e decodificar via Web Audio API.
- Gerar escalas cromáticas de até 128 notas.
- Repetir samples em ciclo ou usar um sample por nota.
- Transposição por semitons.
- Prévia individual e teclado virtual.
- Editor de sample, pitch, volume e loop por nota.
- Exportação ZIP com WAVs individuais e mapping.json.
- Exportar/importar metadados do projeto.

## Limitação importante: DWP
O ZIP exportado **não é um arquivo DWP nativo**. O DWP é um formato próprio do DirectWave e precisa de uma implementação validada contra um preset de referência, incluindo a estrutura de zonas e dados de áudio monolíticos. A documentação oficial explica que DWP pode referenciar samples externos ou usar formato monolítico para FL Studio Mobile:
https://www.image-line.com/fl-studio-learning/fl-studio-mobile-online-manual/html/plugins/FL%20Studio%20Mobile_Module_DirectWave.htm

Para desenvolver o exportador DWP verdadeiro, forneça um arquivo `.dwp` de exemplo que possa ser usado para validar a estrutura.

## Dependência externa
A exportação ZIP usa JSZip 3.10.1 via jsDelivr CDN. A interface e a edição de áudio funcionam localmente; para exportar ZIP, é necessário carregar essa biblioteca.
