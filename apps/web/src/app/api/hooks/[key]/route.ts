import { receiveWebhook } from "@repo/service/plugins/receive-webhook";

export const POST = async (request: Request, { params }: RouteContext<"/api/hooks/[key]">) => {
  const { key } = await params;

  return await receiveWebhook(request, key);
};
