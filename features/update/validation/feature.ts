import { logToFile } from '@temporalio/common';
import { Feature } from '@temporalio/harness';
import * as wf from '@temporalio/workflow';
import * as assert from 'assert';

const myUpdate = wf.defineUpdate<void, [string]>('myUpdate');

export const feature = new Feature({
  workflow,
  checkResult: async (runner, handle) => {
    // TODO: checkServerSupportsUpdate()
    try {
      await handle.executeUpdate(myUpdate, { args: ['reject-me'] });
    } catch (err) {
      logToFile(`Caught expected validation error: ${err}\n`, 'user-app', 'blue');
      assert.equal((err as Error).message, 'Workflow Update failed');
    }
    await handle.executeUpdate(myUpdate, { args: ['accept-me'] });
    await runner.waitForRunResult(handle);
  },
});

export async function workflow(): Promise<string> {
  let result = '';
  const update = (arg: string) => {
    result = arg;
  };
  const validate = (arg: string) => {
    if (arg == 'reject-me') {
      throw new Error('Rejecting update');
    }
  };
  wf.setHandler(myUpdate, update, validate);
  await wf.condition(() => {
    return result != '';
  });
  return result;
}
