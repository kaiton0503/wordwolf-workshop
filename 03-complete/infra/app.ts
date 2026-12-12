import { App } from "aws-cdk-lib";
import { WordwolfStack } from "./stack.js";

const app = new App();

const suffix = app.node.tryGetContext('suffix') ?? '';
// ベースのスタック名に結合
const stackName = `$WordwolfStack${suffix}`;

new WordwolfStack(app, "WordwolfStack", {
    stackName: stackName,
    env: { region: "ap-northeast-1" },
});