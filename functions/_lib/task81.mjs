import { sharedEnabled } from "./task71-storage.mjs";

// Only advertise cloud storage after the joint storage cutover.
export async function withListening(account, env) {
  if (!account?.id || env.TASK81_SHADOWING !== '1') return account;
  return { ...account, shadowing: {
    speech: env.TASK70_AI_ENABLED === 'true',
    cloud: env.TASK81_CLOUD_SAVE === '1' && env.TASK72_STORAGE === '1' && await sharedEnabled(env.WYJ_DB).catch(() => false),
  } };
}
