import type { HopFetch } from "../pages/page-fetch.ts";

export type Route = () => Response | Promise<Response>;

interface Asked {
  readonly url: string;
  readonly headers: Headers;
  readonly redirect: string;
}

export const serveWeb = (routes: Readonly<Record<string, Route>>) => {
  const asked: Asked[] = [];

  const fetch: HopFetch = async (url, init) => {
    asked.push({ headers: new Headers(init.headers), redirect: init.redirect, url });
    init.signal.throwIfAborted();
    const route = routes[url];

    return route === undefined ? new Response("missing", { status: 404 }) : await route();
  };

  return { asked, fetch };
};

export const htmlPage = (html: string, status = 200) =>
  (() =>
    new Response(html, {
      headers: { "content-type": "text/html; charset=utf-8" },
      status,
    })) satisfies Route;

export const filePage = (bytes: Uint8Array<ArrayBuffer>, type: string) =>
  (() => new Response(bytes, { headers: { "content-type": type } })) satisfies Route;

export const redirect = (location: string, status = 302) =>
  (() => new Response(null, { headers: { location }, status })) satisfies Route;
