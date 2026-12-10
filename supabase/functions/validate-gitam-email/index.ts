// Auth "Before User Created" hook — optional extra backend layer.
// Deploy: `supabase functions deploy validate-gitam-email`
// Then wire it in Supabase Dashboard → Authentication → Hooks →
// "Before User Created" → select this function.
// If this hook is NOT wired, registration is still protected: the app
// rejects non-GITAM emails in the signup form, and upsert_my_profile()
// (migration 0006) rejects non-GITAM auth emails server-side, so a
// non-GITAM account can never complete a profile or create a listing.
const ALLOWED = ["student.gitam.edu", "gitam.in"];

Deno.serve(async (req) => {
  try {
    const payload = await req.json();
    const email = String(payload?.user?.email ?? "").trim().toLowerCase();
    const domain = email.slice(email.lastIndexOf("@") + 1);
    if (!ALLOWED.includes(domain)) {
      return new Response(
        JSON.stringify({
          error: { message: "Only GITAM email addresses are allowed to register." },
        }),
        { status: 400, headers: { "Content-Type": "application/json" } },
      );
    }
    return new Response(JSON.stringify({}), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch {
    return new Response(JSON.stringify({ error: { message: "Invalid hook payload." } }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }
});
