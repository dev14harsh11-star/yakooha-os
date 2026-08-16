/** Shared, client-safe types. */
export type ActionState = {
  ok: boolean;
  error?: string;
  message?: string;
};

export const initialActionState: ActionState = { ok: false };
