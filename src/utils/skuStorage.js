import { SKU_PROGRESS_STATUSES, SKU_TIERS } from '../data/skuData.js';

export const SKU_MASTER_STORAGE_KEY = 'pramuka.sku.master.v1';
export const SKU_PROGRESS_STORAGE_KEY = 'pramuka.sku.progress.v1';
export const SKK_MASTER_STORAGE_KEY = 'pramuka.skk.master.v1';
export const SKK_PROGRESS_STORAGE_KEY = 'pramuka.skk.progress.v1';
export const GARUDA_MASTER_STORAGE_KEY = 'pramuka.garuda.master.v1';
export const GARUDA_PROGRESS_STORAGE_KEY = 'pramuka.garuda.progress.v1';

export function readLocalData(key, fallback, validate) {
  try {
    const raw = window.localStorage.getItem(key);
    if (raw === null) return { value: fallback, error: '' };

    const value = JSON.parse(raw);
    if (!validate(value)) {
      return {
        value: fallback,
        error: 'Format data persyaratan di browser tidak valid. Data contoh ditampilkan sampai disimpan kembali.',
      };
    }
    return { value, error: '' };
  } catch (error) {
    return {
      value: fallback,
      error: `Data persyaratan tidak dapat dibaca dari browser: ${error.message}`,
    };
  }
}

export function writeLocalData(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return { ok: true, error: '' };
  } catch (error) {
    return {
      ok: false,
      error: `Data persyaratan tidak dapat disimpan di browser: ${error.message}`,
    };
  }
}

export function isSkuMasterList(value) {
  return Array.isArray(value) && value.every(item =>
    item && typeof item.id === 'string' &&
    item.group === 'Penegak' &&
    SKU_TIERS.includes(item.tier) &&
    typeof item.category === 'string' &&
    typeof item.number === 'string' &&
    typeof item.text === 'string'
  );
}

export function isSkuProgressMap(value) {
  return isRequirementProgressMap(value);
}

export function isRequirementList(value) {
  return Array.isArray(value) && value.every(item =>
    item && typeof item.id === 'string' &&
    typeof item.category === 'string' &&
    typeof item.number === 'string' &&
    typeof item.text === 'string' &&
    (item.demo === undefined || typeof item.demo === 'boolean')
  );
}

export function isRequirementProgressMap(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  return Object.values(value).every(memberProgress =>
    memberProgress && typeof memberProgress === 'object' && !Array.isArray(memberProgress) &&
    Object.values(memberProgress).every(progress =>
      progress && typeof progress === 'object' &&
      SKU_PROGRESS_STATUSES.includes(progress.status) &&
      (progress.note === undefined || typeof progress.note === 'string')
    )
  );
}
