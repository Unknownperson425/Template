const cmsKey = path => {
  const filename = path?.split('/').pop()?.replace(/\.[^.]+$/, '');
  return filename?.replace(/[^a-z0-9]+/gi, '_').toLowerCase();
};

const setAddress = (element, street, city) => {
  element.replaceChildren(
    document.createTextNode(street),
    document.createElement('br'),
    document.createTextNode(city)
  );
};

fetch(new URL('content.json', document.baseURI), { cache: 'no-store' })
  .then(response => {
    if (!response.ok) throw new Error(`Could not load content.json (${response.status})`);
    return response.json();
  })
  .then(data => {
    document.querySelectorAll('[data-cms]').forEach(element => {
      const value = data[element.dataset.cms];
      if (typeof value === 'string') element.textContent = value;
    });

    document.querySelectorAll('img[src]').forEach(image => {
      const replacement = data.images?.[cmsKey(image.getAttribute('src'))];
      if (replacement) image.src = replacement;
    });

    document.querySelectorAll('video').forEach(video => {
      const source = video.querySelector('source[src]');
      if (source) {
        const replacement = data.videos?.[cmsKey(source.getAttribute('src'))];
        if (replacement) source.src = replacement;
      }

      const poster = data.images?.[cmsKey(video.getAttribute('poster'))];
      if (poster) video.poster = poster;

      const track = video.querySelector('track[src]');
      if (track) {
        const replacement = data.captions?.[cmsKey(track.getAttribute('src'))];
        if (replacement) track.src = replacement;
      }
      video.load();
    });

    if (typeof data.clinic_name === 'string') {
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      while (walker.nextNode()) {
        walker.currentNode.textContent = walker.currentNode.textContent.replaceAll(
          'Your Clinic Name',
          data.clinic_name
        );
      }
      document.title = document.title.replaceAll('Your Clinic Name', data.clinic_name);
    }

    const phone = data.phone_number?.replace(/[^\d+]/g, '');
    if (phone) {
      document.querySelectorAll('a[href^="tel:"], a[href^="sms:"]').forEach(link => {
        link.href = `${link.protocol}${phone}`;
      });
    }

    const whatsapp = data.whatsapp_number?.replace(/\D/g, '');
    if (whatsapp) {
      document.querySelectorAll('a[href*="wa.me/"]').forEach(link => {
        link.href = `https://wa.me/${whatsapp}`;
      });
    }

    if (typeof data.phone_display === 'string') {
      document.querySelectorAll('a[href^="tel:"], a[href^="sms:"]').forEach(link => {
        if (/\d/.test(link.textContent)) link.textContent = data.phone_display;
      });
      document.querySelectorAll('a[aria-label^="Call ("]').forEach(link => {
        link.setAttribute('aria-label', `Call ${data.phone_display}`);
      });
    }

    if (typeof data.street_address === 'string' && typeof data.city_state_zip === 'string') {
      document.querySelectorAll('address').forEach(address => {
        setAddress(address, data.street_address, data.city_state_zip);
      });
    }

    if (typeof data.hours_summary === 'string') {
      document.querySelectorAll('[data-cms="hours_summary"]').forEach(element => {
        element.textContent = data.hours_summary;
      });
    }

    if (typeof data.maps_destination === 'string') {
      const destination = data.maps_destination;
      document.querySelectorAll('iframe[src*="google.com/maps?q="]').forEach(frame => {
        frame.src = `https://www.google.com/maps?q=${encodeURIComponent(destination)}&output=embed`;
      });
      document.querySelectorAll('a[href*="google.com/maps/dir/"]').forEach(link => {
        link.href = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(destination)}`;
      });
      document.querySelectorAll('a[href*="maps.apple.com/"]').forEach(link => {
        link.href = `https://maps.apple.com/?daddr=${encodeURIComponent(destination)}`;
      });
    }
  })
  .catch(error => {
    console.error('CMS content could not be applied:', error);
  });
