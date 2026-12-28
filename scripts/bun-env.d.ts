// Minimal ambient types for Bun runtime & bun:test used by scripts/ and tests/
interface ImportMeta {
  dir: string;
}

declare namespace Bun {
  function build(options: Record<string, unknown>): Promise<{ success: boolean; logs: unknown[] }>;
  function spawnSync(cmd: string[], options?: Record<string, unknown>): { exitCode: number | null };
  function serve(options: { hostname?: string; port?: number; fetch: (req: Request) => Response | Promise<Response> }): {
    port?: number;
    stop: (closeActiveConnections?: boolean) => void;
  };
}

declare module 'bun:test' {
  export function describe(name: string, fn: () => void): void;
  export function test(name: string, fn: () => void | Promise<void>): void;
  export function beforeEach(fn: () => void | Promise<void>): void;
  export function afterEach(fn: () => void | Promise<void>): void;
  export function expect(actual: unknown, message?: string): {
    toBe(expected: unknown): void;
    toEqual(expected: unknown): void;
    toContain(expected: unknown): void;
    toMatch(expected: RegExp | string): void;
    toBeGreaterThan(n: number): void;
    toBeGreaterThanOrEqual(n: number): void;
    toBeLessThan(n: number): void;
    toBeLessThanOrEqual(n: number): void;
    toBeDefined(): void;
    toBeNull(): void;
    toBeUndefined(): void;
    toBeTruthy(): void;
    toBeFalsy(): void;
    not: {
      toBe(expected: unknown): void;
      toContain(expected: unknown): void;
      toMatch(expected: RegExp | string): void;
      toBeNull(): void;
      toBeUndefined(): void;
    };
  };
}
