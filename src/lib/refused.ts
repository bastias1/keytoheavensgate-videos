/** A refusal by one of the app's rules, whose message is safe to show the User. */
export class Refused extends Error {}

/** What an action or the upload pipeline gives back: its data, or the reason it was refused. */
export type Result<T extends object = object> = ({ ok: true } & T) | { ok: false; error: string };

/** Runs a rule, turning a Refused into a failed Result; any other error still throws. */
export async function refusable<T extends object>(run: () => Promise<T>): Promise<Result<T>> {
  try {
    return { ok: true, ...(await run()) };
  } catch (e) {
    if (e instanceof Refused) return { ok: false, error: e.message };
    throw e;
  }
}
