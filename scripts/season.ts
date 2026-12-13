import "./env";

async function main() {
  const { getActiveSeason, startSeason } = await import(
    "../src/lib/data/seasons"
  );

  const active = await getActiveSeason();
  if (active) {
    console.log(
      `A season is already active: ${active.name} (ends ${active.endsAt.toISOString()})`,
    );
    return;
  }

  const season = await startSeason({ name: "Season 1", days: 30 });
  console.log(
    `Started ${season.name}: ${season.startsAt.toISOString()} → ${season.endsAt.toISOString()}`,
  );
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
