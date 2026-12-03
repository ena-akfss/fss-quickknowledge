/**
 * What pdf.js's legacy build still expects but doesn't polyfill itself, so the Chart Supplement
 * preview runs on older iOS Safari (Promise.withResolvers arrived in Safari 17.4). Loaded before
 * pdf.js in both the page and its worker.
 */
const P = Promise as unknown as { withResolvers?: () => unknown };
if (typeof P.withResolvers !== "function") {
  P.withResolvers = function withResolvers<T>() {
    let resolve!: (v: T | PromiseLike<T>) => void;
    let reject!: (e?: unknown) => void;
    const promise = new Promise<T>((res, rej) => { resolve = res; reject = rej; });
    return { promise, resolve, reject };
  };
}
export {};
