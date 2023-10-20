package activities

import (
	"context"
	"fmt"

	// "github.com/temporalio/features/features/update/updateutil"
	"github.com/temporalio/features/harness/go/harness"
	"go.temporal.io/sdk/client"
	"go.temporal.io/sdk/workflow"
)

const (
	myUpdateName = "my-update-name"
	myUpdateArg  = "my-update-arg"
)

var Feature = harness.Feature{
	Workflows: Workflow,
	// ExpectRunResult: fmt.Sprintf("workflow-result:%s", myUpdateArg),
	Execute: func(ctx context.Context, runner *harness.Runner) (client.WorkflowRun, error) {
		// harness.LogToFile("CheckServerSupportsUpdate...\n")
		// if reason := updateutil.CheckServerSupportsUpdate(ctx, runner.Client); reason != "" {
		// 	return nil, runner.Skip(reason)
		// }
		// harness.LogToFile("done CheckServerSupportsUpdate\n")
		run, err := runner.ExecuteDefault(ctx)
		if err != nil {
			return nil, err
		}

		harness.LogToFile("Client.UpdateWorkflow\n", "client", "blue")
		updateHandle, err := runner.Client.UpdateWorkflow(
			ctx,
			run.GetID(),
			run.GetRunID(),
			myUpdateName,
			myUpdateArg,
		)
		runner.Require.NoError(err)

		var updateResult string
		harness.LogToFile("handle.Get\n", "client", "blue")
		runner.Require.NoError(updateHandle.Get(ctx, &updateResult))
		runner.Require.Equal(fmt.Sprintf("update-result:%s", myUpdateArg), updateResult)
		harness.LogToFile("got update result\n", "client", "blue")

		// updateutil.RequireNoUpdateRejectedEvents(ctx, runner)
		return run, ctx.Err()
	},
}

func Workflow(ctx workflow.Context) (string, error) {
	harness.LogToFile("wf.SetUpdateHandler\n", "workflow", "green")
	workflowResult := ""
	if err := workflow.SetUpdateHandler(ctx, myUpdateName,
		func(arg string) (string, error) {
			harness.LogToFile("** in UpdateHandler\n", "workflow", "green")
			workflowResult = arg
			return fmt.Sprintf("update-result:%s", arg), nil
		},
	); err != nil {
		return "", err
	}
	harness.LogToFile("workflow.Await\n", "workflow", "green")
	workflow.Await(ctx, func() bool {
		harness.LogToFile("evaluate wf.condition\n", "workflow", "green")
		return workflowResult != ""
	})
	harness.LogToFile("passed wf.condition\n", "workflow", "green")

	return fmt.Sprintf("workflow-result:%s", workflowResult), nil
}
