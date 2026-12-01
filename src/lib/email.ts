import { isValid } from "mailchecker";

const GMAIL = new Set(["gmail.com", "googlemail.com"]);

/** One key per inbox: drops +tags everywhere and dots for Gmail, so aliases can't claim extra trials. */
export function canonicalEmail(email: string) {
  const at = email.lastIndexOf("@");
  let user = email.slice(0, at).toLowerCase().split("+")[0];
  let domain = email.slice(at + 1).toLowerCase();
  if (GMAIL.has(domain)) {
    user = user.replace(/\./g, "");
    domain = "gmail.com";
  }
  return `${user}@${domain}`;
}

export const isDisposableEmail = (email: string) => !isValid(email);
