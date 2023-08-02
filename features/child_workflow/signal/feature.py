from datetime import timedelta
from typing import Optional
from uuid import uuid4

from temporalio import workflow
from temporalio.client import WorkflowHandle

from harness.python.feature import Runner, register_feature

UNBLOCK_MESSAGE = "unblock"


@workflow.defn
class Workflow:
    """
    A workflow that starts a child workflow, unblocks it, and returns the result of the child workflow.
    """

    @workflow.run
    async def run(self) -> str:
        workflow.upsert_search_attributes({"__invalid_search_attribute__": []})
        return "result"


async def start(runner: Runner) -> WorkflowHandle:
    return await runner.start_parameterless_workflow(Workflow)


register_feature(
    workflows=[Workflow],
    start=start,
)
