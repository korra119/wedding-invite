'use strict';

const { date, timeZone, ceremony, reception, rsvpEndpoint, hero, gallery } = window.wedding;
const get = (id) => document.getElementById(id);
const dateLabel = new Intl.DateTimeFormat('en-US', {
  dateStyle: 'full', timeZone: 'UTC'
}).format(new Date(date + 'T00:00:00Z'));

document.querySelectorAll('.wedding-date').forEach((element) => {
  element.dateTime = date;
  element.textContent = dateLabel;
});

function localInstant(time) {
  const wallTime = Date.parse(date + 'T' + time + ':00Z');
  const clock = new Intl.DateTimeFormat('en-US', {
    timeZone, timeZoneName: 'longOffset'
  });
  let instant = wallTime;

  for (let attempt = 0; attempt < 2; attempt++) {
    const offset = clock.formatToParts(instant).find((part) => part.type === 'timeZoneName').value;
    const match = offset.match(/([+-])(\d\d):(\d\d)/);
    const minutes = match ? (Number(match[2]) * 60 + Number(match[3])) * (match[1] === '-' ? -1 : 1) : 0;
    instant = wallTime - minutes * 60_000;
  }
  return new Date(instant);
}

const countdownTarget = localInstant(ceremony.time || '00:00');
const counters = ['days', 'hours', 'minutes', 'seconds'].map(get);
const note = get('countdown-note');
const todayInZone = new Intl.DateTimeFormat('en-CA', {
  timeZone, year: 'numeric', month: '2-digit', day: '2-digit'
});
note.textContent = ceremony.time ? 'Counting down to the ceremony in Pacific Time' : 'Counting down to wedding day in Pacific Time';

function updateCountdown() {
  const remaining = Math.ceil((countdownTarget - Date.now()) / 1000);
  if (remaining <= 0) {
    get('countdown').hidden = true;
    note.textContent = todayInZone.format(new Date()) === date ? 'It’s wedding day!' : 'We got married on ' + dateLabel + '.';
    return false;
  }

  const values = [Math.floor(remaining / 86400), Math.floor(remaining / 3600) % 24, Math.floor(remaining / 60) % 60, remaining % 60];
  counters.forEach((element, index) => {
    element.textContent = String(values[index]).padStart(2, '0');
  });
  return true;
}

if (updateCountdown()) {
  const timer = setInterval(() => {
    if (!updateCountdown()) clearInterval(timer);
  }, 1000);
}

const eventTimeFormat = new Intl.DateTimeFormat('en-US', {
  timeZone, hour: 'numeric', minute: '2-digit'
});
for (const [id, event] of Object.entries({ ceremony, reception })) {
  const row = get(id);
  const displayTime = event.arrivalTime || event.time;
  if (displayTime) row.querySelector('.event-time').textContent = eventTimeFormat.format(localInstant(displayTime));
  if (event.name) row.querySelector('.venue').textContent = event.name;
  if (event.address) {
    const location = row.querySelector('.address');
    location.textContent = event.address;
    location.hidden = false;
  }
  const search = [event.name, event.address].filter(Boolean).join(', ');
  if (event.mapsUrl || search) {
    const link = row.querySelector('.map-link');
    link.href = event.mapsUrl || 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(search);
    link.setAttribute('aria-label', 'View ' + id + ' venue on Google Maps');
    link.hidden = false;
  }
}

const icsDate = (value) => value.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
const icsText = (value) => value.replace(/\\/g, '\\\\').replace(/\r\n|\r|\n/g, '\\n').replace(/[,;]/g, '\\$&');

get('calendar').addEventListener('click', () => {
  const nextDay = new Date(date + 'T00:00:00Z');
  nextDay.setUTCDate(nextDay.getUTCDate() + 1);
  const day = date.replace(/-/g, '');
  const schedule = ceremony.time
    ? ['DTSTART:' + icsDate(countdownTarget)]
    : ['DTSTART;VALUE=DATE:' + day, 'DTEND;VALUE=DATE:' + icsDate(nextDay).slice(0, 8)];
  const venue = [...new Set([ceremony.name, ceremony.address].filter(Boolean))].join(', ');
  const details = [
    'Celebrate the wedding of Varshini and Pei.',
    reception.time ? 'Reception at ' + eventTimeFormat.format(localInstant(reception.time)) + ' Pacific Time.' : ''
  ].filter(Boolean).join('\n');
  const calendar = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Varshini and Pei//Wedding Invitation//EN',
    'BEGIN:VEVENT', 'UID:varshini-pei-' + day + '@wedding-invitation',
    'DTSTAMP:' + icsDate(new Date()), ...schedule,
    'SUMMARY:Varshini & Pei’s Wedding', 'DESCRIPTION:' + icsText(details),
    ...(venue ? ['LOCATION:' + icsText(venue)] : []), 'END:VEVENT', 'END:VCALENDAR', ''
  ].join('\r\n');
  const url = URL.createObjectURL(new Blob([calendar], { type: 'text/calendar;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'varshini-and-pei.ics';
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});

if (hero.src) {
  const photo = get('hero-photo');
  photo.alt = hero.alt;
  if (hero.mobile) {
    photo.srcset = hero.mobile + ' 900w, ' + hero.src + ' 2000w';
    photo.sizes = '100vw';
  }
  if (hero.position) photo.style.objectPosition = hero.position;
  photo.src = hero.src;
  photo.hidden = false;
}

if (gallery.length) {
  const dialog = get('lightbox');
  const fullPhoto = get('lightbox-image');
  const photos = gallery.map(({ src, full, alt, position }) => {
    const button = document.createElement('button');
    const photo = document.createElement('img');
    button.type = 'button';
    button.setAttribute('aria-label', 'Enlarge photo: ' + alt);
    photo.src = src;
    photo.alt = alt;
    photo.loading = 'lazy';
    photo.decoding = 'async';
    if (position) photo.style.objectPosition = position;
    button.append(photo);
    button.addEventListener('click', () => {
      fullPhoto.alt = alt;
      fullPhoto.src = full || src;
      dialog.showModal();
    });
    return button;
  });
  get('photos').replaceChildren(...photos);
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });
}

const rsvpForm = get('rsvp-form');
const rsvpFields = get('rsvp-fields');
const rsvpStatus = get('rsvp-status');
const rsvpSubmit = rsvpForm.querySelector('[type="submit"]');
const rsvpNotes = get('rsvp-notes');
const rsvpReady = /^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(rsvpEndpoint);

function showRsvpStatus(message, error = false) {
  rsvpStatus.textContent = message;
  rsvpStatus.toggleAttribute('data-error', error);
}

function updateRsvpNotes() {
  const attending = rsvpForm.elements.attendance.value === 'yes';
  rsvpNotes.hidden = !attending;
  rsvpForm.elements.notes.disabled = !attending;
}

rsvpForm.elements.attendance.addEventListener('change', updateRsvpNotes);
rsvpForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (!rsvpReady || rsvpFields.disabled) return;

  const submission = Object.fromEntries(new FormData(rsvpForm));
  submission.notes ??= '';
  rsvpFields.disabled = true;
  rsvpSubmit.textContent = 'Sending…';
  showRsvpStatus('Sending your RSVP…');

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  try {
    // A simple POST avoids an OPTIONS preflight on Apps Script's redirect.
    const response = await fetch(rsvpEndpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
      body: JSON.stringify(submission),
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      signal: controller.signal
    });
    if (!response.ok) throw new Error('RSVP request failed');
    const { status } = await response.json();
    switch (status) {
      case 'saved':
        rsvpForm.reset();
        updateRsvpNotes();
        showRsvpStatus('Thank you! Your RSVP is on file. Please contact us if you need to change your reply.');
        break;
      case 'invalid':
        showRsvpStatus('Please check your details and try again.', true);
        break;
      default:
        throw new Error('RSVP temporarily unavailable');
    }
  } catch (error) {
    showRsvpStatus('We couldn’t confirm your RSVP. Please try again using the same email address.', true);
  } finally {
    clearTimeout(timeout);
    rsvpFields.disabled = false;
    rsvpSubmit.textContent = 'Send RSVP';
  }
});

rsvpSubmit.disabled = !rsvpReady;
updateRsvpNotes();
if (rsvpReady) showRsvpStatus('');

if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        entry.target.classList.add('entered');
        observer.unobserve(entry.target);
      }
    }
  }, { threshold: 0.12 });
  document.querySelectorAll('.reveal').forEach((section) => observer.observe(section));
}
