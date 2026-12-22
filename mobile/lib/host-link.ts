export type HostAppState = 'active' | 'background' | 'inactive' | 'unknown' | 'extension' | null | undefined;

/** Stay connected unless Baiol is actually in the background. */
export function shouldHostConnect(state: HostAppState): boolean {
  return state !== 'background';
}
