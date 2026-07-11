import { getNetworkStatus } from "./network.js";
import { getStoredJson, setStoredJson } from "./storage.js";

const QUEUE_KEY = "sales_tracking_offline_queue";

const readQueue = () => getStoredJson(QUEUE_KEY, []);

const writeQueue = (queue) => setStoredJson(QUEUE_KEY, queue);

export const enqueueJsonRequest = async (request) => {
  const queue = await readQueue();
  queue.push({
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
    ...request
  });
  await writeQueue(queue);
  window.dispatchEvent(new Event("offline-queue-change"));
};

export const queueSize = async () => {
  const queue = await readQueue();
  return queue.length;
};

export const flushQueue = async (api) => {
  const status = await getNetworkStatus();
  if (!status.connected) return { synced: 0, remaining: await queueSize() };

  const queue = await readQueue();
  const remaining = [];
  let synced = 0;

  for (const item of queue) {
    try {
      await api.request({
        method: item.method,
        url: item.url,
        data: item.data,
        params: item.params
      });
      synced += 1;
    } catch {
      remaining.push(item);
    }
  }

  await writeQueue(remaining);
  window.dispatchEvent(new Event("offline-queue-change"));
  return { synced, remaining: remaining.length };
};
