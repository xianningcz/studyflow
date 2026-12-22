import { describe, expect, it } from 'vitest';
import { completionRate, filterTasks, formatDueDate, PRIORITY_LABEL } from './tasks';
import type { Todo } from '../types';

const tasks: Todo[] = [
  {
    id: 1,
    projectId: 1,
    text: '完成项目文档',
    completed: false,
    priority: 'high',
    dueDate: '2026-12-25',
  },
  { id: 2, projectId: 1, text: '检查部署配置', completed: true, priority: 'medium', dueDate: null },
  { id: 3, projectId: 2, text: '背单词', completed: false, priority: 'low', dueDate: '2026-12-23' },
];

describe('filterTasks', () => {
  it('返回全部任务', () => {
    expect(filterTasks(tasks)).toHaveLength(3);
  });

  it('只返回未完成任务', () => {
    expect(filterTasks(tasks, { filter: 'active' }).map((task) => task.id)).toEqual([1, 3]);
  });

  it('只返回已完成任务', () => {
    expect(filterTasks(tasks, { filter: 'completed' }).map((task) => task.id)).toEqual([2]);
  });

  it('按优先级和关键字筛选', () => {
    expect(
      filterTasks(tasks, { priority: 'high', keyword: '文档' }).map((task) => task.id),
    ).toEqual([1]);
  });

  it('关键字忽略大小写与首尾空格', () => {
    expect(filterTasks(tasks, { keyword: '  部署  ' }).map((task) => task.id)).toEqual([2]);
  });
});

describe('completionRate', () => {
  it('0 条任务返回 0', () => {
    expect(completionRate(0, 0)).toBe(0);
  });

  it('四舍五入并限制在 0 到 100 之间', () => {
    expect(completionRate(1, 3)).toBe(33);
    expect(completionRate(2, 3)).toBe(67);
    expect(completionRate(4, 3)).toBe(100);
  });
});

describe('formatDueDate / PRIORITY_LABEL', () => {
  it('没有截止日期时显示提示文本', () => {
    expect(formatDueDate(null)).toBe('未设截止日期');
    expect(formatDueDate('2026-12-25')).toBe('2026-12-25');
  });

  it('优先级有中文标签', () => {
    expect(PRIORITY_LABEL.high).toBe('高');
    expect(PRIORITY_LABEL.medium).toBe('中');
    expect(PRIORITY_LABEL.low).toBe('低');
  });
});
