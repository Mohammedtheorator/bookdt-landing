// The bookdt Supabase project, for invite_preview. Both values are public by
// design: the publishable key ships in every copy of the app and only reaches
// what the database grants to anon (here, invite_preview). Never put a secret
// key here; scripts/check-invite.mjs refuses one.
//
// A build can point the page elsewhere (the local Supabase stack, say) with
// VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY.
const env = import.meta.env || {};

export const SUPABASE_URL = env.VITE_SUPABASE_URL || 'https://gjmyphbjxfyvbghaaszm.supabase.co';
export const SUPABASE_PUBLISHABLE_KEY = env.VITE_SUPABASE_PUBLISHABLE_KEY || 'sb_publishable_tGM_vBtNnBRXq6vRXXVwNw_uPQu5Lwc';
