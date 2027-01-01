/**
 * Lock an existing key and replace its JSON value in one transaction.
 * Keep the callback short. Return undefined to skip the write.
 * @template T
 * @param {string} key - Existing key to update.
 * @param {(current: T) => T | undefined | Promise<T | undefined>} update - Compute the next value.
 * @returns {Promise<T | undefined>} Stored value, or undefined for a missing key or skipped write.
 */
export default function atomicUpdate<T>(key: string, update: (current: T) => T | undefined | Promise<T | undefined>): Promise<T | undefined>;
