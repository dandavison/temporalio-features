import threading
from datetime import timedelta

from temporalio import workflow
from temporalio.client import WorkflowHandle

from harness.python.feature import Runner, register_feature
from harness.python.util import admitted_update_task

WORKFLOW_ID = "TestID"


# Note: you should usually never block the thread in workflow code. Here we are doing it
# deliberately for test purposes, in order to set up communication channels between the
# client and the workflow, to guarantee that an update is admitted while the WFT is in
# progress.
first_run_wft_is_in_progress = threading.Event()
update_has_been_admitted = threading.Event()


@workflow.defn
class Workflow:
    @workflow.run
    async def run(self) -> str:
        if not first_run_wft_is_in_progress.is_set():
            first_run_wft_is_in_progress.set()
            update_has_been_admitted.wait()

        info = workflow.info()
        if info.continued_run_id is not None:
            return info.run_id
        workflow.continue_as_new()

    @workflow.update
    async def update(self) -> str:
        """Update handler that returns the current run ID"""
        info = workflow.info()
        return info.run_id


async def start(runner: Runner) -> WorkflowHandle:
    return await runner.client.start_workflow(
        Workflow.run,
        id=WORKFLOW_ID,
        task_queue=runner.task_queue,
        execution_timeout=timedelta(minutes=1),
    )


async def check_result(runner: Runner, handle: WorkflowHandle) -> None:
    # Cause an update to be admitted while the first WFT is in progress
    first_run_wft_is_in_progress.wait()
    # The workflow is now blocking its thread waiting for the update to be admitted
    update_task = admitted_update_task(
        runner.client, handle, Workflow.update, "update-id"
    )
    # Unblock the workflow so that it sends the CAN command.
    update_has_been_admitted.set()
    # The workflow will now CAN and the update should be handled on the post-CAN run.
    update_run_id = await update_task
    assert (
        handle.first_execution_run_id
        and update_run_id
        and update_run_id != handle.first_execution_run_id
    ), "Expected update to be handled on post-CAN run"


register_feature(
    workflows=[Workflow],
    check_result=check_result,
    start=start,
)
