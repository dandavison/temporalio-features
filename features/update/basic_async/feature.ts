import { logToFile } from '@temporalio/common';
import { Feature } from '@temporalio/harness';
import * as wf from '@temporalio/workflow';
import * as assert from 'assert';

const WORKFLOW_INITIAL_STATE = '';
const UPDATE_ARG = 'update-arg';
const BAD_UPDATE_ARG = 'reject-me';
const UPDATE_RESULT = 'update-result';

const myUpdate = wf.defineUpdate<string, [string]>('myUpdate');

/**
 * A workflow with a signal and signal validator. If accepted, the signal makes
 * a change to workflow state. The workflow does not terminate until such a
 * change occurs.
 */
export async function workflow(): Promise<string> {
  let state = WORKFLOW_INITIAL_STATE;
  const update = (arg: string) => {
    state = arg;
    return UPDATE_RESULT;
  };
  const validate = (arg: string) => {
    if (arg == BAD_UPDATE_ARG) {
      throw new Error('Invalid Update argument');
    }
  };
  wf.setHandler(myUpdate, update, validate);
  await wf.condition(() => state != WORKFLOW_INITIAL_STATE);
  return state;
}

export const feature = new Feature({
  workflow,
  checkResult: async (runner, handle) => {
    // TODO: check server supports update
    const badUpdateHandle = await handle.startUpdate(myUpdate, { args: [BAD_UPDATE_ARG] });
    var badResult: string | null = null;
    try {
      badResult = await badUpdateHandle.result();
    } catch (error) {
      logToFile(`Caught error while awaiting result expected to fail validation: ${error}`, 'user-app:checker', 'blue');
    }
    assert.equal(badResult, null);

    // If there was no error, then the workflow will exit and the following will fail.
    const updateHandle = await handle.startUpdate(myUpdate, { args: [UPDATE_ARG] });
    const updateResult = await updateHandle.result();
    assert.equal(updateResult, UPDATE_RESULT);
    const workflowResult = await runner.waitForRunResult(handle);
    assert.equal(workflowResult, UPDATE_ARG);
  },
});
