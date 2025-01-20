import asyncio
import threading
from datetime import timedelta
from uuid import uuid4

from temporalio import common, workflow
from temporalio.client import WorkflowHandle
from temporalio.worker import UnsandboxedWorkflowRunner, WorkerConfig

from harness.python.feature import Runner, register_feature
from harness.python.util import admitted_update_task

# Note: you should usually never block the thread in workflow code. Here we are doing it
# deliberately for test purposes, in order to set up communication channels between the
# client and the workflow, to guarantee that an update is admitted while the WFT is in
# progress. This requires that the sandbox is disabled (see below) in order that client
# and workflow share the same module namespace.
first_run_wft_is_in_progress = threading.Event()
update_has_been_admitted = threading.Event()


@workflow.defn
class Workflow:
    def __init__(self):
        self.received_update = False

    @workflow.run
    async def run(self) -> str:
        if not first_run_wft_is_in_progress.is_set():
            first_run_wft_is_in_progress.set()
            update_has_been_admitted.wait()
        print(f"🟢 object id is {id(first_run_wft_is_in_progress)}")

        info = workflow.info()
        print(f"🟢 info.continued_run_id: {info.continued_run_id}")
        if info.continued_run_id is not None:
            await workflow.wait_condition(lambda: self.received_update)
            print("🟢 received update")
            return info.run_id

        workflow.continue_as_new()

    @workflow.update
    async def update(self) -> str:
        """Update handler that returns the current run ID"""
        self.received_update = True
        info = workflow.info()
        return info.run_id


async def start(runner: Runner) -> WorkflowHandle:
    return await runner.client.start_workflow(
        Workflow.run,
        id=f"{uuid4()}",
        task_queue=runner.task_queue,
        execution_timeout=timedelta(minutes=1),
        id_conflict_policy=common.WorkflowIDConflictPolicy.TERMINATE_EXISTING,
    )


# Helper async function for the check_result logic
async def _check_result_body(runner: Runner, handle: WorkflowHandle) -> None:
    print(f"🔵 object id is {id(first_run_wft_is_in_progress)}")
    # Cause an update to be admitted while the first WFT is in progress
    first_run_wft_is_in_progress.wait()
    # The workflow is now blocking its thread waiting for the update to be admitted
    print("🔵 sending update")
    update_task = await admitted_update_task(
        runner.client, handle, Workflow.update, "update-id"
    )
    print("🔵 update admitted, waiting for update result")
    # Unblock the workflow so that it sends the CAN command.
    update_has_been_admitted.set()
    # The workflow will now CAN; the update should be handled on the post-CAN run.
    update_run_id = await update_task
    print(f"🔵 update result: {update_run_id}")
    assert (
        handle.first_execution_run_id
        and update_run_id
        and update_run_id != handle.first_execution_run_id
    ), "Expected update to be handled on post-CAN run"


# Now an async function that starts a new thread to run the async body
async def check_result_in_new_thread(runner: Runner, handle: WorkflowHandle) -> None:
    def run_in_thread():
        loop = asyncio.new_event_loop()
        asyncio.set_event_loop(loop)
        loop.run_until_complete(_check_result_body(runner, handle))
        loop.close()

    thread = threading.Thread(target=run_in_thread)
    thread.start()
    thread.join()


register_feature(
    workflows=[Workflow],
    start=start,
    check_result=check_result_in_new_thread,
    # Disable sandbox in order to allow this test to "cheat" by sharing state between the
    # client and the workflow.
    worker_config=WorkerConfig(workflow_runner=UnsandboxedWorkflowRunner()),
)
