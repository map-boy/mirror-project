/** Development only: turns on the invented shops, then starts the real server. */
export {};

process.env["DEMO"] ??= "1";
await import("./server");
