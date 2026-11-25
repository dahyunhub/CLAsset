export function mockLearningFetch(
  respond: (request: Request) => Response | null | Promise<Response | null>,
) {
  const originalFetch = window.fetch;
  const story = new AbortController();

  window.fetch = async (input, init) => {
    const url = new URL(
      input instanceof Request ? input.url : input,
      window.location.href,
    );
    if (
      url.origin !== window.location.origin ||
      !url.pathname.startsWith('/api/')
    ) {
      return originalFetch(input, init);
    }

    const request = new Request(input instanceof Request ? input : url, init);
    request.signal.throwIfAborted();
    const response = await respond(request);
    // A response from an abandoned story must never update the next story.
    story.signal.throwIfAborted();
    request.signal.throwIfAborted();
    return (
      response ??
      Response.json(
        {
          status: 404,
          code: 'STORY_FIXTURE_NOT_FOUND',
          message: '학습 예시 응답을 불러오지 못했어요.',
        },
        { status: 404 },
      )
    );
  };

  return () => {
    story.abort();
    window.fetch = originalFetch;
  };
}
