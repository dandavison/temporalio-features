from temporalio import workflow

RESULT = "result"


@workflow.defn
class EmptyWorkflow:
    @workflow.run
    async def run(self) -> str:
        workflow.upsert_search_attributes({"__invalid_search_attribute__": []})
        return RESULT
