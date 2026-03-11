// public/autoSaveWorker.js (temporarily place in /public for easier test)
self.onmessage = function (event) {
    console.log('Worker got message:', event.data);
    self.postMessage({ status: 'success', received: event.data });
  };
  