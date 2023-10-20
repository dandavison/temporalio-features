import { Feature, logToFile } from '@temporalio/harness';
import * as wf from '@temporalio/workflow';
import * as assert from 'assert';

type Input = string[];
// A Signal has no Output

const mySignal = wf.defineSignal<Input>('mySignal');
const signalData = 'signal-data';

export const feature = new Feature({
  workflow,
  checkResult: async (runner, handle) => {
    const log = (msg: string) => logToFile(msg, 'user-app', 'blue');
    log('handle.signal\n');
    const signalReturnValue = await handle.signal(mySignal, signalData);
    assert.equal(signalReturnValue, undefined);
    log('waitForRunResult\n');
    const workflowResult = await runner.waitForRunResult(handle);
    log('passed waitForRunResult\n');
    assert.equal(workflowResult, signalData);
  },
});

export async function workflow(): Promise<string> {
  const log = (msg: string) => logToFile(msg, 'worker:user-workflow', 'green');
  let result = '';
  log('wf.setHandler\n');
  wf.setHandler(mySignal, (str: string) => {
    log('** in handler\n');
    result = str;
    // A Signal handler may not return a value.
  });
  log('await wf.condition\n');
  await wf.condition(() => {
    log('evaluate wf.condition\n');
    return result != '';
  });
  log('passed wf.condition\n');
  return result;
}
