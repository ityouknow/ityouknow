(function () {
  if (typeof window === 'undefined') return;

  function appendStylesheet(href) {
    if (document.querySelector('link[data-theme-css="' + href + '"]')) return;
    var link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = href;
    link.setAttribute('data-theme-css', href);
    document.head.appendChild(link);
  }

  var cssFiles = [
    '/assets/vendor/bootstrap/bootstrap.min.css',
    '/assets/vendor/octicons/octicons.css',
    '/assets/vendor/hover/hover-min.css',
    '/assets/vendor/primer-markdown/dist/user-content.css',
    '/assets/css/font-awesome.min.css',
    '/assets/css/common.css',
    '/assets/css/index.css',
    '/assets/css/blog-page.css',
    '/assets/css/sidebar-popular-repo.css',
    '/assets/css/open-source.css',
    '/assets/css/syntax.css'
  ];

  cssFiles.forEach(appendStylesheet);
})();
