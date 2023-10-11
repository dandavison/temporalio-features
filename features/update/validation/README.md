# Update validation

A Workflow Update can be configured with a validator function that accepts or rejects the update input.

# Detailed spec

An Update can be configured with a validator function.
If the validator function rejects the input, then the Update itself never executes.
If the validator function accepts the input, then the Update itself executes.
