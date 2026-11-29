import assert from 'node:assert/strict';
import test from 'node:test';
import {
  SKU_MASTER_STORAGE_KEY,
  SKU_PROGRESS_STORAGE_KEY,
  SKK_MASTER_STORAGE_KEY,
  SKK_PROGRESS_STORAGE_KEY,
  GARUDA_MASTER_STORAGE_KEY,
  GARUDA_PROGRESS_STORAGE_KEY,
  isSkuMasterList,
  isSkuProgressMap,
  isRequirementList,
  isRequirementProgressMap,
  readLocalData,
  writeLocalData,
} from '../src/utils/skuStorage.js';

function withStorage(storage, run) {
  const previousWindow = globalThis.window;
  globalThis.window = { localStorage: storage };
  try {
    run();
  } finally {
    if (previousWindow) globalThis.window = previousWindow;
    else delete globalThis.window;
  }
}

function createStorage() {
  const values = new Map();
  return {
    getItem: key => values.has(key) ? values.get(key) : null,
    setItem: (key, value) => values.set(key, value),
  };
}

test('SKU master records survive a localStorage read after write', () => {
  withStorage(createStorage(), () => {
    const records = [{
      id: 'sku-1',
      group: 'Penegak',
      tier: 'Bantara',
      category: 'Uji',
      number: '1',
      text: 'Isi uji',
    }];

    assert.equal(writeLocalData(SKU_MASTER_STORAGE_KEY, records).ok, true);
    assert.deepEqual(readLocalData(SKU_MASTER_STORAGE_KEY, [], isSkuMasterList).value, records);
  });
});

test('SKU progress remains isolated by member and separate from master records', () => {
  withStorage(createStorage(), () => {
    const progress = {
      10: { 'sku-1': { status: 'Tercapai' } },
      20: { 'sku-1': { status: 'Sedang diproses' } },
    };

    assert.equal(writeLocalData(SKU_PROGRESS_STORAGE_KEY, progress).ok, true);
    const stored = readLocalData(SKU_PROGRESS_STORAGE_KEY, {}, isSkuProgressMap).value;
    assert.equal(stored[10]['sku-1'].status, 'Tercapai');
    assert.equal(stored[20]['sku-1'].status, 'Sedang diproses');
    assert.equal(readLocalData(SKU_MASTER_STORAGE_KEY, [], isSkuMasterList).value.length, 0);
  });
});

test('SKK and Garuda master data and member progress remain isolated by document type', () => {
  withStorage(createStorage(), () => {
    const skk = [{ id: 'skk-1', category: 'Contoh', number: '1', text: 'Contoh SKK' }];
    const garuda = [{ id: 'garuda-1', category: 'Contoh', number: '1', text: 'Contoh Garuda' }];
    const skkProgress = { 10: { 'skk-1': { status: 'Tercapai' } } };
    const garudaProgress = { 10: { 'garuda-1': { status: 'Sedang diproses' } } };

    assert.equal(writeLocalData(SKK_MASTER_STORAGE_KEY, skk).ok, true);
    assert.equal(writeLocalData(GARUDA_MASTER_STORAGE_KEY, garuda).ok, true);
    assert.equal(writeLocalData(SKK_PROGRESS_STORAGE_KEY, skkProgress).ok, true);
    assert.equal(writeLocalData(GARUDA_PROGRESS_STORAGE_KEY, garudaProgress).ok, true);
    assert.deepEqual(readLocalData(SKK_MASTER_STORAGE_KEY, [], isRequirementList).value, skk);
    assert.deepEqual(readLocalData(GARUDA_MASTER_STORAGE_KEY, [], isRequirementList).value, garuda);
    assert.deepEqual(readLocalData(SKK_PROGRESS_STORAGE_KEY, {}, isRequirementProgressMap).value, skkProgress);
    assert.deepEqual(readLocalData(GARUDA_PROGRESS_STORAGE_KEY, {}, isRequirementProgressMap).value, garudaProgress);
  });
});

test('invalid localStorage data is surfaced instead of silently accepted', () => {
  const storage = createStorage();
  storage.setItem(SKU_MASTER_STORAGE_KEY, '{bad json');
  withStorage(storage, () => {
    const result = readLocalData(SKU_MASTER_STORAGE_KEY, [], isSkuMasterList);
    assert.deepEqual(result.value, []);
    assert.match(result.error, /tidak dapat dibaca/);
  });
});
