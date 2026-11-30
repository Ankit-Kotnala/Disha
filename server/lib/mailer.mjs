import nodemailer from "nodemailer";
import { normalizeEmail } from "./email-auth.mjs";

export function gmailSettings({ user, password, siteUrl, allowedOrigins }) {
  const address = normalizeEmail(user ?? "");
  const appPassword = (password ?? "").replace(/\s+/g, "");
  try {
    const site = new URL(siteUrl ?? "");
    const local = ["localhost", "127.0.0.1", "[::1]"].includes(site.hostname);
    if (!address || !/^[a-z0-9]{16}$/i.test(appPassword) || !allowedOrigins.includes(site.origin)
      || (site.protocol !== "https:" && !(local && site.protocol === "http:"))
      || site.username || site.password || site.search || site.hash) return null;
    return { user: address, password: appPassword, site };
  } catch { return null; }
}

export function createGmailSender(settings, createTransport = (options) => nodemailer.createTransport(options)) {
  return async ({ email, purpose, token }) => {
    const link = new URL(settings.site.href);
    link.hash = new URLSearchParams({ [purpose === "register" ? "email-register" : "email-reset"]: token }).toString();
    const subject = purpose === "register" ? "Finish creating your OpenLearning account" : "Reset your OpenLearning password";
    const text = `${subject}\n\nOpen this link to continue:\n${link.href}\n\nThis link expires soon and can be used once. If you did not request it, you can ignore this email.`;
    const transport = createTransport({
      host: "smtp.gmail.com", port: 465, secure: true,
      auth: { user: settings.user, pass: settings.password },
      connectionTimeout: 5000, greetingTimeout: 5000, socketTimeout: 10000,
    });
    try {
      await transport.sendMail({ from: { name: "OpenLearning", address: settings.user }, to: email, subject, text });
    } finally { transport.close(); }
  };
}
