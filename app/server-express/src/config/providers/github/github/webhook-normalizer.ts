export class GitHubWebhookNormalizer {

    normalize(event: string, payload: any): Record<string, any> {
        switch (event) {
            case "push":
            case "new_push":
                return this.normalizePush(payload);
            case "star":
                return this.normalizeStar(payload);
            case "pull_request":
                return this.normalizePullRequest(payload);
            case "issues":
                return this.normalizeIssue(payload);
            default:
                return payload;
        }
    }

    protected getValue(obj: any, path: string, defaultValue: any = null): any {
        return path
            .split(".")
            .reduce((acc, key) => (acc && acc[key] !== undefined ? acc[key] : undefined), obj) ?? defaultValue;
    }

    private normalizePush(payload: any): Record<string, any> {
        return {
            repository: this.getValue(payload, "repository.full_name"),
            branch: this.getValue(payload, "ref", "").replace("refs/heads/", ""),
            commits: this.getValue(payload, "commits", []).length,
            pusher: this.getValue(payload, "pusher.name"),
            pusherEmail: this.getValue(payload, "pusher.email"),
            compareUrl: this.getValue(payload, "compare"),
            headCommitMessage: this.getValue(payload, "head_commit.message"),
            headCommitAuthor: this.getValue(payload, "head_commit.author.name"),
            headCommitUrl: this.getValue(payload, "head_commit.url"),
        };
    }

    private normalizeStar(payload: any): Record<string, any> {
        return {
            repository: this.getValue(payload, "repository.full_name"),
            action: this.getValue(payload, "action"),
            starrer: this.getValue(payload, "sender.login"),
            starrerAvatar: this.getValue(payload, "sender.avatar_url"),
            stars: this.getValue(payload, "repository.stargazers_count"),
            repositoryUrl: this.getValue(payload, "repository.html_url"),
        };
    }

    private normalizePullRequest(payload: any): Record<string, any> {
        return {
            repository: this.getValue(payload, "repository.full_name"),
            action: this.getValue(payload, "action"),
            number: this.getValue(payload, "pull_request.number"),
            title: this.getValue(payload, "pull_request.title"),
            author: this.getValue(payload, "pull_request.user.login"),
            sourceBranch: this.getValue(payload, "pull_request.head.ref"),
            targetBranch: this.getValue(payload, "pull_request.base.ref"),
            url: this.getValue(payload, "pull_request.html_url"),
            merged: this.getValue(payload, "pull_request.merged", false),
        };
    }

    private normalizeIssue(payload: any): Record<string, any> {
        return {
            repository: this.getValue(payload, "repository.full_name"),
            action: this.getValue(payload, "action"),
            number: this.getValue(payload, "issue.number"),
            title: this.getValue(payload, "issue.title"),
            body: this.getValue(payload, "issue.body"),
            author: this.getValue(payload, "issue.user.login"),
            labels: this.getValue(payload, "issue.labels", []).map((l: any) => l.name),
            url: this.getValue(payload, "issue.html_url"),
            state: this.getValue(payload, "issue.state"),
        };
    }
}

export default new GitHubWebhookNormalizer();
