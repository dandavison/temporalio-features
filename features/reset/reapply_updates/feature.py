from datetime import timedelta
from uuid import uuid4

import temporalio.api.common.v1
import temporalio.api.enums.v1
import temporalio.api.workflowservice.v1
from temporalio import workflow

from harness.python.feature import Runner, WorkflowHandle, register_feature

WORKFLOW_ID = uuid4().hex


@workflow.defn
class MyWorkflow:
    @workflow.update
    async def my_update(self):
        pass

    @workflow.run
    async def run(self):
        await workflow.wait_condition(lambda: False)


async def start(runner: Runner) -> WorkflowHandle:
    handle: WorkflowHandle = await runner.client.start_workflow(
        MyWorkflow.run,
        id=WORKFLOW_ID,
        task_queue=runner.task_queue,
        execution_timeout=timedelta(minutes=9999),
    )
    print(
        f"started workflow http://localhost:8080/namespaces/default/workflows/{WORKFLOW_ID}"
    )

    for _ in range(2):
        await handle.execute_update(MyWorkflow.my_update)
        print(f"executed update")

    wf_started_event = await anext(
        e
        async for e in handle.fetch_history_events()
        if (
            e.event_type
            == temporalio.api.enums.v1.EventType.EVENT_TYPE_WORKFLOW_TASK_STARTED
        )
    )
    run_id = (
        wf_started_event.workflow_execution_started_event_attributes.first_execution_run_id
    )

    input(f"about to reset to event {wf_started_event.event_id}")

    await runner.client.workflow_service.reset_workflow_execution(
        temporalio.api.workflowservice.v1.ResetWorkflowExecutionRequest(
            namespace="default",
            workflow_execution=temporalio.api.common.v1.WorkflowExecution(
                workflow_id=WORKFLOW_ID,
                run_id=run_id,
            ),
            reason="Reset to test update reapply",
            request_id="1",
            reset_reapply_type=temporalio.api.enums.v1.ResetReapplyType.RESET_REAPPLY_TYPE_UNSPECIFIED,  # TODO
            workflow_task_finish_event_id=wf_started_event.event_id,
        )
    )
    print(f"reset to event {wf_started_event.event_id}")

    await handle.result()
    return handle


register_feature(workflows=[MyWorkflow], start=start)
