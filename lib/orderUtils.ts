/** Shared (client + server) order helpers. */

/** Orders whose customer name starts with "TEST" are recorded but never sent to the printer. */
export const isTestOrderName = (name: string) => /^\s*test\b/i.test(name || '');
