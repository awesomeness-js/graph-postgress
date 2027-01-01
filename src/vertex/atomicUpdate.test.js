import { randomUUID } from 'node:crypto';
import { expect, it, vi } from 'vitest';
import add from './add.js';
import atomicUpdate from './atomicUpdate.js';
import remove from './delete.js';
import get from './get.js';

it('serializes increments and preserves changes to other properties', async () => {

	const vertex = await add({
		type: 'item',
		label: 'books'
	});

	try {

		const increments = Array.from({ length: 12 }, () => atomicUpdate(vertex.id, 'stock', (stock = 0) => stock + 1));
		const results = await Promise.all([ ...increments, atomicUpdate(vertex.id, 'tags', () => [ 'new' ]) ]);

		expect(results.pop()).toEqual([ 'new' ]);
		expect(results.sort((a, b) => a - b)).toEqual(Array.from({ length: 12 }, (_, i) => i + 1));
		expect(await get(vertex.id)).toEqual({
			...vertex,
			stock: 12,
			tags: [ 'new' ]
		});

	} finally {

		await remove(vertex.id);

	}

});

it('skips missing vertices and declined writes, protects identity and rolls back errors', async () => {

	const update = vi.fn(() => 1);

	expect(await atomicUpdate(randomUUID(), 'stock', update)).toBeUndefined();
	expect(update).not.toHaveBeenCalled();

	const vertex = await add({
		type: 'item',
		stock: 3
	});

	try {

		for (const field of [ 'id', 'type' ]) {

			await expect(atomicUpdate(vertex.id, field, update)).rejects.toThrow(TypeError);

		}

		expect(await atomicUpdate(vertex.id, 'stock', () => undefined)).toBeUndefined();
		await expect(atomicUpdate(vertex.id, 'stock', async () => {

			throw new Error('cancelled');

		})).rejects.toThrow('cancelled');
		expect(await get(vertex.id)).toEqual(vertex);
		expect(await atomicUpdate(vertex.id, 'a.b', () => null)).toBeNull();
		expect(await atomicUpdate(vertex.id, 'a.b', (value) => value === null)).toBe(true);
		expect((await get(vertex.id))['a.b']).toBe(true);

	} finally {

		await remove(vertex.id);

	}

});
