import { settings } from '../config.js';
import { createPool } from '../utils/pool.js';

/**
 * Lock an existing key and replace its JSON value in one transaction.
 * Keep the callback short. Return undefined to skip the write.
 * @template T
 * @param {string} key - Existing key to update.
 * @param {(current: T) => T | undefined | Promise<T | undefined>} update - Compute the next value.
 * @returns {Promise<T | undefined>} Stored value, or undefined for a missing key or skipped write.
 */
export default async function atomicUpdate(key, update) {

	if (typeof key !== 'string' || key.length > 420) throw new TypeError('Expected a key of at most 420 characters');
	if (typeof update !== 'function') throw new TypeError('Expected an update function');

	const table = settings.tableName_kv;

	if (!/^[a-zA-Z_][a-zA-Z_0-9]*(\.[a-zA-Z_][a-zA-Z_0-9]*)?$/.test(table)) throw new Error('Invalid KV table name');

	const client = await createPool().connect();
	let discard = false;

	try {

		await client.query('BEGIN');
		const { rows } = await client.query(`SELECT v FROM ${table} WHERE k = $1 FOR UPDATE`, [ key ]);
		const next = rows.length ? await update(rows[0].v) : undefined;
		let stored;

		if (next !== undefined) {

			const value = JSON.stringify(next);

			if (value === undefined) throw new TypeError('Expected a JSON value');

			const result = await client.query(`UPDATE ${table} SET v = $2::jsonb WHERE k = $1 RETURNING v`, [ key, value ]);

			stored = result.rows[0].v;

		}

		await client.query('COMMIT');

		return stored;

	} catch (error) {

		try {

			await client.query('ROLLBACK');

		} catch {

			discard = true;

		}

		throw error;

	} finally {

		client.release(discard);

	}

}
