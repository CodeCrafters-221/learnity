import { core } from "@/lib/server";

// ADM-05 : stockage local (dev, e2e), avec le même contrat qu'une URL signée S3 / R2.
// La signature de l'URL fait foi : elle n'est délivrée qu'après requireAdmin (envoi) ou après
// getAccess (lecture). Les vidéos sont lues par plages (`Range`), comme sur R2. Avec
// STORAGE_DRIVER=r2, la route n'existe pas.

function notAvailable() {
  return new Response(null, { status: 404 });
}

export async function PUT(request: Request) {
  if (!core.localStorage) return notAvailable();
  const result = await core.localStorage.receive(
    new URL(request.url).searchParams,
    request.headers.get("content-type"),
    request.body,
  );
  return new Response(null, { status: result.status });
}

export async function GET(request: Request) {
  if (!core.localStorage) return notAvailable();
  const result = await core.localStorage.open(
    new URL(request.url).searchParams,
    request.headers.get("range"),
  );
  if (result.status === 416) return new Response(null, result);
  if (result.status !== 200 && result.status !== 206) {
    return new Response(null, { status: result.status });
  }
  return new Response(result.body, { status: result.status, headers: result.headers });
}
