import * as wf from '@temporalio/workflow';
import { Feature } from '@temporalio/harness';
import * as assert from 'assert';
import ms from 'ms';
import { Duration, StringValue } from '@temporalio/common';

const myUpdate = wf.defineUpdate<void, [Duration, boolean]>('myUpdate');
const requestedSleep = '2s';

export const feature = new Feature({
  workflow,
  checkResult: async (_, handle) => {
    // TODO: use named enum values
    const timeToAccept1 = await time(handle.startUpdate(myUpdate, { args: [requestedSleep, false], waitForStage: 2 }));
    const timeToAccept2 = await time(handle.startUpdate(myUpdate, { args: [requestedSleep, false] })); // it's the default
    const timeToComplete1 = await time(handle.update(myUpdate, { args: [requestedSleep, false] }));
    const timeToComplete2 = await time(
      handle.startUpdate(myUpdate, { args: [requestedSleep, false], waitForStage: 3 })
    );
    assert.equal(
      ms(timeToAccept1) < ms(requestedSleep),
      true,
      `Expected timeToAccept (${timeToAccept1}) < requestedSleep (${requestedSleep})`
    );
    assert.equal(
      ms(timeToAccept2) < ms(requestedSleep),
      true,
      `Expected timeToAccept (${timeToAccept1}) < requestedSleep (${requestedSleep})`
    );
    assert.equal(
      ms(timeToComplete1) >= ms(requestedSleep),
      true,
      `Expected timeToComplete (${timeToComplete1}) >= requestedSleep (${requestedSleep})`
    );
    assert.equal(
      ms(timeToComplete2) >= ms(requestedSleep),
      true,
      `Expected timeToComplete (${timeToComplete2}) >= requestedSleep (${requestedSleep})`
    );
    await handle.update(myUpdate, { args: [0, true] });
    await handle.result();
  },
});

async function time(promise: Promise<any>): Promise<StringValue> {
  const t0 = process.hrtime.bigint();
  await promise;
  const t1 = process.hrtime.bigint();
  const millis = Number((t1 - t0) / BigInt('1000000'));
  return `${millis}ms`;
}

export async function workflow() {
  let readyToExitWorkflow = false;
  wf.setHandler(myUpdate, async (requestedSleep: Duration, exitWorkflow: boolean) => {
    await wf.sleep(requestedSleep);
    readyToExitWorkflow = exitWorkflow;
  });
  await wf.condition(() => readyToExitWorkflow);
}
