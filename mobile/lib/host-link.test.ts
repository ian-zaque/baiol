import { shouldHostConnect } from './host-link';

describe('shouldHostConnect', () => {
  it('keeps the host connected while the app is visible or starting', () => {
    expect(shouldHostConnect('active')).toBe(true);
    expect(shouldHostConnect('inactive')).toBe(true);
    expect(shouldHostConnect('unknown')).toBe(true);
    expect(shouldHostConnect(null)).toBe(true);
    expect(shouldHostConnect(undefined)).toBe(true);
  });

  it('disconnects only when the app is in the background', () => {
    expect(shouldHostConnect('background')).toBe(false);
  });
});
