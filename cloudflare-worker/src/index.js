import { Client } from "pg";
import { SignJWT, jwtVerify } from "jose";

const encoder = new TextEncoder();
const MAX_IMAGE_BYTES = 10 * 1024 * 1024;

function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      ...headers,
    },
  });
}

function corsHeaders(request, env) {
  const origin = request.headers.get("Origin");
  const allowed = (env.CORS_ALLOWED_ORIGINS || "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

  if (!origin) return {};
  if (allowed.length > 0 && !allowed.includes(origin)) {
    return { "Vary": "Origin" };
  }

  return {
    "Access-Control-Allow-Origin": allowed.length > 0 ? origin : "*",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Authorization, Content-Type",
    "Access-Control-Max-Age": "86400",
    "Vary": "Origin",
  };
}

function respond(request, env, data, status = 200) {
  const headers = corsHeaders(request, env);
  if (request.headers.get("Origin") && !headers["Access-Control-Allow-Origin"]) {
    return json({ message: "This origin is not allowed by the BloomSpace API." }, 403, headers);
  }
  return json(data, status, headers);
}

async function withDatabase(env, callback) {
  if (!env.HYPERDRIVE?.connectionString) {
    throw new Error("DATABASE_NOT_CONFIGURED");
  }

  const client = new Client({
    connectionString: env.HYPERDRIVE.connectionString,
    connectionTimeoutMillis: 5000,
  });

  try {
    await client.connect();
    return await callback(client);
  } finally {
    await client.end().catch(() => {});
  }
}

async function isRateLimited(db, request, action, limit) {
  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  const result = await db.query(
    `INSERT INTO api_rate_limits (key_hash, window_started_at, request_count)
     VALUES (encode(digest($1, 'sha256'), 'hex'), NOW(), 1)
     ON CONFLICT (key_hash) DO UPDATE SET
       window_started_at = CASE
         WHEN api_rate_limits.window_started_at <= NOW() - INTERVAL '15 minutes' THEN NOW()
         ELSE api_rate_limits.window_started_at
       END,
       request_count = CASE
         WHEN api_rate_limits.window_started_at <= NOW() - INTERVAL '15 minutes' THEN 1
         ELSE api_rate_limits.request_count + 1
       END
     RETURNING request_count`,
    [`${action}:${ip}`],
  );
  return Number(result.rows[0].request_count) > limit;
}

function publicUser(row) {
  return {
    id: String(row.id),
    fullName: row.full_name,
    email: row.email,
    createdAt: row.created_at,
  };
}

function validateAuthConfiguration(env) {
  if (!env.JWT_SECRET || env.JWT_SECRET.length < 32) {
    throw new Error("AUTH_NOT_CONFIGURED");
  }
}

async function issueToken(userId, env) {
  const secret = encoder.encode(env.JWT_SECRET);
  return new SignJWT({})
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(String(userId))
    .setIssuedAt()
    .setExpirationTime("7d")
    .setIssuer("bloomspace-api")
    .setAudience("bloomspace-mobile")
    .sign(secret);
}

async function authenticatedUser(request, env) {
  validateAuthConfiguration(env);
  const header = request.headers.get("Authorization") || "";
  const [scheme, token] = header.split(" ");
  if (scheme !== "Bearer" || !token) return null;

  try {
    const { payload } = await jwtVerify(token, encoder.encode(env.JWT_SECRET), {
      algorithms: ["HS256"],
      issuer: "bloomspace-api",
      audience: "bloomspace-mobile",
    });
    return payload.sub ? { id: String(payload.sub) } : null;
  } catch {
    return null;
  }
}

async function readJson(request) {
  const contentLength = Number(request.headers.get("Content-Length") || 0);
  if (contentLength > 100 * 1024) {
    throw new Error("REQUEST_TOO_LARGE");
  }
  return request.json();
}

async function handleRegister(request, env) {
  validateAuthConfiguration(env);
  const body = await readJson(request);
  const fullName = typeof body.fullName === "string" ? body.fullName.trim() : "";
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";

  if (fullName.length < 2 || fullName.length > 100) {
    return { data: { message: "Please enter a name between 2 and 100 characters." }, status: 400 };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 255) {
    return { data: { message: "Please enter a valid email address." }, status: 400 };
  }
  if (password.length < 8 || password.length > 72) {
    return { data: { message: "Password must be between 8 and 72 characters." }, status: 400 };
  }

  return withDatabase(env, async (db) => {
    if (await isRateLimited(db, request, "register", 10)) {
      return { data: { message: "Too many sign-up attempts. Please wait and try again." }, status: 429 };
    }
    try {
      const result = await db.query(
        "INSERT INTO users (full_name, email, password_hash) VALUES ($1, $2, crypt($3, gen_salt('bf', 12))) RETURNING id, full_name, email, created_at",
        [fullName, email, password],
      );
      const user = result.rows[0];
      return {
        data: {
          message: "Your BloomSpace account has been created.",
          user: publicUser(user),
          token: await issueToken(user.id, env),
        },
        status: 201,
      };
    } catch (error) {
      if (error.code === "23505") {
        return {
          data: { message: "An account with this email already exists. Please log in instead." },
          status: 409,
        };
      }
      throw error;
    }
  });
}

async function handleLogin(request, env) {
  validateAuthConfiguration(env);
  const body = await readJson(request);
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";

  if (!email || !password) {
    return { data: { message: "Enter your email address and password." }, status: 400 };
  }

  return withDatabase(env, async (db) => {
    if (await isRateLimited(db, request, "login", 10)) {
      return { data: { message: "Too many sign-in attempts. Please wait and try again." }, status: 429 };
    }
    const result = await db.query(
      "SELECT id, full_name, email, created_at FROM users WHERE email = $1 AND password_hash = crypt($2, password_hash) LIMIT 1",
      [email, password],
    );
    const user = result.rows[0];

    if (!user) {
      return { data: { message: "Email or password is incorrect." }, status: 401 };
    }

    return {
      data: {
        message: "You are now signed in.",
        user: publicUser(user),
        token: await issueToken(user.id, env),
      },
      status: 200,
    };
  });
}

async function handleMe(request, env) {
  const user = await authenticatedUser(request, env);
  if (!user) {
    return { data: { message: "Your session is invalid or has expired. Please sign in again." }, status: 401 };
  }

  return withDatabase(env, async (db) => {
    const result = await db.query(
      "SELECT id, full_name, email, created_at FROM users WHERE id = $1 LIMIT 1",
      [user.id],
    );
    if (!result.rows[0]) {
      return { data: { message: "This account could not be found." }, status: 404 };
    }
    return { data: { user: publicUser(result.rows[0]) }, status: 200 };
  });
}

async function handleIdentify(request, env) {
  if (!env.PLANTNET_API_KEY) {
    return {
      data: {
        message: "Flower identification is not configured yet. Add the Pl@ntNet API key to the backend environment.",
      },
      status: 503,
    };
  }

  const blocked = await withDatabase(env, (db) => isRateLimited(db, request, "identify", 20));
  if (blocked) {
    return { data: { message: "Too many identification requests. Please try again later." }, status: 429 };
  }

  const incoming = await request.formData();
  const image = incoming.get("image");
  if (!image || typeof image.arrayBuffer !== "function") {
    return { data: { message: "Please attach a flower photo using the image field." }, status: 400 };
  }
  if (!["image/jpeg", "image/png"].includes(image.type)) {
    return { data: { message: "Please upload a JPG or PNG flower photo." }, status: 400 };
  }
  if (image.size > MAX_IMAGE_BYTES) {
    return { data: { message: "The photo is too large. Please choose an image under 10 MB." }, status: 413 };
  }

  const form = new FormData();
  form.append("images", image, image.name || "flower-photo.jpg");
  form.append("organs", "flower");

  const apiUrl = new URL("https://my-api.plantnet.org/v2/identify/all");
  apiUrl.searchParams.set("api-key", env.PLANTNET_API_KEY);
  apiUrl.searchParams.set("lang", "en");
  apiUrl.searchParams.set("nb-results", "5");

  try {
    const response = await fetch(apiUrl, {
      method: "POST",
      body: form,
      signal: AbortSignal.timeout(30000),
    });
    const result = await response.json().catch(() => ({}));

    if (!response.ok) {
      return {
        data: {
          message: response.status === 429
            ? "The daily flower identification limit has been reached. Please try again tomorrow."
            : "The flower identification service could not process this photo.",
          providerStatus: response.status,
        },
        status: response.status === 429 ? 429 : 502,
      };
    }
    return { data: result, status: 200 };
  } catch (error) {
    const timedOut = error.name === "TimeoutError" || error.name === "AbortError";
    return {
      data: {
        message: timedOut
          ? "Flower identification took too long. Please try again."
          : "Could not connect to the flower identification service.",
      },
      status: timedOut ? 504 : 502,
    };
  }
}

export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders(request, env) });
    }

    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, "") || "/";

    try {
      if (request.method === "GET" && path === "/api/health") {
        return respond(request, env, { status: "ok", service: "BloomSpace API" });
      }

      if (request.method === "GET" && path === "/api/ready") {
        await withDatabase(env, (db) => db.query("SELECT 1"));
        return respond(request, env, { status: "ready", database: "connected" });
      }

      if (request.method === "POST" && path === "/api/auth/register") {
        const result = await handleRegister(request, env);
        return respond(request, env, result.data, result.status);
      }

      if (request.method === "POST" && path === "/api/auth/login") {
        const result = await handleLogin(request, env);
        return respond(request, env, result.data, result.status);
      }

      if (request.method === "GET" && path === "/api/auth/me") {
        const result = await handleMe(request, env);
        return respond(request, env, result.data, result.status);
      }

      if (request.method === "POST" && path === "/api/identify") {
        const result = await handleIdentify(request, env);
        return respond(request, env, result.data, result.status);
      }

      return respond(request, env, { message: "BloomSpace API route not found." }, 404);
    } catch (error) {
      if (error instanceof SyntaxError) {
        return respond(request, env, { message: "Please send valid JSON." }, 400);
      }
      if (error.message === "REQUEST_TOO_LARGE") {
        return respond(request, env, { message: "The request is too large." }, 413);
      }
      if (error.message === "AUTH_NOT_CONFIGURED") {
        return respond(request, env, { message: "Authentication is not configured on the server." }, 503);
      }
      if (error.message === "DATABASE_NOT_CONFIGURED") {
        return respond(request, env, { message: "Database connection is not configured yet." }, 503);
      }

      console.error("BloomSpace API error:", error.message);
      return respond(request, env, { message: "Something went wrong in the BloomSpace API." }, 500);
    }
  },
};
