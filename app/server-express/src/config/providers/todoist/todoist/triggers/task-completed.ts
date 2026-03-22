import { OAuthTokenRefreshHelper } from "../../../../../auth/services/oauth-token-refresh.helper";

export class TaskCompletedTrigger {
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

    const currentTaskIds: string[] = tasks.map((t) => t.id);
    const previousTaskIds: string[] = lastState?.taskIds ?? null;

    const newState = { taskIds: currentTaskIds };

    if (!previousTaskIds) {
      return { triggered: false, state: newState };
    }

    const completedId = previousTaskIds.find((id) => !currentTaskIds.includes(id));

    if (!completedId) {
      return { triggered: false, state: newState };
    }

    return {
      triggered: true,
      state: newState,
      data: {
        taskId: completedId,
        content: "Task completed",
      },
    };
  }
}

export default new TaskCompletedTrigger();