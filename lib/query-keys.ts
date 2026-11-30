// Keys used on both the server (prefetch) and the client (useQuery). They must
// match exactly, so they are defined once.
export const metricsQueryKey = (queryString: string) => ["metrics", queryString] as const;
