const DB_NAME = 'fintrack_media_library';
const STORE_NAME = 'content';
let databasePromise;

function openDatabase() {
  if (!databasePromise) {
    databasePromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, 1);
      request.onupgradeneeded = () => {
        const store = request.result.createObjectStore(STORE_NAME, { keyPath: 'id' });
        store.createIndex('ownerId', 'ownerId');
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => {
        databasePromise = null;
        reject(request.error || new Error('Unable to open the VJKDTube library.'));
      };
      request.onblocked = () => {
        databasePromise = null;
        reject(new Error('The VJKDTube library is blocked by another open tab.'));
      };
    });
  }
  return databasePromise;
}

export async function listLibraryContent(ownerId) {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const request = db.transaction(STORE_NAME, 'readonly')
      .objectStore(STORE_NAME).index('ownerId').getAll(ownerId);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('Unable to load VJKDTube content.'));
  });
}

export async function saveLibraryContent(content) {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, 'readwrite');
    transaction.objectStore(STORE_NAME).put(content);
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error || new Error('Unable to save VJKDTube content.'));
    transaction.onabort = () => reject(transaction.error || new Error('Saving VJKDTube content was interrupted.'));
  });
}

export async function deleteLibraryContent(id) {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, 'readwrite');
    transaction.objectStore(STORE_NAME).delete(id);
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error || new Error('Unable to delete VJKDTube content.'));
    transaction.onabort = () => reject(transaction.error || new Error('Deleting VJKDTube content was interrupted.'));
  });
}
