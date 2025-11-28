export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;

    // HOME PAGE
    if (path === "/") return env.ASSETS.fetch("/index.html");

    // DASHBOARD
    if (path === "/home" || path === "/home.html") {
      const user = url.searchParams.get("user");
      if (!user) return Response.redirect("/login.html", 302);
      return env.ASSETS.fetch("/home.html"); // ALWAYS without query
    }

    // STATIC PAGES
    if (path === "/login.html") return env.ASSETS.fetch("/login.html");
    if (path === "/signup.html") return env.ASSETS.fetch("/signup.html");
    if (path === "/instagram.html") return env.ASSETS.fetch("/instagram.html");
    if (path === "/instagram") return env.ASSETS.fetch("/instagram.html");
	if (path === "/logout") return env.ASSETS.fetch("/login.html");

    // API ROUTES
    if (path === "/api/signup" && request.method === "POST") 
      return signupUser(request, env);

    if (path === "/api/login" && request.method === "POST") 
      return loginUser(request, env);

    if (path === "/api/link-instagram" && request.method === "POST") 
      return linkInstagram(request, env);

    if (path === "/api/get-user" && request.method === "GET")
      return getUserInfo(request, env);

    // BLOCK ALL UNKNOWN URLS THAT BREAK ASSETS
    if (path.startsWith("/.well-known")) 
      return new Response("Not allowed", { status: 404 });

	else 
 		return Response.redirect("/login.html", 302);

    // FALLBACK — CLEAN PATH (NO QUERY)
    return env.ASSETS.fetch(path);
  }
};

//
// SIGNUP
//
async function signupUser(request, env) {
  const form = await request.formData();
  const email = form.get("email");
  const password = form.get("password");

  const hashed = password;

  try {
    await env.DB.prepare(
      "INSERT INTO users (email, password) VALUES (?, ?)"
    ).bind(email, hashed).run();
  } catch {
    return new Response("Email already exists", { status: 400 });
  }

  return Response.redirect("/login.html", 302);
}

//
// LOGIN
//
async function loginUser(request, env) {
  const url = new URL(request.url);
  const form = await request.formData();
  const email = form.get("email");
  const password = form.get("password");

  const hashed = password;

  const user = await env.DB.prepare(
    "SELECT * FROM users WHERE email=?"
  ).bind(email).first();

  if (!user) return new Response("Invalid email or password", { status: 401 });

  return Response.redirect(`${url.origin}/home?user=${user.id}`, 302);
}

//
// LINK INSTAGRAM
//
async function linkInstagram(request, env) {
  const url = new URL(request.url);
  const form = await request.formData();
  const instaUser = form.get("insta_username");
  const instaPass = form.get("password_text");
  const userId = form.get("user_id");


  if (!userId || !instaUser || !instaPass ) 
    return new Response("Missing fields", { status: 400 });


  await env.DB.prepare(
    "INSERT INTO insta_account (user_id, insta_username, password_text) VALUES (?, ?, ?)"
  ).bind(userId, instaUser, instaPass).run();

  return Response.redirect(`${url.origin}/home?user=${userId}`, 302);
}

//
// GET USER INFO (USED BY DASHBOARD)
//
async function getUserInfo(request, env) {
  const url = new URL(request.url);
  const userId = url.searchParams.get("user");

  const user = await env.DB.prepare(
    "SELECT id, email, earning_money FROM users WHERE id=?"
  ).bind(userId).first();

  const insta = await env.DB.prepare(
    "SELECT insta_username FROM insta_account WHERE user_id=?"
  ).bind(userId).first();

  return Response.json({
    email: user?.email || "",
    earning_money: user?.earning_money || "0.0",
    insta: insta?.insta_username || null
  });
}
