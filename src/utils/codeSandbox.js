export const OFFICIAL_TEST_CASES = [
  { id: 1, arr: [3, 8, 12, 17, 23, 31, 38, 42, 56], target: 31, expected: 5 },
  { id: 2, arr: [2, 5, 9, 14, 18, 21, 27], target: 2, expected: 0 },
  { id: 3, arr: [2, 5, 9, 14, 18, 21, 27], target: 27, expected: 6 },
  { id: 4, arr: [1, 4, 7, 10, 13], target: 6, expected: -1 },
  { id: 5, arr: [], target: 9, expected: -1 },
  { id: 6, arr: [8], target: 8, expected: 0 }
];

export const STARTER_CODE = `function binarySearch(arr, target) {
  let low = 0;
  let high = arr.length - 1;

  while (low <= high) {
    const mid = Math.floor((low + high) / 2);
    if (arr[mid] === target) {
      return mid;
    } else if (arr[mid] < target) {
      low = mid + 1;
    } else {
      high = mid - 1;
    }
  }

  return -1;
}`;

export function buildWorkerScript(userCode) {
  return `
'use strict';
const fetch = undefined;
const XMLHttpRequest = undefined;
const importScripts = undefined;
const localStorage = undefined;
const sessionStorage = undefined;
const indexedDB = undefined;
const WebSocket = undefined;
const EventSource = undefined;
const navigator = undefined;

self.onmessage = function(event) {
  const tests = event.data && event.data.tests ? event.data.tests : [];
  try {
    const fn = (function(
      fetch,
      XMLHttpRequest,
      importScripts,
      localStorage,
      sessionStorage,
      indexedDB,
      WebSocket,
      EventSource,
      navigator,
      self,
      globalThis,
      postMessage
    ) {
      ${userCode}
      if (typeof binarySearch !== 'function') {
        throw new Error('Define function binarySearch(arr, target)');
      }
      return binarySearch;
    })(
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined
    );

    const results = tests.map(function(tc) {
      const actual = fn(tc.arr.slice(), tc.target);
      return {
        id: tc.id,
        passed: actual === tc.expected,
        actual: actual === undefined ? 'undefined' : actual,
        expected: tc.expected
      };
    });

    self.postMessage({ ok: true, results: results });
  } catch (err) {
    self.postMessage({
      ok: false,
      error: err && err.message ? err.message : String(err)
    });
  }
};
`;
}

export function runBinarySearchTestsInWorker(userCode, { timeoutMs = 1000 } = {}) {
  if (typeof Worker === 'undefined' || typeof Blob === 'undefined' || !URL?.createObjectURL) {
    return Promise.resolve({
      ok: false,
      error: 'Web Worker sandbox is unavailable in this environment.',
      results: []
    });
  }

  return new Promise((resolve) => {
    const script = buildWorkerScript(userCode);
    const blob = new Blob([script], { type: 'application/javascript' });
    const url = URL.createObjectURL(blob);
    const worker = new Worker(url);
    let settled = false;

    const cleanup = () => {
      worker.terminate();
      URL.revokeObjectURL(url);
    };

    const timer = window.setTimeout(() => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve({
        ok: false,
        error: `Execution timed out after ${timeoutMs}ms (check for an infinite loop).`,
        results: []
      });
    }, timeoutMs);

    worker.onmessage = (event) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      cleanup();
      const data = event.data || {};
      if (data.ok) {
        resolve({ ok: true, error: null, results: data.results || [] });
      } else {
        resolve({ ok: false, error: data.error || 'Runtime error', results: [] });
      }
    };

    worker.onerror = (event) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      cleanup();
      resolve({
        ok: false,
        error: event?.message || 'Syntax or runtime error inside worker.',
        results: []
      });
    };

    worker.postMessage({ tests: OFFICIAL_TEST_CASES });
  });
}
