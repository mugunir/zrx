import "./env";

async function main() {
  const { runPoller } = await import("../src/lib/market-data/poller");
  const summary = await runPoller();
  console.log(JSON.stringify(summary, null, 2));
  process.exit(summary.instruments > 0 && summary.updated === 0 ? 1 : 0);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
