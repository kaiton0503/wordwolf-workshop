# セルフワードウルフ LINE Bot（ワークショップ用）

JAWS-UG金沢 #113「LINE開発＆AWS入門 AIもあるよ！」（2026-12-12）のワークショップで作る、**一人で遊べるワードウルフ**の LINE Bot です。
あなたと AI のキャラクター3人（アキ・ハル・ナツ）の4人で遊びます。

```
LINE ──▶ AWS Lambda（Hono）──── Amazon DynamoDB（ゲームの状態）
              │
              ▼
         Amazon Bedrock AgentCore Runtime（Strands Agents）
              │  お題・CPU の発言・CPU の投票を作る
              ▼
         Amazon Bedrock（Claude Haiku 4.5）
```

## ブランチ

| ブランチ | 中身 | 使う場面 |
|---|---|---|
| `echo` | Hello エージェント ＋ オウム返しの LINE Bot | AWS入門・LINE DC入門 |
| `workshop-start` | ワードウルフ。STEP3〜5 が穴埋め（`TODO(STEP◯)`） | ワークショップ本編の開始地点 |
| `main` | 完成版 | 答え合わせ・遅れたときの合流先 |

穴が空いたままでも、ゲームは最後まで遊べます（AI の代わりに、固定のお題・ヒントの発言・ランダム投票が使われます）。STEP を埋めるたびに、その部分が AI に変わります。

## 必要なもの

- AWS アカウント（リージョンは東京 `ap-northeast-1` を使います）
- LINE アカウント（LINE Developers で Messaging API のチャネルを作ります）
- ブラウザ（Chrome など）

開発は、AWS の上に作る **ブラウザで使える VS Code（code-server）** で行います。手元の PC に Node.js や AWS CLI を入れる必要はありません（Windows でも Mac でも同じ手順です）。

## 開発環境を作る（全員）

1. AWS マネジメントコンソールにログインし、右上のリージョンが **東京** になっていることを確認する
2. 画面上部の **CloudShell** のアイコン（`>_`）を押して、CloudShell を開く
3. CloudShell で、次のコマンドを実行する

   ```bash
   git clone https://github.com/kaiton0503/wordwolf-workshop.git
   cd wordwolf-workshop/setup
   ./deploy.sh
   ```

4. code-server のパスワード（英数字8文字以上）を決めて入力する
5. 3〜5分待つと `code-server の URL: http://xx.xx.xx.xx:8080` が表示されるので、ブラウザの新しいタブで開き、パスワードでログインする（すぐに開けないときは、1〜2分待って再読み込み）

ここから先のコマンドは、すべて **code-server のターミナル**（メニュー →「Terminal」→「New Terminal」）で実行します。

```bash
ls ~                                 # SETUP_DONE があれば、準備完了
aws sts get-caller-identity          # 自分のアカウントが表示されれば OK（ログインは不要）
git clone https://github.com/kaiton0503/wordwolf-workshop.git
cd wordwolf-workshop
git switch echo
npm install
npx cdk bootstrap                    # そのアカウント・リージョンで初めて CDK を使うときだけ
```

code-server の左上のメニュー →「File」→「Open Folder...」で `/home/ec2-user/wordwolf-workshop` を開くと、ファイルを編集できます。

## AWS入門：エージェントを AgentCore にデプロイする（`echo`）

```bash
npm run build:agent                  # エージェントを agent-dist/ に1ファイルでまとめる
npx cdk deploy
```

まだ `.env` がないので、エージェントだけが作られます。表示された `AgentRuntimeArn` を使って呼んでみます。

```bash
aws bedrock-agentcore invoke-agent-runtime --region ap-northeast-1 \
  --agent-runtime-arn "<表示された AgentRuntimeArn>" \
  --runtime-session-id "hello-session-00000000000000000000001" \
  --payload '{"prompt":"こんにちは"}' \
  --cli-binary-format raw-in-base64-out \
  out.json && cat out.json
```

`{"result":"…"}` が返ってくれば成功です。

## LINE DC入門：オウム返し Bot を動かす（`echo`）

1. `.env` を作り、LINE Developers のチャネルシークレットとチャネルアクセストークンを書く

   ```bash
   cp .env.example .env
   ```

2. `src/app.ts` の `TODO(LINE)` を埋める（送られてきた文をそのまま返信する）
3. デプロイする（今度は Lambda も作られる）

   ```bash
   npx cdk deploy
   ```

4. 表示された `WebhookUrl` を、LINE Developers の「Messaging API設定」→「Webhook URL」に登録し、「Webhookの利用」をオンにする
5. LINE で Bot に話しかけて、同じ文が返ってくれば成功

## ワークショップ本編（`workshop-start`）

```bash
git switch workshop-start
grep -rn "TODO(STEP" src             # 埋める場所の一覧
npm run build:agent
npx cdk deploy
```

エージェントは同じ名前のまま、中身がワードウルフに置き換わります。LINE で「スタート」と送ると遊べます。
各 STEP の手順は、当日の Qiita 記事を見てください。

エージェントのコード（`src/agent/`）を変えたら、**`npm run build:agent` してから** `npx cdk deploy` してください。

## 遊び方

- 「スタート」と送るとゲーム開始。あなたのお題が届きます
- 4人のうち1人だけ、違うお題を持った「ウルフ」がいます。あなたがウルフかもしれません
- あなたが何か送るたびに、CPU 3人が話します。これを3ラウンド
- 最後にボタンで投票。ウルフに票が集まれば多数派の勝ち、逃げきったらウルフの勝ち（同数ならウルフの勝ち）

## 後片付け

使い終わったら、AWS のリソースを消してください（消さないと、少しずつ料金がかかります。特に EC2 は、動かしている間ずっと課金されます）。**順番に注意**してください。

1. code-server のターミナルで、アプリを消す

   ```bash
   cd ~/wordwolf-workshop
   npx cdk destroy
   ```

2. CloudShell で、開発環境（EC2）を消す

   ```bash
   cd ~/wordwolf-workshop/setup
   ./deploy.sh delete
   ```

先に開発環境を消すと、`cdk destroy` を実行する場所がなくなります。その場合は、CloudFormation のコンソールから `WordwolfStack` を削除してください。

`cdk bootstrap` で作られた `CDKToolkit` スタックは、ほかで CDK を使わないなら、S3 バケット（`cdk-` で始まるもの）を空にしてから削除できます。

## 手元の PC で進める場合

code-server を使わずに、手元の PC で進めることもできます。次のものを入れてください。

- Node.js 22 以上（24 推奨）
- AWS CLI v2（`aws login` が使える新しいもの）
- Git

「開発環境を作る」の代わりに、次を実行します。

```bash
aws login --region ap-northeast-1
aws sts get-caller-identity
git clone https://github.com/kaiton0503/wordwolf-workshop.git
cd wordwolf-workshop
git switch echo
npm install
npx cdk bootstrap
```

Windows では一部のコマンド（`npm run build:agent` の中の `echo` など）が動かないことがあります。WSL を使うか、code-server の手順をおすすめします。

## ファイル構成（`main`）

```
src/
├── app.ts          # LINE の Webhook を受けて、ゲームを進める（Lambda で動く）
├── lambda.ts       # Lambda 用の入り口
├── local.ts        # 手元で動かす用の入り口
├── line/           # 署名検証、返信、ローディング
├── game/           # ゲームのルール（LINE に依存しない）とテスト、DynamoDB への保存
├── ai/             # Lambda 側：エージェントに頼んで、返事の形を確かめる
└── agent/          # AgentCore 側：Strands Agents でお題・発言・投票を作る
infra/              # CDK（エージェント、Lambda、DynamoDB）
setup/              # 開発環境（EC2 ＋ code-server）の CloudFormation テンプレートと作成スクリプト
```

`setup/` は [Miura55/ec2-code-server](https://github.com/Miura55/ec2-code-server)（MIT License, Copyright (c) 2025 Koki Miura）を元に、このワークショップ用に調整したものです（Node.js 24、最新の Amazon Linux 2023、SSH なし）。

## よくあるつまずき

- `cdk deploy` の最後に出る `Stack ARN`（`arn:aws:cloudformation:…`）は、エージェントの ARN ではありません。`Outputs` の `AgentRuntimeArn`（`arn:aws:bedrock-agentcore:…`）を使います
- エージェントのコードを変えたのに動きが変わらない → `npm run build:agent` を忘れていないか
- Bedrock で Anthropic のモデルを初めて使うアカウントは、コンソールで利用の申請（用途の入力）が必要な場合があります
- LINE から返事がない → `aws logs tail /aws/lambda/<関数名> --since 10m --region ap-northeast-1` でログを見る
- code-server の URL が開けない → 作ってから3〜5分は準備中です。CloudShell で `./deploy.sh outputs` を実行して URL を確かめ、少し待ってから再読み込み
- code-server のターミナルで `node -v` が見つからない → 準備がまだ終わっていません（`ls ~` に `SETUP_DONE` がない）。数分待ってから、ターミナルを開き直す
