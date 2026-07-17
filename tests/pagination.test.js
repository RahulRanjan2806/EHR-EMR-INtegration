import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parsePagination, paginatedResponse } from '../src/shared/utils/pagination.js';

test('parsePagination applies defaults when nothing is passed', () => {
  const { page, pageSize, limit, offset } = parsePagination({});
  assert.equal(page, 1);
  assert.equal(pageSize, 20);
  assert.equal(limit, 20);
  assert.equal(offset, 0);
});

test('parsePagination computes offset from page and pageSize', () => {
  const { offset, limit } = parsePagination({ page: '3', pageSize: '10' });
  assert.equal(limit, 10);
  assert.equal(offset, 20);
});

test('parsePagination falls back to defaults on invalid input', () => {
  assert.equal(parsePagination({ page: '-1' }).page, 1);
  assert.equal(parsePagination({ page: '0' }).page, 1);
  assert.equal(parsePagination({ page: 'abc' }).page, 1);
  assert.equal(parsePagination({ pageSize: '0' }).pageSize, 20);
  assert.equal(parsePagination({ pageSize: 'abc' }).pageSize, 20);
});

test('parsePagination caps pageSize at maxPageSize', () => {
  assert.equal(parsePagination({ pageSize: '500' }).pageSize, 100);
  assert.equal(parsePagination({ pageSize: '500' }, { maxPageSize: 50 }).pageSize, 50);
});

test('paginatedResponse shapes data with computed totalPages', () => {
  const result = paginatedResponse({ data: [1, 2], total: 45, page: 2, pageSize: 20 });
  assert.deepEqual(result, {
    data: [1, 2],
    pagination: { page: 2, pageSize: 20, total: 45, totalPages: 3 },
  });
});

test('paginatedResponse handles zero results', () => {
  const result = paginatedResponse({ data: [], total: 0, page: 1, pageSize: 20 });
  assert.equal(result.pagination.totalPages, 0);
});
