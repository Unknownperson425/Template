const pageFiles = ['index.html', 'service.html', 'doc.html', 'contact.html'];
const mediaSlots = { images: new Map(), videos: new Map(), captions: new Map() };
const form = document.querySelector('#site-form');
const statusMessage = document.querySelector('#status');
const generateButton = document.querySelector('#generate');

const localAssetPath = value => {
  const url = new URL(value, document.baseURI);
  if (url.origin !== location.origin) return undefined;
  return decodeURIComponent(url.pathname).replace(/^\/+/, '');
};

const addAssetField = (container, path, kind) => {
  if (!path || mediaSlots[kind].has(path)) return;
  const input = document.createElement('input');
  const id = `asset-${kind}-${mediaSlots[kind].size}`;
  input.id = id;
  input.type = 'file';
  input.accept = kind === 'images' ? 'image/*' : kind === 'videos' ? 'video/*' : '.vtt,text/vtt';
  input.dataset.sourcePath = path;
  const label = document.createElement('label');
  label.htmlFor = id;
  label.append(document.createTextNode(path.split('/').pop()), input);
  container.append(label);
  mediaSlots[kind].set(path, input);
};

const loadTemplate = async file => {
  const response = await fetch(new URL(file, document.baseURI), { cache: 'no-store' });
  if (!response.ok) throw new Error(`Could not load ${file} (${response.status}).`);
  return response.text();
};

const discoverMedia = async () => {
  const pages = await Promise.all(pageFiles.map(async file => [file, await loadTemplate(file)]));
  const imageContainer = document.querySelector('#image-fields');
  const videoContainer = document.querySelector('#video-fields');
  imageContainer.replaceChildren();
  videoContainer.replaceChildren();

  for (const [, markup] of pages) {
    const doc = new DOMParser().parseFromString(markup, 'text/html');
    doc.querySelectorAll('img[src], video[poster]').forEach(element => {
      addAssetField(imageContainer, localAssetPath(
        element.matches('video') ? element.getAttribute('poster') : element.getAttribute('src')
      ), 'images');
    });
    doc.querySelectorAll('video source[src]').forEach(element =>
      addAssetField(videoContainer, localAssetPath(element.getAttribute('src')), 'videos')
    );
    doc.querySelectorAll('video track[src]').forEach(element =>
      addAssetField(videoContainer, localAssetPath(element.getAttribute('src')), 'captions')
    );
  }

  if (!mediaSlots.images.size) imageContainer.textContent = 'No local image fields were found in the site pages.';
  if (!mediaSlots.videos.size && !mediaSlots.captions.size) videoContainer.textContent = 'No local video fields were found in the site pages.';
};

const safeName = value => value.normalize('NFKD').replace(/[^a-zA-Z0-9._-]+/g, '-').replace(/^-+|-+$/g, '') || 'clinic';

const validateAndReadForm = () => {
  if (!form.reportValidity()) return undefined;
  const values = Object.fromEntries(new FormData(form).entries());
  const booking = new URL(values.booking_url);
  if (booking.protocol !== 'https:') throw new Error('Booking URL must start with https://.');
  const phone = values.phone_number.replace(/[^\d+]/g, '');
  if (!/^\+?\d{7,15}$/.test(phone)) throw new Error('Enter a valid phone number with country code.');
  const whatsapp = values.whatsapp_number.replace(/\D/g, '');
  if (!/^\d{7,15}$/.test(whatsapp)) throw new Error('Enter a WhatsApp number with country code and digits only.');
  return { ...values, phone_number: phone, whatsapp_number: whatsapp, booking_url: booking.href };
};

const replaceText = (value, clinic) => value
  .replaceAll('Your Clinic Name', clinic.clinic_name)
  .replaceAll('Your City', clinic.city)
  .replaceAll('Dr. [Full Name]', `Dr. ${clinic.dentist_name}`)
  .replaceAll('Dr. [Last Name]', `Dr. ${clinic.dentist_name}`)
  .replaceAll('Dr. [Name]', `Dr. ${clinic.dentist_name}`)
  .replaceAll('[Name]', clinic.dentist_name)
  .replaceAll('[Street address]', clinic.street_address)
  .replaceAll('[City, State, ZIP]', clinic.city_state_zip)
  .replaceAll('[Days]: [opening time] to [closing time]', clinic.hours)
  .replaceAll('(000) 000-0000', clinic.phone_display)
  .replaceAll('+10000000000', clinic.phone_number)
  .replaceAll('10000000000', clinic.whatsapp_number);

const clinicAddress = (element, clinic) => {
  element.replaceChildren(
    document.createTextNode(clinic.street_address),
    document.createElement('br'),
    document.createTextNode(clinic.city_state_zip)
  );
};

const outputAssetName = (file, index) => {
  const original = safeName(file.name);
  return `${String(index + 1).padStart(2, '0')}-${original}`;
};

const createZip = files => {
  const encoder = new TextEncoder();
  const crcTable = Uint32Array.from({ length: 256 }, (_, value) => {
    let crc = value;
    for (let bit = 0; bit < 8; bit += 1) crc = crc & 1 ? 0xedb88320 ^ (crc >>> 1) : crc >>> 1;
    return crc >>> 0;
  });
  const crc32 = bytes => {
    let crc = 0xffffffff;
    for (const byte of bytes) crc = crcTable[(crc ^ byte) & 0xff] ^ (crc >>> 8);
    return (crc ^ 0xffffffff) >>> 0;
  };
  const now = new Date();
  const dosTime = (now.getHours() << 11) | (now.getMinutes() << 5) | Math.floor(now.getSeconds() / 2);
  const dosDate = ((Math.max(1980, now.getFullYear()) - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate();
  const localRecords = [];
  const centralRecords = [];
  let localOffset = 0;

  for (const [filename, fileContent] of files) {
    const name = encoder.encode(filename);
    const content = fileContent instanceof Uint8Array ? fileContent : encoder.encode(fileContent);
    const checksum = crc32(content);

    const local = new Uint8Array(30 + name.length);
    const localView = new DataView(local.buffer);
    localView.setUint32(0, 0x04034b50, true);
    localView.setUint16(4, 20, true);
    localView.setUint16(6, 0x0800, true);
    localView.setUint16(8, 0, true);
    localView.setUint16(10, dosTime, true);
    localView.setUint16(12, dosDate, true);
    localView.setUint32(14, checksum, true);
    localView.setUint32(18, content.length, true);
    localView.setUint32(22, content.length, true);
    localView.setUint16(26, name.length, true);
    local.set(name, 30);
    localRecords.push(local, content);

    const central = new Uint8Array(46 + name.length);
    const centralView = new DataView(central.buffer);
    centralView.setUint32(0, 0x02014b50, true);
    centralView.setUint16(4, 20, true);
    centralView.setUint16(6, 20, true);
    centralView.setUint16(8, 0x0800, true);
    centralView.setUint16(10, 0, true);
    centralView.setUint16(12, dosTime, true);
    centralView.setUint16(14, dosDate, true);
    centralView.setUint32(16, checksum, true);
    centralView.setUint32(20, content.length, true);
    centralView.setUint32(24, content.length, true);
    centralView.setUint16(28, name.length, true);
    centralView.setUint32(42, localOffset, true);
    central.set(name, 46);
    centralRecords.push(central);
    localOffset += local.length + content.length;
  }

  const centralSize = centralRecords.reduce((size, record) => size + record.length, 0);
  const end = new Uint8Array(22);
  const endView = new DataView(end.buffer);
  endView.setUint32(0, 0x06054b50, true);
  endView.setUint16(8, files.size, true);
  endView.setUint16(10, files.size, true);
  endView.setUint32(12, centralSize, true);
  endView.setUint32(16, localOffset, true);
  return new Blob([...localRecords, ...centralRecords, end], { type: 'application/zip' });
};

const rewritePage = (markup, clinic, replacements) => {
  const doc = new DOMParser().parseFromString(markup, 'text/html');
  doc.title = replaceText(doc.title, clinic);
  doc.querySelectorAll('meta[content]').forEach(meta =>
    meta.setAttribute('content', replaceText(meta.getAttribute('content'), clinic))
  );

  const textWalker = doc.createTreeWalker(doc.body, NodeFilter.SHOW_TEXT);
  while (textWalker.nextNode()) {
    textWalker.currentNode.textContent = replaceText(textWalker.currentNode.textContent, clinic);
  }
  doc.body.querySelectorAll('*').forEach(element => {
    for (const attribute of [...element.attributes]) {
      element.setAttribute(attribute.name, replaceText(attribute.value, clinic));
    }
  });

  doc.querySelectorAll('address').forEach(address => clinicAddress(address, clinic));
  doc.querySelectorAll('a[href^="tel:"], a[href^="sms:"]').forEach(link => {
    link.href = `${link.protocol}${clinic.phone_number}`;
    if (/\d/.test(link.textContent)) link.textContent = clinic.phone_display;
  });
  doc.querySelectorAll('a[href*="wa.me/"]').forEach(link => {
    link.href = `https://wa.me/${clinic.whatsapp_number}`;
  });
  doc.querySelectorAll('a[href*="/book"], a[href="/book"]').forEach(link => {
    link.href = clinic.booking_url;
  });
  doc.querySelectorAll('form[action]').forEach(oldForm => {
    const section = doc.createElement('section');
    section.className = 'clinic-booking-link';
    const heading = oldForm.querySelector('h2');
    const title = doc.createElement('h2');
    title.textContent = heading?.textContent || 'Book an appointment';
    const link = doc.createElement('a');
    link.href = clinic.booking_url;
    link.textContent = 'Continue to booking';
    link.style.cssText = 'display:inline-block;padding:.8rem 1.2rem;border-radius:999px;background:#c26d53;color:#18181b;font-weight:700;text-decoration:none';
    section.append(title, link);
    oldForm.replaceWith(section);
  });

  doc.querySelectorAll('iframe[src*="google.com/maps?q="]').forEach(frame => {
    const destination = `${clinic.street_address}, ${clinic.city_state_zip}`;
    frame.src = `https://www.google.com/maps?q=${encodeURIComponent(destination)}&output=embed`;
  });
  doc.querySelectorAll('a[href*="google.com/maps/dir/"]').forEach(link => {
    const destination = `${clinic.street_address}, ${clinic.city_state_zip}`;
    link.href = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(destination)}`;
  });
  doc.querySelectorAll('a[href*="maps.apple.com/"]').forEach(link => {
    const destination = `${clinic.street_address}, ${clinic.city_state_zip}`;
    link.href = `https://maps.apple.com/?daddr=${encodeURIComponent(destination)}`;
  });

  doc.querySelectorAll('[data-cms]').forEach(element => element.removeAttribute('data-cms'));
  doc.querySelectorAll('script[src*="cms.js"]').forEach(script => script.remove());
  doc.querySelectorAll('img[src], video[poster], source[src], track[src]').forEach(element => {
    const attribute = element.matches('video') ? 'poster' : 'src';
    const sourcePath = localAssetPath(element.getAttribute(attribute));
    if (!sourcePath) return;
    const replacement = replacements.get(sourcePath);
    if (replacement) {
      element.setAttribute(attribute, `/${replacement}`);
    } else if (sourcePath.startsWith('images/') || sourcePath.startsWith('videos/')) {
      element.remove();
    }
  });

  doc.querySelectorAll('li').forEach(item => {
    if (item.querySelector('figure, .pair, .compare') && !item.querySelector('img')) item.remove();
  });
  doc.querySelectorAll('video').forEach(video => {
    if (!video.querySelector('source[src]')) {
      const wrapper = video.closest('details');
      (wrapper || video).remove();
    }
  });

  return `<!doctype html>\n${doc.documentElement.outerHTML}`;
};

const generateSite = async clinic => {
  const files = new Map();
  const replacements = new Map();
  let assetIndex = 0;

  for (const kind of Object.keys(mediaSlots)) {
    for (const [sourcePath, input] of mediaSlots[kind]) {
      const file = input.files?.[0];
      if (!file) continue;
      const target = `${kind}/${outputAssetName(file, assetIndex++)}`;
      files.set(target, new Uint8Array(await file.arrayBuffer()));
      replacements.set(sourcePath, target);
    }
  }

  for (const page of pageFiles) {
    const markup = await loadTemplate(page);
    files.set(page, rewritePage(markup, clinic, replacements));
  }

  const blob = createZip(files);
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${safeName(clinic.clinic_name).toLowerCase()}-website.zip`;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
};

form.addEventListener('submit', async event => {
  event.preventDefault();
  statusMessage.textContent = '';
  statusMessage.dataset.kind = '';
  generateButton.disabled = true;
  generateButton.textContent = 'Building your site…';
  try {
    const clinic = validateAndReadForm();
    if (!clinic) return;
    await generateSite(clinic);
    statusMessage.dataset.kind = 'success';
    statusMessage.textContent = 'Your ZIP is ready. Upload it to Cloudflare Pages, then check every page and link before sharing it.';
  } catch (error) {
    console.error('Website package could not be generated:', error);
    statusMessage.dataset.kind = 'error';
    statusMessage.textContent = error instanceof Error ? error.message : 'The site package could not be generated.';
  } finally {
    generateButton.disabled = false;
    generateButton.textContent = 'Build and download my website ZIP';
  }
});

discoverMedia().catch(error => {
  console.error('Website template could not be loaded:', error);
  statusMessage.dataset.kind = 'error';
  statusMessage.textContent = error instanceof Error ? error.message : 'Could not load the website template.';
});
