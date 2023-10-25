import { Feature } from '@temporalio/harness';
import * as assert from 'assert';
import * as wf from '@temporalio/workflow';
import { WorkflowClientInterceptor, WorkflowUpdateInput } from '@temporalio/client';
// import { interceptors } from "harness/ts/workflow-globals-injection-interceptors";

const myUpdate = wf.defineUpdate<string, [string]>('myUpdate');

export class ArgModifyingInterceptor implements WorkflowClientInterceptor {
  public async update(input: WorkflowUpdateInput, next: wf.Next<ArgModifyingInterceptor, 'update'>): Promise<string> {
    input.args[0] += '-modified';
    return await next(input);
  }
}

export const interceptors = () => ({
  outbound: [],
  inbound: [],
});

export async function workflow() {}

export const feature = new Feature({
  workflow,
  execute(runner) {},
  checkResult: async (_, handle) => {},
});
