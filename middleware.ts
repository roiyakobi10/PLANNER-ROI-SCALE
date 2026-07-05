import { withAuth } from "next-auth/middleware";

// Kept minimal and Edge-safe on purpose: don't import authOptions here
// (it pulls in @supabase/supabase-js and googleapis, which don't belong
// in the Edge runtime). Just mirror the signIn page path.
export default withAuth({
  pages: { signIn: "/signin" },
});

export const config = {
  // Exact-match on purpose, not a negative-lookahead over everything:
  // a lookahead like (?!invite|signin|...) matches by *prefix*, so a
  // future page like "/invited-friends" would slip through unprotected
  // just because its name starts with "invite". As new protected pages
  // are added, list them here explicitly instead of trying to get a
  // catch-all regex exactly right.
  matcher: ["/"],
};
