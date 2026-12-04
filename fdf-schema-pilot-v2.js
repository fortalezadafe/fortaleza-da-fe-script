/*
 * Fortaleza da Fé — Schema piloto v2 para um devocional.
 * Identifica a equipe editorial como autora e a organização como publicadora.
 * Inclui o logotipo oficial e datas no formato ISO 8601.
 * Executa somente na página do artigo indicado; não altera conteúdo visual.
 */
(function () {
  'use strict';

  var siteUrl = 'https://fortalezadafe.com/';
  var articlePath = '/o-generoso-amor-de-deus-perdao-e-compaixao';
  var currentPath = window.location.pathname.replace(/\/+$/, '') || '/';

  if (currentPath !== articlePath) return;

  var marker = 'fdf-blogposting-generoso-amor-v2';
  if (document.querySelector('script[data-fdf-schema="' + marker + '"]')) return;

  var articleUrl = siteUrl + 'o-generoso-amor-de-deus-perdao-e-compaixao';
  var aboutUrl = siteUrl + 'sobre-o-fortaleza-da-fe';
  var logoUrl = 'https://ugc.production.linktr.ee/bd5b7ccb-566d-4915-98e9-1ba0f21b1f4a_Logo-Final-Corre--o.png?io=true&size=avatar-v3_0';

  var article = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    '@id': articleUrl + '#blogposting',
    'mainEntityOfPage': {
      '@type': 'WebPage',
      '@id': articleUrl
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
    'author': {
      '@type': 'Organization',
      '@id': siteUrl + '#editorial-team',
      'name': 'Fortaleza da Fé — Equipe Editorial',
      'url': aboutUrl,
      'parentOrganization': {
        '@id': siteUrl + '#organization'
      }
    },
    'publisher': {
      '@type': 'Organization',
      '@id': siteUrl + '#organization',
      'name': 'Fortaleza da Fé',
      'url': siteUrl,
      'logo': {
        '@type': 'ImageObject',
        'url': logoUrl
      }
    }
  };

  var script = document.createElement('script');
  script.type = 'application/ld+json';
  script.setAttribute('data-fdf-schema', marker);
  script.textContent = JSON.stringify(article);
  (document.head || document.documentElement).appendChild(script);
})();
