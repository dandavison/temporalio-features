import { Feature } from '@temporalio/harness';
import * as wf from '@temporalio/workflow';
import * as assert from 'assert';

const myUpdate = wf.defineUpdate<string, string[]>('myUpdate');
const updateArg = 'update-arg';

export const feature = new Feature({
  workflow,
  checkResult: async (runner, handle) => {
    // TODO: checkServerSupportsUpdate()
    const updateResult = await handle.executeUpdate(myUpdate, { args: [updateArg] });
    assert.equal(updateResult, 'update-return-value' + ':' + updateArg);
    const workflowResult = await runner.waitForRunResult(handle);
    assert.equal(workflowResult, updateArg);
  },
});

export async function workflow(): Promise<string> {
  let result = '';
  wf.setHandler(myUpdate, (arg: string) => {
    result = arg;
    return 'update-return-value' + ':' + arg;
  });
  await wf.condition(() => {
    return result != '';
  });
  return result;
}
