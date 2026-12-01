import { isValid } from "mailchecker";

const GMAIL = new Set(["gmail.com", "googlemail.com"]);
// Providers where "+tag" is documented as an alias of the same inbox.
const PLUS_ALIAS = new Set([...GMAIL, "outlook.com", "hotmail.com", "live.com", "icloud.com", "me.com", "proton.me", "protonmail.com", "fastmail.com"]);

/** One key per inbox: drops +tags on alias-aware providers and dots for Gmail, so aliases can't claim extra trials. */
export function canonicalEmail(email: string) {
  const at = email.lastIndexOf("@");
  let user = email.slice(0, at).toLowerCase();
  let domain = email.slice(at + 1).toLowerCase();
  if (PLUS_ALIAS.has(domain)) user = user.split("+")[0];
  if (GMAIL.has(domain)) {
    user = user.replace(/\./g, "");
    domain = "gmail.com";
  }
  return `${user}@${domain}`;
}

export const isDisposableEmail = (email: string) => !isValid(email);
