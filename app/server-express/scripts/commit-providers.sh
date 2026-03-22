#!/bin/bash

# Script to commit providers, services, and events separately
# Usage: ./commit-providers.sh
# Supports both new files (add) and modified files (update)

set -e

PROVIDERS_DIR="../src/config/providers"

# Helper function to detect if file is new or modified
get_change_type() {
    local file="$1"
    local status=$(git diff --cached --name-status | grep -F "$file" | awk '{print $1}' || echo "")

    if [ "$status" = "A" ]; then
        echo "add"
    elif [ "$status" = "M" ]; then
        echo "update"
    else
        echo "add"
    fi
}

echo "Starting automated commits for providers, services, and events..."

# Iterate through each provider directory
for provider_dir in "$PROVIDERS_DIR"/*; do
    if [ ! -d "$provider_dir" ]; then
        continue
    fi

    provider_name=$(basename "$provider_dir")
    echo ""
    echo "Processing provider: $provider_name"

    # Commit provider.json if it exists
    if [ -f "$provider_dir/provider.json" ]; then
        git add "$provider_dir/provider.json"
        if git diff --cached --quiet; then
            echo "  - No changes in provider.json"
        else
            change_type=$(get_change_type "$provider_dir/provider.json")
            git commit -m "feat: $change_type $provider_name OAuth provider configuration"
            echo "  ✓ Committed provider.json ($change_type)"
        fi
    fi

    # Iterate through each service directory within the provider
    for service_dir in "$provider_dir"/*; do
        if [ ! -d "$service_dir" ]; then
            continue
        fi

        service_name=$(basename "$service_dir")
        echo "  Processing service: $service_name"

        # Commit service.json
        if [ -f "$service_dir/service.json" ]; then
            git add "$service_dir/service.json"
            if git diff --cached --quiet; then
                echo "    - No changes in service.json"
            else
                change_type=$(get_change_type "$service_dir/service.json")
                git commit -m "feat: $change_type $service_name service configuration"
                echo "    ✓ Committed service.json ($change_type)"
            fi
        fi

        # Commit oauth-userinfo-normalizer.ts if it exists
        if [ -f "$provider_dir/oauth-userinfo-normalizer.ts" ]; then
            git add "$provider_dir/oauth-userinfo-normalizer.ts"
            if git diff --cached --quiet; then
                echo "    - No changes in oauth-userinfo-normalizer.ts"
            else
                change_type=$(get_change_type "$provider_dir/oauth-userinfo-normalizer.ts")
                git commit -m "feat: $change_type $provider_name OAuth user info normalizer"
                echo "    ✓ Committed oauth-userinfo-normalizer.ts ($change_type)"
            fi
        fi

        # Process triggers
        if [ -d "$service_dir/triggers" ]; then
            for trigger_ts in "$service_dir/triggers"/*.ts; do
                if [ ! -f "$trigger_ts" ]; then
                    continue
                fi

                trigger_name=$(basename "$trigger_ts" .ts)
                trigger_json="${trigger_ts%.ts}.json"

                # Add both .ts and .json files together
                git add "$trigger_ts"
                if [ -f "$trigger_json" ]; then
                    git add "$trigger_json"
                fi

                if git diff --cached --quiet; then
                    echo "    - No changes in trigger: $trigger_name"
                else
                    change_type=$(get_change_type "$trigger_ts")

                    # Get display name from JSON if available
                    if [ -f "$trigger_json" ]; then
                        display_name=$(grep -o '"displayName": "[^"]*"' "$trigger_json" | cut -d'"' -f4)
                        git commit -m "feat($service_name): $change_type trigger '$display_name'"
                    else
                        git commit -m "feat($service_name): $change_type trigger $trigger_name"
                    fi
                    echo "    ✓ Committed trigger: $trigger_name ($change_type)"
                fi
            done
        fi

        # Process actions
        if [ -d "$service_dir/actions" ]; then
            for action_ts in "$service_dir/actions"/*.ts; do
                if [ ! -f "$action_ts" ]; then
                    continue
                fi

                action_name=$(basename "$action_ts" .ts)
                action_json="${action_ts%.ts}.json"

                # Add both .ts and .json files together
                git add "$action_ts"
                if [ -f "$action_json" ]; then
                    git add "$action_json"
                fi

                if git diff --cached --quiet; then
                    echo "    - No changes in action: $action_name"
                else
                    change_type=$(get_change_type "$action_ts")

                    # Get display name from JSON if available
                    if [ -f "$action_json" ]; then
                        display_name=$(grep -o '"displayName": "[^"]*"' "$action_json" | cut -d'"' -f4)
                        git commit -m "feat($service_name): $change_type action '$display_name'"
                    else
                        git commit -m "feat($service_name): $change_type action $action_name"
                    fi
                    echo "    ✓ Committed action: $action_name ($change_type)"
                fi
            done
        fi
    done
done

echo ""
echo "✓ All providers, services, and events have been committed separately!"
echo ""
echo "Summary of commits:"
git log --oneline -20
