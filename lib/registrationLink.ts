// Link pendaftaran Google Form + tracking Meta (fbp/fbc/event_id) otomatis.
const FORM_URL =
  'https://docs.google.com/forms/d/e/1FAIpQLScJ-5nf2SwVLTWXwoysDFwEl81cNi-MbaI2PasTLT-mWlJBIw/viewform'

// ISI dengan ID kolom "ID Pendaftaran" dari link pre-filled Google Form, contoh: 'entry.123456789'
const ID_FIELD_ENTRY = 'entry.648327341'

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

const TRACK_PARAMS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'fbclid']

export function trackAndOpenRegistration(
  formUrl: string = FORM_URL,
  idFieldEntry: string = ID_FIELD_ENTRY
): void {
  const eventId = `OUR${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`.toUpperCase()
  const qs = new URLSearchParams(window.location.search)

  if (window.fbq) {
    // Hanya AddToCart di sini; Lead dikirim Apps Script via CAPI
    window.fbq('track', 'AddToCart', {}, { eventID: eventId })
  }

  // Semua data tracking digabung ke 1 kolom "ID Pendaftaran" (format query-string).
  // Apps Script: pecah dengan split('&') lalu split('=') dan decodeURIComponent.
  const data = new URLSearchParams()
  data.set('eid', eventId)
  data.set('fbp', getCookie('_fbp'))
  data.set('fbc', getFbc())
  TRACK_PARAMS.forEach((k) => qs.get(k) && data.set(k, qs.get(k) as string))
  data.set('ua', navigator.userAgent)
  data.set('url', window.location.origin + window.location.pathname)
  data.set('ts', String(Math.floor(Date.now() / 1000)))

  const url = new URL(formUrl)
  if (idFieldEntry) {
    url.searchParams.set('usp', 'pp_url')
    url.searchParams.set(idFieldEntry, data.toString())
  }
  window.open(url.toString(), '_blank')
}
