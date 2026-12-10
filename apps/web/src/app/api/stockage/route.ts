import { core } from "@/lib/server";

// ADM-05 : stockage local (dev, e2e), avec le même contrat qu'une URL signée S3 / R2.
// La signature de l'URL fait foi : elle n'est délivrée qu'après requireAdmin (envoi) ou, au
// sprint 2, après getAccess (lecture). Avec STORAGE_DRIVER=r2, la route n'existe pas.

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
  const result = await core.localStorage.open(new URL(request.url).searchParams);
  if (result.status !== 200) return new Response(null, { status: result.status });
  return new Response(result.body, { status: 200, headers: result.headers });
}
