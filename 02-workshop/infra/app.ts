import { App } from "aws-cdk-lib";
import { WordwolfStack } from "./stack.js";

const app = new App();

const suffix = app.node.tryGetContext("suffix") ?? process.env.WORDWOLF_SUFFIX ?? "";
if (typeof suffix !== "string" || !/^[A-Za-z0-9-]{0,33}$/.test(suffix)) {
    throw new Error("サフィックスは半角英数字とハイフンで33文字以内にしてください");
}

new WordwolfStack(app, "WordwolfStack", {
    stackName: `WordwolfStack${suffix}`,
    // AgentCore Runtime 名ではハイフンの代わりにアンダースコアを使う
    runtimeName: suffix ? `wordwolf_agent_${suffix.replaceAll("-", "_")}` : "wordwolf_agent",
    env: { region: "ap-northeast-1" },
});
