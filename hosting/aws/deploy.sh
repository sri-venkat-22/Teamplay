#!/usr/bin/env bash
set -euo pipefail
export AWS_PAGER=""
stack=teamplay-game
aws cloudformation deploy \
  --stack-name "$stack" --template-file hosting/aws/stack.yaml \
  --capabilities CAPABILITY_IAM --no-fail-on-empty-changeset

output() {
  aws cloudformation describe-stacks --stack-name "$stack" \
    --query "Stacks[0].Outputs[?OutputKey=='$1'].OutputValue | [0]" --output text
}
name=$(output FunctionName)
url=$(output GameURL)
site=$(output WebsiteURL)
# CloudFront depends on the Lambda URL. Bind both addresses once AWS assigns them.
TEAMPLAY_API_URL="$url" TEAMPLAY_SITE_URL="$site" npm run build:aws
aws lambda wait function-active-v2 --function-name "$name"
aws lambda update-function-code --function-name "$name" \
  --zip-file fileb://.aws-build/game.zip --query LastUpdateStatus --output text
aws lambda wait function-updated-v2 --function-name "$name"
node hosting/aws/verify.mjs "$url"
node hosting/aws/verify.mjs "$url" "$site"
