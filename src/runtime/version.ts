import { readFileSync } from "node:fs";

/** The one place outbound requests take their product name and version from. */
const manifest = JSON.parse(
  readFileSync(new URL("../../package.json", import.meta.url), "utf8"),
) as { name: string; version: string };

export const PRODUCT = { name: manifest.name, version: manifest.version } as const;
export const USER_AGENT = `${PRODUCT.name}/${PRODUCT.version}`;
