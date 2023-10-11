import { Feature } from '@temporalio/harness';
import * as wf from '@temporalio/workflow';
import * as assert from 'assert';

type Input = string[];
// A Signal has no Output

const mySignal = wf.defineSignal<Input>('mySignal');
const signalData = 'signal-data';

export const feature = new Feature({
  workflow,
  checkResult: async (runner, handle) => {
    const signalReturnValue = await handle.signal(mySignal, signalData);
    assert.equal(signalReturnValue, undefined);
    const workflowResult = await runner.waitForRunResult(handle);
    assert.equal(workflowResult, signalData);
  },
});

export async function workflow(): Promise<string> {
  let result = '';
  wf.setHandler(mySignal, (str: string) => {
    result = str;
  });
  await wf.condition(() => {
    return result != '';
  });
  return result;
}
