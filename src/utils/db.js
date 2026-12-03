import localforage from 'localforage';

// 配置我们的本地数据库
localforage.config({
  name: 'StudyTrackerDB',
  storeName: 'tasks_store' 
});

// ==========================================
// 任务管理模块 (Task)
// ==========================================

export function getTodayDateString() {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const day = String(today.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export async function getTasksByDate(dateStr) {
  try {
    const tasks = await localforage.getItem(`tasks_${dateStr}`);
    return tasks || [];
  } catch (err) {
    console.error('读取任务失败', err);
    return [];
  }
}

export async function saveTasksByDate(dateStr, tasks) {
  try {
    const rawData = JSON.parse(JSON.stringify(tasks));
    await localforage.setItem(`tasks_${dateStr}`, rawData);
  } catch (err) {
    console.error('保存任务失败', err);
  }
}

// ==========================================
// 知识归档模块 (Knowledge Archive)
// ==========================================

// 读取所有知识点
export async function getKnowledgeList() {
  try {
    const list = await localforage.getItem('knowledge_list');
    return list || [];
  } catch (err) {
    console.error('读取知识库失败', err);
    return [];
  }
}

// 保存知识点列表
export async function saveKnowledgeList(list) {
  try {
    const rawData = JSON.parse(JSON.stringify(list));
    await localforage.setItem('knowledge_list', rawData);
  } catch (err) {
    console.error('保存知识库失败', err);
  }
}

// ==========================================
// 数据同步模块 (Sync)
// ==========================================

// 导出所有数据为 JSON 对象
export async function exportAllData() {
  try {
    const keys = await localforage.keys();
    const data = {};
    for (const key of keys) {
      data[key] = await localforage.getItem(key);
    }
    return data;
  } catch (err) {
    console.error('导出数据失败', err);
    return null;
  }
}

// 将 JSON 对象全量导入并覆盖本地数据
export async function importAllData(dataObj) {
  try {
    for (const key in dataObj) {
      await localforage.setItem(key, dataObj[key]);
    }
    return true;
  } catch (err) {
    console.error('导入数据失败', err);
    return false;
  }
}
