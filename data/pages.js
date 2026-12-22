// Static pages. Har page site config se text banata hai.
// NOTE: ye general templates hain, legal advice nahi. Live karne se pehle apne hisaab se review karo.
const UPDATED = 'December 2026';

module.exports = {
  about: (s) => ({
    title: `About ${s.name}`,
    description: `${s.name} offers free online tools that run in your browser. Learn what we do and why.`,
    sections: [
      { h: 'What is ' + s.name + '?', p: [`${s.name} is a collection of free online tools for everyday PDF, image, developer and design tasks. No sign-up is needed and most tools work without sending your files anywhere.`] },
      { h: 'Privacy first', p: ['Our tools process your data inside your own browser. Your files and text stay on your device while you use a tool.'] },
      { h: 'Get in touch', p: [`Found a bug or want a new tool? ${s.email ? 'Email us at ' + s.email : 'Message us on WhatsApp at ' + s.whatsapp}.`] }
    ]
  }),
  contact: (s) => ({
    title: 'Contact Us',
    description: `Contact ${s.name} for feedback, bug reports and tool requests.`,
    sections: [
      ...(s.email ? [{ h: 'Email', p: [`For feedback, bug reports, tool requests or business enquiries, write to ${s.email}.`] }] : []),
      { h: 'WhatsApp and phone', p: [`WhatsApp: ${s.whatsapp} (${s.whatsappUrl})`, `Mobile: ${s.phone}`] },
      { h: 'Social media', p: [`Facebook: ${s.social.facebook}`, `TikTok: ${s.social.tiktok}`] },
      { h: 'Developer', p: [`${s.name} is built and maintained by ${s.author}, a website and APK developer.`] },
      { h: 'Helpful details', p: ['If you are reporting a problem, please include the tool name, your browser and device, and what you expected to happen.'] }
    ]
  }),
  'privacy-policy': (s) => ({
    title: 'Privacy Policy',
    updated: UPDATED,
    description: `How ${s.name} handles your data and privacy.`,
    sections: [
      { h: 'Your files and text', p: [`Our tools run in your browser. Content you open or paste into a tool is processed on your device and is not uploaded to our servers.`] },
      { h: 'Data stored in your browser', p: ['We use your browser storage to remember small preferences: your theme (light or dark), recently used tools and your cookie choice. This data stays on your device and you can clear it at any time from your browser settings.'] },
      { h: 'Analytics and advertising', p: [s.gaId ? 'With your consent, we use Google Analytics to understand how the site is used. Until you accept, analytics and advertising storage stays disabled.' : 'This site does not currently use analytics or advertising cookies.', 'If we add analytics or advertising in the future, we will ask for your consent first and update this page.'] },
      { h: 'Third-party services', p: ['Fonts and icons may be loaded from Google Fonts. Those requests may be visible to the provider under its own privacy policy.'] },
      { h: 'Children', p: ['This site is not directed at children under 13 and we do not knowingly collect personal information from them.'] },
      { h: 'Contact', p: [`Questions about this policy? ${s.email ? 'Email ' + s.email : 'WhatsApp ' + s.whatsapp}.`] }
    ]
  }),
  terms: (s) => ({
    title: 'Terms of Use',
    updated: UPDATED,
    description: `The terms for using ${s.name}.`,
    sections: [
      { h: 'Acceptance', p: [`By using ${s.name} you agree to these terms. If you do not agree, please do not use the site.`] },
      { h: 'Use of the tools', p: ['The tools are provided free of charge for lawful personal and commercial use. Please do not misuse the site, attempt to disrupt it, or use it to process content you have no right to use.'] },
      { h: 'No warranty', p: ['The tools are provided "as is" without warranties of any kind. Always keep a copy of your original files, as we cannot guarantee that results are error-free.'] },
      { h: 'Limitation of liability', p: [`To the fullest extent permitted by law, ${s.name} is not liable for any loss or damage arising from use of the site or its tools.`] },
      { h: 'Changes', p: ['We may update these terms from time to time. Continued use of the site means you accept the updated terms.'] }
    ]
  }),
  'cookie-policy': (s) => ({
    title: 'Cookie Policy',
    updated: UPDATED,
    description: `How ${s.name} uses cookies and browser storage.`,
    sections: [
      { h: 'What we store', p: ['We use browser storage (localStorage) for your theme, recently used tools and cookie choice. These are needed for the site to remember your preferences.'] },
      { h: 'Optional cookies', p: [s.gaId ? 'Analytics and advertising cookies are only set after you accept them in the cookie banner.' : 'No analytics or advertising cookies are set at the moment.'] },
      { h: 'Your choices', p: ['You can change your cookie choice with the Cookie Settings link in the footer, or clear site data in your browser settings.'] }
    ]
  }),
  disclaimer: (s) => ({
    title: 'Disclaimer',
    updated: UPDATED,
    description: `Disclaimer for ${s.name}.`,
    sections: [
      { h: 'General information', p: [`The tools and information on ${s.name} are provided for general use only. We make reasonable efforts to keep them accurate and working, but we do not guarantee results.`] },
      { h: 'Professional use', p: ['Do not rely on the tools as a substitute for professional advice. You are responsible for checking output before using it for important work.'] },
      { h: 'External links', p: ['We are not responsible for the content or practices of third-party sites we may link to.'] }
    ]
  })
};
