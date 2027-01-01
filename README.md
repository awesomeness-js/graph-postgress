# USAGE
```js

import { createPool }  from '@awesomeness-js/graph-postgres';

const graph = createPool();

// set up your database connection
// only needs to happen once, so you can do this in your main / start file
const db = graph.init({

    host: process.env.AWESOMENESS_GRAPH_POSTGRES_HOST ?? 'localhost',
	user: process.env.AWESOMENESS_GRAPH_POSTGRES_USER ?? 'postgres',
	port: process.env.AWESOMENESS_GRAPH_POSTGRES_PORT ?? 5432,
	password: process.env.AWESOMENESS_GRAPH_POSTGRES_PASSWORD ?? 'your-password-here',
	database: process.env.AWESOMENESS_GRAPH_POSTGRES_DB ?? 'awesomeness_graph',
	
    max: 10,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 2000,

    defaultBatchSize: 2500,
    keyById: true,

    tableName_kv: process.env.AWESOMENESS_GRAPH_TABLE_NAME_KV ?? 'awesomeness__kv',
    tableName_vertices: process.env.AWESOMENESS_GRAPH_TABLE_NAME_VERTICES ??  'awesomeness__vertices',
    tableName_edges: process.env.AWESOMENESS_GRAPH_TABLE_NAME_EDGES ?? 'awesomeness__edges',
    

}, true); // test mode inserts 1 record into the kv table: awesomenessTest at current time

```

## Atomic updates to an existing key

```js
import graph from '@awesomeness-js/graph-postgres';

const updated = await graph.kv.atomicUpdate('inventory:book', (item) => {

    if (item.stock < 1) return undefined;

    return { ...item, stock: item.stock - 1 };

});
```

PostgreSQL locks the row while the callback runs. Concurrent updates to the same key see the latest committed value. Return a complete JSON value to replace the record, or `undefined` to leave it unchanged. A missing key skips the callback and is never created. Both skipped cases resolve to `undefined`. Throwing rolls back the transaction.

Keep the callback short and avoid network calls or nested database operations while the row is locked. Use this helper for all read-modify-write operations on the key. An unconditional `kv.set` can still overwrite a previous change.

## Atomic updates to a vertex property

```js
const stock = await graph.vertex.atomicUpdate(id, 'stock', (current = 0) => current + 1);
```

The callback receives the current property value, including JSON `null`, or `undefined` if the property is absent. It returns the new value. The operation resolves to the stored property value and preserves the rest of the vertex. Property names are literal top-level keys. You cannot update `id` or `type`.

A missing vertex skips the callback. Returning `undefined` skips the write. Both cases resolve to `undefined`. The lock covers the entire vertex until the transaction ends, so keep callbacks short and avoid nested database calls. A full replacement via `vertex.update` can still overwrite a prior change.
