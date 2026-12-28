import nodemailer from 'nodemailer';

export function getSmtpCredentials() {
  const host = String(process.env.SMTP_HOST || 'smtp.gmail.com').trim();
  const port = parseInt(String(process.env.SMTP_PORT || '465').trim(), 10) || 465;
  const user = String(process.env.SMTP_USER || '').trim();
  const pass = String(process.env.SMTP_PASS || '').replace(/\s+/g, '');
  return { host, port, user, pass };
}

export function isMailerConfigured() {
  const { user, pass } = getSmtpCredentials();
  return Boolean(user && pass);
}

function createTransport(host, port, user, pass) {
  return nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    requireTLS: port === 587,
    family: 4,
    auth: { user, pass },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
  });
}

export async function deliverMail({ to, subject, text, html }) {
  const { host, port, user, pass } = getSmtpCredentials();
  if (!user || !pass) {
    const err = new Error('Server Gmail SMTP credentials (SMTP_USER / SMTP_PASS) are missing.');
    err.statusCode = 400;
    throw err;
  }

  const mail = {
    from: { name: 'Raees Khan Khyber Shinwari Tikka', address: user },
    to,
    subject,
    text,
    html,
  };

  try {
    return await createTransport(host, port, user, pass).sendMail(mail);
  } catch (err) {
    const isNetworkIssue =
      err?.code === 'ETIMEDOUT' ||
      err?.code === 'ECONNREFUSED' ||
      err?.code === 'ESOCKET';
    if (isNetworkIssue && port !== 587) {
      return await createTransport(host, 587, user, pass).sendMail(mail);
    }
    throw err;
  }
}
