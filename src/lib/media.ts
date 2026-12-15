/**
 * Imagens editoriais da landing page.
 *
 * Os arquivos vivem em /public/img e são servidos pelo próprio domínio —
 * sem dependência de CDN de terceiros.
 *
 * Origem atual: Unsplash (licença gratuita para uso comercial).
 * Antes do lançamento, substitua por fotografia própria ou licenciada com
 * autorização de uso de imagem das pessoas retratadas. Basta trocar os
 * arquivos mantendo os nomes — nenhum componente precisa mudar.
 */
export const EDITORIAL_IMAGES = {
  hero: {
    src: '/img/hero-familia.jpg',
    alt: 'Pai carregando dois filhos pequenos ao ar livre, em luz natural de fim de tarde',
  },
  familyTable: {
    src: '/img/familia-mesa.jpg',
    alt: 'Família reunida em um momento de convivência',
  },
  childReading: {
    src: '/img/crianca-livro.jpg',
    alt: 'Criança folheando um livro ilustrado',
  },
} as const
