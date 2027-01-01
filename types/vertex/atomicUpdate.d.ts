/**
 * Lock an existing vertex and update one top-level JSON property.
 * Missing properties are passed as undefined. Return undefined to skip the write.
 * @template T
 * @param {string} id - Existing vertex UUID.
 * @param {string} property - Literal property name other than id or type.
 * @param {(current: T | undefined) => T | undefined | Promise<T | undefined>} update - Compute the next value.
 * @returns {Promise<T | undefined>} Stored property value, or undefined for a missing vertex or skipped write.
 */
export default function atomicUpdate<T>(id: string, property: string, update: (current: T | undefined) => T | undefined | Promise<T | undefined>): Promise<T | undefined>;
