export async function GET() {
  return Response.json({ ok: true, service: "yakooha-os", ts: new Date().toISOString() });
}
