import { getResponse } from "msw";
import { handlers } from "../../src/mocks/handlers";

type PreviewContext = {
  request: Request;
};

export const onRequest = async ({ request }: PreviewContext): Promise<Response> =>
  (await getResponse(handlers, request)) ?? new Response(null, { status: 404 });
