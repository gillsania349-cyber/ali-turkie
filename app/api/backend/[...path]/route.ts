import { NextRequest, NextResponse } from 'next/server';

const BACKEND_ORIGIN = (
  process.env.BACKEND_ORIGIN || 'https://gedikpascha-backend-dtvm.onrender.com'
).replace(/\/$/, '');

const FORWARD_METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'] as const;

async function proxyRequest(request: NextRequest, pathSegments: string[]) {
  const path = pathSegments.map(encodeURIComponent).join('/');
  const targetUrl = `${BACKEND_ORIGIN}/${path}${request.nextUrl.search}`;

  const headers = new Headers();
  const auth = request.headers.get('authorization');
  const contentType = request.headers.get('content-type');

  if (auth) headers.set('Authorization', auth);
  if (contentType) headers.set('Content-Type', contentType);
  headers.set('Accept', request.headers.get('accept') || 'application/json');

  const init: RequestInit = {
    method: request.method,
    headers,
    cache: 'no-store',
  };

  if (request.method !== 'GET' && request.method !== 'HEAD') {
    init.body = await request.arrayBuffer();
  }

  const response = await fetch(targetUrl, init);
  const body = await response.arrayBuffer();

  return new NextResponse(body, {
    status: response.status,
    headers: {
      'Content-Type': response.headers.get('content-type') || 'application/json',
    },
  });
}

type RouteContext = { params: Promise<{ path: string[] }> };

async function handle(request: NextRequest, context: RouteContext) {
  const { path } = await context.params;
  return proxyRequest(request, path);
}

export async function GET(request: NextRequest, context: RouteContext) {
  return handle(request, context);
}

export async function POST(request: NextRequest, context: RouteContext) {
  return handle(request, context);
}

export async function PUT(request: NextRequest, context: RouteContext) {
  return handle(request, context);
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  return handle(request, context);
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  return handle(request, context);
}
