// The only email we trust is the one Clerk signed into the token, and only once verified
export function verifiedEmail(identity: { email?: string; emailVerified?: boolean }): string {
  return identity.emailVerified === true ? (identity.email ?? "").toLowerCase().trim() : "";
}

export function isAdmin(identity: { email?: string; emailVerified?: boolean }): boolean {
  const email = verifiedEmail(identity);
  const admins = (process.env.ADMIN_EMAILS ?? "").split(",").map((e) => e.trim().toLowerCase());
  return Boolean(email) && admins.includes(email);
}
