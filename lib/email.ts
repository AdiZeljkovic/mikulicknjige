import nodemailer from 'nodemailer'
import { SITE } from './seo'
import { formatMoney } from './format'
import { domaciRedovi, devizniRedovi } from './placanje'

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'localhost',
  port: parseInt(process.env.SMTP_PORT || '587'),
  secure: false,
  // Bez ovih timeouta nodemailer čeka do 2 minute na mrtav SMTP host
  connectionTimeout: 5000,
  greetingTimeout: 5000,
  socketTimeout: 8000,
  auth: process.env.SMTP_USER && process.env.SMTP_PASS ? {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  } : undefined,
})

const FROM = `Art Rabic <${process.env.SMTP_FROM || process.env.SMTP_USER || 'info@mikulicknjige.com'}>`
const ADMIN = process.env.ADMIN_EMAIL || process.env.SMTP_USER || 'info@mikulicknjige.com'

/**
 * Escape korisničkog unosa prije ubacivanja u HTML tijelo emaila.
 * Bez ovoga pošiljalac kroz kontakt formu može poslati `<a href="...">` i
 * adminu u inbox stigne uvjerljiva phishing poruka pod našim brandom.
 */
function esc(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

export type OrderMail = {
  id: number
  firstName: string
  lastName: string
  email: string
  phone: string
  address: string
  city: string
  zip: string
  country: string
  note?: string | null
  currency: 'BAM' | 'EUR'
  items: { title: string; author: string; quantity: number; unitPrice: number }[]
  subtotal: number
  deliveryFee: number
  total: number
}

type ContactData = {
  name: string
  email: string
  subject: string
  message: string
}

function redoviHtml(redovi: [string, string][]) {
  return redovi
    .map(([k, v]) => `<tr><td style="padding:4px 16px 4px 0;color:#666;white-space:nowrap;vertical-align:top">${esc(k)}:</td><td style="padding:4px 0"><strong>${esc(v)}</strong></td></tr>`)
    .join('')
}

function stavkeHtml(order: OrderMail) {
  const m = (n: number) => formatMoney(n, order.currency)
  const redovi = order.items
    .map(i => `
          <tr>
            <td style="padding:8px 0;border-bottom:1px solid #eee"><strong>${esc(i.title)}</strong><br><span style="color:#666;font-size:13px">${esc(i.author)}</span></td>
            <td style="padding:8px 12px;border-bottom:1px solid #eee;white-space:nowrap;color:#666">${i.quantity} × ${m(i.unitPrice)}</td>
            <td style="padding:8px 0;border-bottom:1px solid #eee;white-space:nowrap;text-align:right">${m(i.unitPrice * i.quantity)}</td>
          </tr>`)
    .join('')
  return `
        <table style="width:100%;border-collapse:collapse;margin:20px 0;font-size:15px">
          ${redovi}
          <tr><td colspan="2" style="padding:8px 0;color:#666">Dostava (BH Pošta, ${esc(order.country)})</td><td style="padding:8px 0;text-align:right;white-space:nowrap">${m(order.deliveryFee)}</td></tr>
          <tr><td colspan="2" style="padding:8px 0;font-weight:bold;border-top:2px solid #1a1a1a">Ukupno za uplatu</td><td style="padding:8px 0;font-weight:bold;border-top:2px solid #1a1a1a;text-align:right;white-space:nowrap">${m(order.total)}</td></tr>
        </table>`
}

/** Uputa za uplatu: iz BiH na domaći račun u KM, iz inostranstva na devizni račun u eurima. */
function uplataHtml(order: OrderMail) {
  const iznos = formatMoney(order.total, order.currency)
  const domaca = order.currency === 'BAM'
  return `
        <div style="margin-top:24px;padding:16px 20px;background:#f7f5f0;border-left:3px solid #c41e3a">
          <h3 style="margin:0 0 8px">${domaca ? 'Uputa za uplatu' : 'Uplata iz inostranstva'}</h3>
          <p style="margin:0 0 12px;font-size:14px">Molimo uplatite <strong>${iznos}</strong> na račun ispod. Kao svrhu uplate obavezno navedite broj narudžbe. Knjige šaljemo BH Poštom čim uplata bude evidentirana.</p>
          <p style="margin:0 0 12px;font-size:14px"><strong>${domaca ? 'Troškove banke snosi uplatilac.' : 'Sve troškove banke, uključujući troškove posredničkih banaka, snosi uplatilac (u nalogu odaberite opciju OUR), tako da na račun stigne puni iznos.'}</strong></p>
          <table style="border-collapse:collapse;font-size:14px">${redoviHtml(domaca ? domaciRedovi(order.id, iznos) : devizniRedovi(order.id, iznos))}</table>
        </div>`
}

export async function sendOrderConfirmation(order: OrderMail) {
  await transporter.sendMail({
    from: FROM,
    to: order.email,
    // Kupac klikne „Odgovori" → poruka ide na adresu koju izdavač stvarno čita.
    replyTo: ADMIN,
    subject: `Potvrda narudžbe #${order.id} — Art Rabic`,
    html: `
      <div style="font-family:Georgia,serif;max-width:600px;margin:0 auto;color:#1a1a1a">
        <h2 style="border-bottom:2px solid #c41e3a;padding-bottom:12px">Hvala na narudžbi, ${esc(order.firstName)}!</h2>
        <p>Vaša narudžba <strong>#${order.id}</strong> je primljena.</p>
        ${stavkeHtml(order)}
        ${uplataHtml(order)}
        <h3 style="margin-top:24px">Adresa dostave</h3>
        <p>${esc(order.firstName)} ${esc(order.lastName)}<br>${esc(order.address)}<br>${esc(order.zip)} ${esc(order.city)}<br>${esc(order.country)}<br>Tel: ${esc(order.phone)}</p>
        ${order.note ? `<p><strong>Napomena:</strong> ${esc(order.note)}</p>` : ''}
        <p style="margin-top:24px;font-size:14px">Za sva pitanja odgovorite na ovaj e-mail.</p>
        <hr style="border:none;border-top:1px solid #eee;margin:24px 0">
        <p style="color:#999;font-size:12px">Art Rabic — ${SITE.address.street}, ${SITE.address.city} | mikulicknjige.com</p>
      </div>
    `,
  })
}

export async function sendOrderNotification(order: OrderMail) {
  const brojKnjiga = order.items.reduce((n, i) => n + i.quantity, 0)
  await transporter.sendMail({
    from: FROM,
    to: ADMIN,
    replyTo: order.email,
    subject: `Nova narudžba #${order.id} — ${brojKnjiga} ${brojKnjiga === 1 ? 'knjiga' : brojKnjiga < 5 ? 'knjige' : 'knjiga'}, ${formatMoney(order.total, order.currency)}${order.currency === 'EUR' ? ` (${order.country})` : ''}`,
    html: `
      <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;color:#1a1a1a">
        <h2>Nova narudžba #${order.id}</h2>
        <p style="color:#666">Plaćanje: uplata na račun${order.currency === 'EUR' ? ' (devizni, EUR)' : ''}. Kupcu je poslana uputa za uplatu; knjige poslati kad uplata stigne.</p>
        ${stavkeHtml(order)}
        <table style="width:100%;border-collapse:collapse">
          <tr><td style="padding:6px 0;color:#666">Kupac:</td><td>${esc(order.firstName)} ${esc(order.lastName)}</td></tr>
          <tr><td style="padding:6px 0;color:#666">Email:</td><td><a href="mailto:${esc(order.email)}">${esc(order.email)}</a></td></tr>
          <tr><td style="padding:6px 0;color:#666">Telefon:</td><td>${esc(order.phone)}</td></tr>
          <tr><td style="padding:6px 0;color:#666">Adresa:</td><td>${esc(order.address)}, ${esc(order.zip)} ${esc(order.city)}, ${esc(order.country)}</td></tr>
          ${order.note ? `<tr><td style="padding:6px 0;color:#666">Napomena:</td><td>${esc(order.note)}</td></tr>` : ''}
        </table>
      </div>
    `,
  })
}

export async function sendContactNotification(data: ContactData) {
  await transporter.sendMail({
    from: FROM,
    to: ADMIN,
    replyTo: data.email,
    subject: `Kontakt forma: ${data.subject}`,
    html: `
      <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;color:#1a1a1a">
        <h2>Nova poruka s kontakt forme</h2>
        <table style="width:100%;border-collapse:collapse">
          <tr><td style="padding:6px 0;color:#666">Ime:</td><td>${esc(data.name)}</td></tr>
          <tr><td style="padding:6px 0;color:#666">Email:</td><td><a href="mailto:${esc(data.email)}">${esc(data.email)}</a></td></tr>
          <tr><td style="padding:6px 0;color:#666">Tema:</td><td>${esc(data.subject)}</td></tr>
        </table>
        <h3 style="margin-top:20px">Poruka:</h3>
        <p style="background:#f5f5f5;padding:16px;border-left:3px solid #c41e3a;white-space:pre-wrap">${esc(data.message)}</p>
        <p style="color:#999;font-size:12px">Odgovorite direktno na ovaj email — Reply-To je postavljen na adresu pošiljaoca.</p>
      </div>
    `,
  })
}
