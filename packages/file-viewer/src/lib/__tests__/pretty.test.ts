import { test } from "node:test";
import assert from "node:assert/strict";

import { prettyEdi } from "../pretty.ts";

test("EDIFACT: one segment per line, release character kept", () => {
  const input = "UNA:+.? 'UNB+UNOC:3+SENDER+RECEIVER'FTX+AAI+++It?'s fine'UNZ+1+1'";
  assert.equal(
    prettyEdi(input),
    ["UNA:+.? '", "UNB+UNOC:3+SENDER+RECEIVER'", "FTX+AAI+++It?'s fine'", "UNZ+1+1'"].join("\n"),
  );
});

test("EDIFACT without UNA uses the default terminator", () => {
  assert.equal(prettyEdi("UNH+1+ORDERS:D:96A:UN'BGM+220+PO1'\r\n"), "UNH+1+ORDERS:D:96A:UN'\nBGM+220+PO1'");
});

test("X12 splits on ~", () => {
  assert.equal(prettyEdi("ISA*00*~GS*PO*~ST*850*0001~"), "ISA*00*~\nGS*PO*~\nST*850*0001~");
});
