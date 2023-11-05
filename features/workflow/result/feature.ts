import { Feature } from '@temporalio/harness';
import * as assert from 'assert';

export const feature = new Feature({
  workflow,
  checkResult: async (runner, handle) => {
    const result = await handle.result();
    assert.equal(result, '');
  },
});

export async function workflow(): Promise<string> {
  return '';
}
