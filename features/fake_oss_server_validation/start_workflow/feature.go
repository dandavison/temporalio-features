package start_workflow

import (
	"context"
	"time"

	"go.temporal.io/features/harness/go/harness"
	"go.temporal.io/sdk/client"
	"go.temporal.io/sdk/workflow"
)

type (
	Status string
	Output struct {
		LogUrls []string
		Success bool
	}
)

const (
	NotStarted Status = "NotStarted"
	InProgress Status = "InProgress"
	Done       Status = "Done"
	Error      Status = "Error"
)

func FakeOSSReleaseValidationWorkflow(ctx workflow.Context) (Output, error) {
	var status = InProgress

	err := workflow.SetQueryHandler(ctx, "getStatus", func() Status { return status })
	if err != nil {
		return Output{
			LogUrls: []string{},
			Success: false,
		}, err
	}

	workflow.Sleep(ctx, 10*time.Second)

	status = Done
	return Output{
		LogUrls: []string{"https://www.popsci.com/uploads/2023/06/06/lumber.png?auto=webp&width=1440&height=810"},
		Success: true,
	}, nil
}

var Feature = harness.Feature{
	Workflows: []interface{}{FakeOSSReleaseValidationWorkflow, FakeOSSReleaseValidationWorkflow},
	Execute: func(ctx context.Context, runner *harness.Runner) (client.WorkflowRun, error) {
		run, err := runner.ExecuteDefault(ctx)
		if err != nil {
			return nil, err
		}
		return run, nil
	},
}
