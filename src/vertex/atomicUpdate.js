import { isUUID } from '@awesomeness-js/utils';
import { settings } from '../config.js';
import { withTransaction } from '../utils/pool.js';

/**
 * Lock an existing vertex and update one top-level JSON property.
 * Missing properties are passed as undefined. Return undefined to skip the write.
 * @template T
 * @param {string} id - Existing vertex UUID.
 * @param {string} property - Literal property name other than id or type.
 * @param {(current: T | undefined) => T | undefined | Promise<T | undefined>} update - Compute the next value.
 * @returns {Promise<T | undefined>} Stored property value, or undefined for a missing vertex or skipped write.
 */
export default async function atomicUpdate(id, property, update) {

	if (!isUUID(id)) throw new TypeError('Expected a vertex UUID');

	if (typeof property !== 'string' || !property || property === 'id' || property === 'type') {

		throw new TypeError('Expected a property name other than id or type');

	}

	if (typeof update !== 'function') throw new TypeError('Expected an update function');

	const table = settings.tableName_vertices;

	if (!/^[a-zA-Z_][a-zA-Z_0-9]*(\.[a-zA-Z_][a-zA-Z_0-9]*)?$/.test(table)) throw new Error('Invalid vertex table name');

	return withTransaction(async (client) => {

		const { rows } = await client.query(
			`SELECT properties ? $2::text AS present, properties -> $2::text AS value
			FROM ${table} WHERE id = $1 FOR UPDATE`, [ id, property ]
		);

		if (!rows.length) return undefined;

		const next = await update(rows[0].present ? rows[0].value : undefined);

		if (next === undefined) return undefined;

		const value = JSON.stringify(next);

		if (value === undefined) throw new TypeError('Expected a JSON value');

		const result = await client.query(
			`UPDATE ${table}
			SET properties = jsonb_set(properties, ARRAY[$2::text], $3::jsonb)
			WHERE id = $1 RETURNING properties -> $2::text AS value`, [ id, property, value ]
		);

		return result.rows[0].value;

	});

}
