/*
 * Fortaleza da Fé — Schema piloto para um devocional
 * Adiciona BlogPosting somente à página indicada.
 * Não altera datas, cards, navegação ou conteúdo visível.
 */
(function () {
  'use strict';

  var articlePath = '/o-generoso-amor-de-deus-perdao-e-compaixao';
  var currentPath = window.location.pathname.replace(/\/+$/, '') || '/';

  if (currentPath !== articlePath) return;

  var marker = 'fdf-blogposting-generoso-amor-v1';
  if (document.querySelector('script[data-fdf-schema="' + marker + '"]')) return;

  var article = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    '@id': 'https://fortalezadafe.com/o-generoso-amor-de-deus-perdao-e-compaixao#blogposting',
    'mainEntityOfPage': {
      '@type': 'WebPage',
      '@id': 'https://fortalezadafe.com/o-generoso-amor-de-deus-perdao-e-compaixao'
    },
    'headline': 'O generoso amor de Deus — Perdão e Compaixão',
    'description': 'O perdão e a compaixão transformam nossas relações. Descubra como o amor de Deus nos capacita a perdoar generosamente e viver em completa harmonia diária com todos.',
    'image': [
      'https://assets.zyrosite.com/cdn-cgi/image/format=auto,w=1920,h=1072,fit=crop/AE0obrXEWLuD4kLl/o-generoso-amor-de-deus-d7Pi6tZU9OgfXlV8.webp'
    ],
    'datePublished': '2026-08-14T15:00:00Z',

'dateModified': '2026-08-14T15:00:00Z',
    'articleSection': 'Devocionais',
    'inLanguage': 'pt-BR',
    'publisher': {
      '@id': 'https://fortalezadafe.com/#organization'
    }
  };

  var script = document.createElement('script');
  script.type = 'application/ld+json';
  script.setAttribute('data-fdf-schema', marker);
  script.textContent = JSON.stringify(article);
  (document.head || document.documentElement).appendChild(script);
})();
