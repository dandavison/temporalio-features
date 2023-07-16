from temporalio import workflow
from temporalio.client import WorkflowHandle

from harness.python.feature import Runner, register_feature

RESULT = "result"


@workflow.defn
class Workflow:
    @workflow.run
    async def run(self) -> str:
        return RESULT


async def start(runner: Runner) -> WorkflowHandle:
    return await runner.start_parameterless_workflow(Workflow)


register_feature(
    workflows=[Workflow],
    expect_run_result=RESULT,
    start=start,
)
