#!/bin/bash
# ワークショップ用の開発環境（EC2 ＋ code-server）を作る・消すスクリプト
# AWS CloudShell（東京リージョン）で実行する
#
#   export WORDWOLF_SUFFIX=team01  共用アカウントでは環境ごとに指定
#   ./deploy.sh          作る
#   ./deploy.sh outputs  URL を表示する
#   ./deploy.sh status   状態を表示する
#   ./deploy.sh delete   消す
#
# Based on https://github.com/Miura55/ec2-code-server (MIT License, Copyright (c) 2025 Koki Miura)

set -euo pipefail

info()  { echo -e "\033[0;32m[INFO]\033[0m $1"; }
warn()  { echo -e "\033[1;33m[WARN]\033[0m $1"; }
error() { echo -e "\033[0;31m[ERROR]\033[0m $1"; }

SUFFIX="${WORDWOLF_SUFFIX:-}"
if [[ ! "$SUFFIX" =~ ^[A-Za-z0-9-]{0,33}$ ]]; then
    error "サフィックスは半角英数字とハイフンで33文字以内にしてください"
    exit 1
fi

STACK_NAME="wordwolf-dev-env${SUFFIX:+-$SUFFIX}"
REGION="ap-northeast-1"
TEMPLATE_FILE="$(cd "$(dirname "$0")" && pwd)/dev-env.yaml"

show_outputs() {
    local url
    url=$(aws cloudformation describe-stacks --stack-name "$STACK_NAME" --region "$REGION" \
        --query 'Stacks[0].Outputs[?OutputKey==`CodeServerURL`].OutputValue' --output text)
    echo ""
    info "code-server の URL: $url"
    info "ブラウザで開き、決めたパスワードでログインしてください"
    info "（作ってから3〜5分は、まだ開けないことがあります。少し待ってから再読み込み）"
}

deploy() {
    if ! aws sts get-caller-identity > /dev/null 2>&1; then
        error "AWS にログインできていません。CloudShell で実行してください"
        exit 1
    fi

    local password password2
    while true; do
        read -r -s -p "code-server のパスワード（英数字8文字以上）: " password
        echo
        if [[ ! "$password" =~ ^[A-Za-z0-9]{8,}$ ]]; then
            warn "英数字だけで8文字以上にしてください"
            continue
        fi
        read -r -s -p "もう一度入力: " password2
        echo
        if [[ "$password" != "$password2" ]]; then
            warn "パスワードが一致しません"
            continue
        fi
        break
    done

    info "開発環境を作っています（3〜5分かかります）..."
    aws cloudformation deploy \
        --template-file "$TEMPLATE_FILE" \
        --stack-name "$STACK_NAME" \
        --parameter-overrides "CodeServerPassword=$password" \
        --capabilities CAPABILITY_IAM \
        --region "$REGION"

    info "作成が終わりました"
    show_outputs
}

delete() {
    warn "開発環境（$STACK_NAME）を削除します。EC2 の中のファイルも消えます"
    read -r -p "よろしいですか？ (y/N): " reply
    if [[ "$reply" =~ ^[Yy]$ ]]; then
        aws cloudformation delete-stack --stack-name "$STACK_NAME" --region "$REGION"
        info "削除を始めました。終わるまで待っています..."
        aws cloudformation wait stack-delete-complete --stack-name "$STACK_NAME" --region "$REGION"
        info "削除が終わりました"
    fi
}

case "${1:-deploy}" in
    deploy)  deploy ;;
    outputs) show_outputs ;;
    status)  aws cloudformation describe-stacks --stack-name "$STACK_NAME" --region "$REGION" \
                 --query 'Stacks[0].StackStatus' --output text 2>/dev/null || echo "Stack not found" ;;
    delete)  delete ;;
    *)
        echo "使い方: $0 [deploy|outputs|status|delete]"
        exit 1
        ;;
esac
