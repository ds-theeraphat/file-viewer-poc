import assert from "node:assert/strict";

import { quoteEtag } from "../etag.ts";

assert.equal(quoteEtag("absent"), '"absent"', "nothing stored");
assert.equal(quoteEtag("3f2a9c"), '"3f2a9c"', "a bare hash");
assert.equal(quoteEtag('"3f2a9c"'), '"3f2a9c"', "already quoted stays as is");

console.log("etag: ok");
