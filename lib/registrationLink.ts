// Link pendaftaran Google Form + tracking Meta (fbp/fbc/event_id) otomatis.
const FORM_URL =
  'https://docs.google.com/forms/d/e/1FAIpQLScJ-5nf2SwVLTWXwoysDFwEl81cNi-MbaI2PasTLT-mWlJBIw/viewform'

// ISI dengan ID kolom "ID Pendaftaran" dari link pre-filled Google Form, contoh: 'entry.123456789'
const ID_FIELD_ENTRY = 'entry.XXXXXXXXX'

function getCookie(name: string): string {
  const m = document.cookie.match(new RegExp('(?:^|; )' + name + '=([^;]*)'))
  return m ? decodeURIComponent(m[1]) : ''
}

function getFbc(): string {
  const cookie = getCookie('_fbc')
  if (cookie) return cookie
  const fbclid = new URLSearchParams(window.location.search).get('fbclid')
  return fbclid ? `fb.1.${Date.now()}.${fbclid}` : ''
}

export function trackAndOpenRegistration(): void {
  const eventId = `OUR${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`.toUpperCase()
  const fbp = getCookie('_fbp')
  const fbc = getFbc()

  if (window.fbq) {
    // eventID dipakai untuk deduplikasi jika nanti ada Conversions API
    window.fbq('track', 'Lead', {}, { eventID: eventId })
    window.fbq('track', 'AddToCart', {}, { eventID: eventId + '-atc' })
  }

  const url = new URL(FORM_URL)
  if (!ID_FIELD_ENTRY.includes('XXXX')) {
    url.searchParams.set('usp', 'pp_url')
    // Format: eventId|fbp|fbc  (pisahkan di Sheet dengan SPLIT)
    url.searchParams.set(ID_FIELD_ENTRY, [eventId, fbp, fbc].join('|'))
  }
  window.open(url.toString(), '_blank')
}
