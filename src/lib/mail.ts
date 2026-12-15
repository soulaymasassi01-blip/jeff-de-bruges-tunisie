import "server-only";
import nodemailer from "nodemailer";

export function mailConfigured(): boolean {
  return Boolean(process.env.SMTP_HOST && process.env.MAIL_FROM);
}

export type MailStatus = "envoyee" | "echec" | "non_configuree";

/** Envoi SMTP (ex. Brevo, Mailjet, Google Workspace, Resend SMTP). Le texte est toujours en clair (pas de HTML injectable). */
export async function sendMail(to: string, subject: string, text: string, replyTo?: string): Promise<MailStatus> {
  if (!mailConfigured() || !to) return "non_configuree";
  try {
    const t = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT ?? 587),
      secure: Number(process.env.SMTP_PORT ?? 587) === 465,
      auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
    });
    await t.sendMail({ from: process.env.MAIL_FROM, to, subject: subject.replace(/[\r\n]/g, " "), text, replyTo });
    return "envoyee";
  } catch (e) {
    console.error("[mail] échec d'envoi :", (e as Error).message);
    return "echec";
  }
}
