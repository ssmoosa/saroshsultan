// ============================================================
// SITE CONFIG — edit these values, then run `node build.mjs`.
// Anything left empty renders as a clearly marked placeholder.
// ============================================================
export default {
  // Final public URL (no trailing slash). Change when the custom domain is connected.
  siteUrl: process.env.SITE_URL || 'https://ssmoosa.github.io',
  // Path prefix if served from a sub-folder (e.g. '/repo-name'). Keep '' for a root domain.
  basePath: process.env.BASE_PATH ?? '/saroshsultan',

  name: 'Muhammad Sarosh Sultan',
  fullName: 'Advocate Muhammad Sarosh Sultan',
  title: 'Advocate · Tax Attorney · Systems Builder',
  city: 'Karachi, Pakistan',

  // ---- CONTACT PLACEHOLDERS (fill these in) ----
  email: '',            // e.g. 'office@yourdomain.com'
  phone: '',            // e.g. '+92 3xx xxxxxxx'
  whatsapp: '',         // digits only, e.g. '923001234567'
  officeAddress: '',    // full street address in Karachi
  linkedin: '',         // full LinkedIn profile URL
  bookingUrl: '',       // Calendly / Cal.com link for discovery calls
  formEndpoint: '',     // Formspree / Basin / Cloudflare Worker URL that accepts POSTed form data

  firms: {
    ssm: { name: 'SS Moosa Associates', url: 'https://ssmoosa.com', domain: 'ssmoosa.com' },
    lv:  { name: 'Law Vista LLP', url: 'https://law-vista.com', domain: 'law-vista.com' },
    dt:  { name: 'DeTax Pvt. Ltd.', url: 'https://detac.pk', domain: 'detac.pk' },
  },

  // Set to true once real, client-approved testimonials are added in content/testimonials.json
  showTestimonials: false,
};
