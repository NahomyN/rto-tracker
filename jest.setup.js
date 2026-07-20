// Pin the suite to a negative-UTC-offset zone so UTC-vs-local seam
// regressions (e.g. deliberation cycle selection) stay observable on
// UTC-configured CI hosts, not only on US-local dev machines.
process.env.TZ = 'America/New_York';
