/** One JSON line per event. Do not pass names, phones, addresses or measurements. */
export function log(event: string, fields: Record<string, string | number | boolean> = {}): void {
  if (process.env["NODE_ENV"] === "test") return;
  console.log(JSON.stringify({ time: new Date().toISOString(), event, ...fields }));
}
