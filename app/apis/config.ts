import { Api } from "@514labs/moose-lib";

interface ConfigParams {}

interface ConfigResponse {
  targetEntity: string;
}

export const configApi = new Api<ConfigParams, ConfigResponse>(
  "config",
  async (_params, _ctx) => {
    return { targetEntity: process.env.TARGET_ENTITY || "Moose" };
  }
);
