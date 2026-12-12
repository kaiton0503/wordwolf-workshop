# 入門編のコマンド集（AWS入門・LINE API入門）

スライドに出てくるコマンドを、順番に並べています。コードの右上のボタンでコピーして、**code-server のターミナル**に貼り付けてください（STEP 1 だけは CloudShell です）。

開発環境がまだの人は、先に [はじめる前に：開発環境を作ろう](../setup/) を進めてください。

同じ AWS アカウントを共用する場合は、ターミナルを開くたびに `export WORDWOLF_SUFFIX=team01` を実行してください（`team01` は自分のサフィックスに置き換えます）。CloudShell と code-server の両方で同じ値を使います。

---

## ① AWS入門

### STEP 1：開発環境を作る（CloudShell で）

```bash
git clone https://github.com/kaiton0503/wordwolf-workshop.git
cd wordwolf-workshop/setup
./deploy.sh
```

パスワード（英数字8文字以上）を決めて入力します。3〜5分たつと URL が表示されるので、ブラウザで開いてログインします。URL をもう一度見たいときは：

```bash
cd ~/wordwolf-workshop/setup && ./deploy.sh outputs
```

ここから先は、すべて **code-server のターミナル**（左上のメニュー →「Terminal」→「New Terminal」）で実行します。

### STEP 2〜3：コードの取得と初回の準備

```bash
aws sts get-caller-identity
```

自分のアカウント ID が表示されれば OK です。

```bash
cd ~
git clone https://github.com/kaiton0503/wordwolf-workshop.git
cd ~/wordwolf-workshop/01-echo
npm install
```

```bash
npx cdk bootstrap
```

`cdk bootstrap` は、そのアカウント・リージョンで初めて CDK を使うときだけ必要です（数分かかります）。

### STEP 4：デプロイ

```bash
cd ~/wordwolf-workshop/01-echo
npm run build:agent
npx cdk deploy
```

確認を求められたら `y` を押します。

### STEP 5：エージェントを呼び出して確認

エージェントの ARN を、デプロイの出力から取り出して変数に入れます（手でコピーしなくて大丈夫です）。

```bash
ARN=$(aws cloudformation describe-stacks --stack-name "WordwolfStack${WORDWOLF_SUFFIX:-}" \
  --query "Stacks[0].Outputs[?OutputKey=='AgentRuntimeArn'].OutputValue" --output text)
echo $ARN
```

`arn:aws:bedrock-agentcore:…` と表示されれば OK です。

```bash
aws bedrock-agentcore invoke-agent-runtime \
  --agent-runtime-arn "$ARN" \
  --runtime-session-id "hello-session-000000000000000000001" \
  --payload '{"prompt":"こんにちは"}' \
  --cli-binary-format raw-in-base64-out \
  out.json
```

```bash
cat out.json
```

`{"result":"…"}` が表示されれば、AWS入門はゴールです。`--payload` の `こんにちは` を変えて、何回か試してみてください。

---

## ② LINE API入門

### STEP 1〜2：鍵を設定

```bash
cd ~/wordwolf-workshop/01-echo
cp .env.example .env
```

code-server の左のファイル一覧から `01-echo/.env` を開き、`=` の後ろに LINE Developers の値を貼って保存します。

```text
LINE_CHANNEL_SECRET=<チャネルシークレット>
LINE_CHANNEL_ACCESS_TOKEN=<チャネルアクセストークン（長期）>
```

- チャネルシークレット：LINE Developers コンソール → チャネル →「チャネル基本設定」タブ
- チャネルアクセストークン（長期）：「Messaging API設定」タブのいちばん下で「発行」

### STEP 3：返信の1行を動かす

`01-echo/src/app.ts` を開き、`TODO(LINE)` の下の行の、先頭の `// ` を消して保存します。

```ts
// 変更前
            // await replyText(event.replyToken, event.message.text, channelAccessToken);
// 変更後
            await replyText(event.replyToken, event.message.text, channelAccessToken);
```

### STEP 4：デプロイ

```bash
cd ~/wordwolf-workshop/01-echo
npx cdk deploy
```

今度は `.env` があるので、Lambda も作られます。Webhook URL は次のコマンドでも取り出せます。

```bash
aws cloudformation describe-stacks --stack-name "WordwolfStack${WORDWOLF_SUFFIX:-}" \
  --query "Stacks[0].Outputs[?OutputKey=='WebhookUrl'].OutputValue" --output text
```

### STEP 5：LINE に Webhook URL を登録

（コマンドはありません）LINE Developers コンソール →「Messaging API設定」→「Webhook URL」に貼り付け →「検証」で「成功」→「Webhookの利用」をオン。

### 返事が来ないとき：ログを見る

```bash
FN=$(aws cloudformation describe-stack-resources --stack-name "WordwolfStack${WORDWOLF_SUFFIX:-}" \
  --query "StackResources[?ResourceType=='AWS::Lambda::Function'].PhysicalResourceId" --output text)
aws logs tail /aws/lambda/$FN --since 10m
```

---

本編（`02-workshop`）の手順は、[Qiita 記事](https://qiita.com/kaiton-ton/items/5c1d6f1035cb884da43b)を見てください。
