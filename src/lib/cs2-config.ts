export const hostEnabled = () =>
  !!process.env.CS2_SERVER_ADDRESS &&
  (process.env.CS2_AGENT_TOKEN?.length ?? 0) >= 32;
