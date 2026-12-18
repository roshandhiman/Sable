export async function* readGenerationEvents(request, signal, reconnect) {
  for (let attempt = 0; attempt < 2; attempt++) {
    let reader;
    try {
      const response = await fetch('/api/generate/stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(request),
        signal,
      });
      if (!response.ok || !response.body) {
        const error = new Error('Generation request failed (' + response.status + ').');
        error.reconnect = [502, 503, 504].includes(response.status);
        throw error;
      }

      reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop();
        for (const line of lines) {
          if (!line.startsWith('data:')) continue;
          const payload = line.slice(5).trim();
          if (payload === '[DONE]') return;
          let event;
          try {
            event = JSON.parse(payload);
          } catch {
            continue;
          }
          yield event;
          if (event.type === 'done' || event.type === 'error') return;
        }
      }

      const error = new Error('The generation connection ended before the result arrived.');
      error.reconnect = true;
      throw error;
    } catch (error) {
      signal.throwIfAborted();
      if (attempt || (!error.reconnect && !(error instanceof TypeError))) throw error;
      request = { ...request, ...reconnect() };
    } finally {
      if (reader) {
        await reader.cancel().catch(() => {});
        reader.releaseLock();
      }
    }
  }
}
