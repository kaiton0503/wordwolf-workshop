import { Stack, Duration, CfnOutput, type StackProps } from "aws-cdk-lib";
import { Runtime, Architecture, FunctionUrlAuthType } from "aws-cdk-lib/aws-lambda";
import { NodejsFunction } from "aws-cdk-lib/aws-lambda-nodejs";
import { PolicyStatement } from "aws-cdk-lib/aws-iam";
import type { Construct } from "constructs";
import * as agentcore from "aws-cdk-lib/aws-bedrockagentcore";

export class WordwolfStack extends Stack {
    constructor(scope: Construct, id: string, props: StackProps & { runtimeName: string }){
        super(scope, id, props);

        // Strandsのエージェント（agent-dist/ をzipにしてAgentCoreで動かす）
        // 本編（workshop-start）でも同じ名前のまま、中身がワードウルフに置き換わる
        const agent = new agentcore.Runtime(this, "AgentRuntime",{
            runtimeName: props.runtimeName,
            agentRuntimeArtifact: agentcore.AgentRuntimeArtifact.fromCodeAsset({
                path: "agent-dist/",
                runtime: agentcore.AgentCoreRuntime.NODE_22,
                entrypoint: ["app.js"],
            }),
        });

        // AgentCore Runtime からBedrockを呼ぶためのポリシー
        agent.addToRolePolicy(
            new PolicyStatement({
                actions: ["bedrock:InvokeModel", "bedrock:InvokeModelWithResponseStream"],
                resources: ["*"],
            }),
        );

        // ARNを出力（invoke-agent-runtime で使う）
        new CfnOutput(this, "AgentRuntimeArn", { value: agent.agentRuntimeArn});

        // .envからLINEの鍵を読む
        // AWS入門ではまだ .env がないので、エージェントだけ作ってここで終わる
        const channelSecret = process.env.LINE_CHANNEL_SECRET;
        const channelAccessToken = process.env.LINE_CHANNEL_ACCESS_TOKEN;
        if(!channelSecret || !channelAccessToken){
            return;
        }

        // Lambda関数（src/lambda.tsをesbuildで1ファイルにまとめてアップロードする）
        const fn = new NodejsFunction(this, "WebhookFunction", {
            entry: "src/lambda.ts",
            handler: "handler",
            runtime: Runtime.NODEJS_24_X,
            architecture: Architecture.ARM_64,
            memorySize: 512,
            timeout: Duration.seconds(30),
            environment: {
                LINE_CHANNEL_SECRET: channelSecret,
                LINE_CHANNEL_ACCESS_TOKEN: channelAccessToken,
            },
        });

        // Function URLをつける
        const url = fn.addFunctionUrl({ authType: FunctionUrlAuthType.NONE });

        // デプロイ後に、LINEに登録するURLを表示する
        new CfnOutput(this, "WebhookUrl", { value: `${url.url}webhook` });
    }
}
