import { OAuthTokenRefreshHelper } from "../../../../../auth/services/oauth-token-refresh.helper";

export class NewTaskCreatedTrigger {
  async execute(
    connection: any,
    configuration: any,
    context?: any,
    lastState?: Record<string, any>
  ): Promise<{ triggered: boolean; data?: Record<string, any>; state?: Record<string, any> }> {

    const freshConnection = await OAuthTokenRefreshHelper.ensureFreshConnection(connection);
    const accessToken = freshConnection?.accessToken;

    if (!accessToken) {
      throw new Error("Todoist OAuth connection required");
    }

    const response = await fetch(`https://api.todoist.com/api/v1/tasks`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Failed to fetch tasks: ${response.status} - ${error}`);
    }

    const body: any = await response.json();
    const tasks: any[] = Array.isArray(body) ? body : (body.results ?? body.items ?? []);


    if (!tasks || tasks.length === 0) {
      return { triggered: false, state: lastState };
    }

    const sortedTasks = tasks.sort(
      (a, b) => new Date(b.added_at).getTime() - new Date(a.added_at).getTime()
    );

    const latestTask = sortedTasks[0];
    const taskId = latestTask.id;
    const lastCheckedId = lastState?.lastCheckedId ?? null;

    const newState = { lastCheckedId: taskId };

    if (!lastCheckedId) {
      return { triggered: false, state: newState };
    }

    if (lastCheckedId === taskId) {
      return { triggered: false, state: newState };
    }

    return {
      triggered: true,
      state: newState,
      data: {
        taskId,
        content: latestTask.content,
        description: latestTask.description || "",
        projectId: latestTask.project_id,
      },
    };
  }
}

export default new NewTaskCreatedTrigger();