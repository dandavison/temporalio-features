import asyncio
from datetime import timedelta

from temporalio import workflow
from temporalio.client import WorkflowHandle

from harness.python.feature import Runner, register_feature


@workflow.defn
class Workflow:
    @workflow.run
    async def run(self) -> str:
        await asyncio.sleep(30)
        return ""


async def check_result(_, handle: WorkflowHandle):
    await handle.result(rpc_timeout=timedelta(hours=1))


register_feature(
    workflows=[Workflow],
    check_result=check_result,
)
