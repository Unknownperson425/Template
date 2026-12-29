(() => {
  const injectMetaPixel = pixelId => {
    if (!/^\d{5,20}$/.test(pixelId)) return;

    window.fbq = window.fbq || function (...args) {
      (window.fbq.queue = window.fbq.queue || []).push(args);
    };
    window._fbq = window._fbq || window.fbq;
    window.fbq.loaded = true;
    window.fbq.version = '2.0';
    window.fbq.queue = window.fbq.queue || [];
    window.fbq('init', pixelId);
    window.fbq('track', 'PageView');

    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://connect.facebook.net/en_US/fbevents.js';
    document.head.appendChild(script);

    const noscript = document.createElement('noscript');
    const image = document.createElement('img');
    image.height = 1;
    image.width = 1;
    image.style.display = 'none';
    image.src = `https://www.facebook.com/tr?id=${encodeURIComponent(pixelId)}&ev=PageView&noscript=1`;
    noscript.appendChild(image);
    document.body.appendChild(noscript);
  };

  const injectGoogleTag = tagId => {
    if (!/^AW-[A-Z0-9]+$/.test(tagId)) return;

    const script = document.createElement('script');
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(tagId)}`;
    document.head.appendChild(script);

    window.dataLayer = window.dataLayer || [];
    window.gtag = window.gtag || function () {
      window.dataLayer.push(arguments);
    };
    window.gtag('js', new Date());
    window.gtag('config', tagId);
  };

  fetch('/content.json', { cache: 'no-store' })
    .then(response => response.ok ? response.json() : null)
    .then(data => {
      if (!data) return;
      injectMetaPixel(String(data.metaPixelId || '').trim());
      injectGoogleTag(String(data.googleTagId || '').trim());
    })
    .catch(() => {});

  document.addEventListener('submit', event => {
    if (!(event.target instanceof HTMLFormElement)) return;

    if (typeof window.fbq === 'function') {
      window.fbq('track', 'Lead');
    }
    if (typeof window.gtag === 'function') {
      window.gtag('event', 'generate_lead');
    }
  });
})();
