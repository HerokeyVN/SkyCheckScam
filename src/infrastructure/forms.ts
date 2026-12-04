// Legacy Google Forms gateway, audited in js/report.js of the original site.
// Receipt cannot be verified from the browser: the hidden-iframe load event only
// proves a navigation happened, so callers must report "attempted, unconfirmed".
export const GOOGLE_FORM_ACTION = 'https://docs.google.com/forms/u/0/d/e/1FAIpQLSe_msUldJy3GKEih3JnUfBU5rThfpjM1pnM9ZYR5-Isn923tQ/formResponse'
export const FORM_ENTRIES = {
  contactInfo: 'entry.1178867741',
  scamType: 'entry.2057600907',
  description: 'entry.708300666',
  warningLinks: 'entry.414394640',
  evidenceUrl: 'entry.779698689',
  reporterContact: 'entry.760914841'
} as const
export function submitToGoogleForms(fields: Record<string, string>): void {
  const iframe = document.createElement('iframe')
  iframe.name = 'scs-hidden-iframe'; iframe.style.display = 'none'
  document.body.appendChild(iframe)
  const form = document.createElement('form')
  form.method = 'POST'; form.action = GOOGLE_FORM_ACTION; form.target = 'scs-hidden-iframe'
  for (const [name, value] of Object.entries(fields)) {
    const input = document.createElement('input')
    input.type = 'hidden'; input.name = name; input.value = value
    form.appendChild(input)
  }
  document.body.appendChild(form)
  form.submit()
  setTimeout(() => { form.remove(); iframe.remove() }, 4000)
}
