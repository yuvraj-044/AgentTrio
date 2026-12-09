export function GET() {
  return Response.json({
    status: "ok",
    application: "agent-trio",
    timestamp: new Date().toISOString(),
  });
}
