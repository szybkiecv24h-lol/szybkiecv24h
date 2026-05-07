module.exports = async (req, res) => {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Only POST allowed' });
  }

  try {
    const { PDFDocument, StandardFonts, rgb } = require('pdf-lib');
    const nodemailer = require('nodemailer');

    const body = req.body || {};
    const {
      name, email, phone, city, summary,
      experience, education, languages,
      style, headingColor, bodyColor,
      sectionOrder
    } = body;

    // --- Helpery kolorów ---
    function hexToRgbPdf(hex) {
      try {
        let h = String(hex || '').trim();
        if (h.startsWith('#')) h = h.slice(1);
        if (h.length === 3) h = h.split('').map(c => c + c).join('');
        if (!/^[0-9a-fA-F]{6}$/.test(h)) return rgb(0.17, 0.48, 0.90);
        const num = parseInt(h, 16);
        return rgb(((num >> 16) & 255) / 255, ((num >> 8) & 255) / 255, (num & 255) / 255);
      } catch (e) {
        return rgb(0.17, 0.48, 0.90);
      }
    }

    const pdfDoc = await PDFDocument.create();
    let page = pdfDoc.addPage([595.28, 841.89]);
    const { width, height } = page.getSize();
    const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
    const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);

    const hColor = hexToRgbPdf(headingColor || '#2c7be5');
    const bColor = hexToRgbPdf(bodyColor || '#111827');

    let y = height - 50;

    // Header
    page.drawText(name || 'Imię i Nazwisko', { x: 50, y, size: 24, font: fontBold, color: hColor });
    y -= 30;
    const contact = [phone, email, city].filter(Boolean).join('  |  ');
    page.drawText(contact, { x: 50, y, size: 10, font: fontRegular, color: bColor });
    y -= 40;

    // Sekcje
    const sections = (sectionOrder || 'experience,education,languages').split(',');
    for (const sec of sections) {
      if (y < 100) { page = pdfDoc.addPage([595.28, 841.89]); y = height - 50; }
      let title = '', content = '';
      if (sec === 'experience') { title = 'Doswiadczenie'; content = experience; }
      else if (sec === 'education') { title = 'Edukacja'; content = education; }
      else if (sec === 'languages') { title = 'Jezyki'; content = languages; }

      if (title && content) {
        page.drawText(title.toUpperCase(), { x: 50, y, size: 12, font: fontBold, color: hColor });
        y -= 15;
        content.split('\n').forEach(line => {
          page.drawText(line.trim(), { x: 50, y, size: 10, font: fontRegular, color: bColor });
          y -= 15;
        });
        y -= 10;
      }
    }

    const pdfBytes = await pdfDoc.save();

    // Konfiguracja SMTP z Vercel Env
    const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, MAIL_FROM } = process.env;

    if (!SMTP_HOST) {
      // Fallback: jeśli brak SMTP, zwróć PDF do przeglądarki
      res.setHeader('Content-Type', 'application/pdf');
      return res.send(Buffer.from(pdfBytes));
    }

    const transporter = nodemailer.createTransport({
      host: SMTP_HOST,
      port: Number(SMTP_PORT || 587),
      secure: Number(SMTP_PORT) === 465,
      auth: { user: SMTP_USER, pass: SMTP_PASS }
    });

    await transporter.sendMail({
      from: MAIL_FROM || SMTP_USER,
      to: email,
      subject: 'Twoje CV gotowe!',
      text: 'W załączniku znajdziesz swoje CV.',
      attachments: [{ filename: 'CV.pdf', content: Buffer.from(pdfBytes) }]
    });

    res.status(200).json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
