<template>
  <div class="h-screen w-full flex flex-col bg-gray-50 font-sans">
    
    <!-- 顶部导航条 -->
    <header class="bg-white shadow-sm px-4 py-3 flex items-center justify-center relative z-10">
      <h1 class="text-lg font-bold text-gray-800">{{ getTabTitle(currentTab) }}</h1>
    </header>

    <!-- 主体内容区域 -->
    <main class="flex-1 overflow-y-auto pb-20 p-4">
      
      <!-- ================= 1. 任务 Tab ================= -->
      <div v-if="currentTab === 'today'" class="space-y-4 relative min-h-full">
        <!-- 日期切换器 -->
        <div class="flex justify-between items-center bg-white shadow-sm p-3 rounded-xl mb-4">
          <button class="btn btn-sm btn-ghost text-primary font-bold px-2" @click="changeDate(-1)">◀ 前一天</button>
          <div class="font-bold text-gray-700 text-sm">
            {{ isToday ? '今天' : '' }} ({{ currentDate }})
          </div>
          <button class="btn btn-sm btn-ghost text-primary font-bold px-2 disabled:text-gray-300 disabled:bg-transparent" @click="changeDate(1)" :disabled="isToday">后一天 ▶</button>
        </div>

        <div class="card bg-white shadow-sm p-4">
          <h2 class="font-bold text-gray-700 mb-4 flex justify-between items-center">
            <span>任务列表</span>
            <span class="text-xs font-normal text-gray-400">共 {{ tasks.length }} 项</span>
          </h2>
          
          <div v-if="tasks.length === 0" class="text-center text-gray-400 py-10 text-sm">这天没有任务记录哦。</div>

          <div v-for="task in tasks" :key="task.id" class="flex flex-col p-3 bg-gray-50 rounded-lg border mb-3 transition-all" :class="{'opacity-60': task.completed}">
            <div class="flex items-center justify-between">
              <div class="flex items-center space-x-3 flex-1 overflow-hidden">
                <input type="checkbox" class="checkbox checkbox-primary flex-shrink-0" v-model="task.completed" @change="saveTasks"/>
                <span class="text-gray-700 font-medium transition-all flex-1 cursor-pointer truncate" :class="{'line-through text-gray-400': task.completed}" @click="openEditModal(task)">
                  {{ task.title }} <span class="text-xs opacity-50 ml-1">✏️</span>
                </span>
              </div>
              <button v-if="!task.completed" class="btn btn-sm flex-shrink-0 ml-2 text-white" :class="task.startTime ? 'btn-error' : 'btn-primary'" @click="toggleTimer(task)">
                {{ task.startTime ? '⏹ 结束' : '▶ 开始' }}
              </button>
            </div>
            <div v-if="task.duration > 0 || task.startTime" class="text-xs text-gray-500 mt-2 ml-9">
              ⏱ 已用时: {{ formatDuration(task.duration) }}
              <span v-if="task.startTime" class="text-error animate-pulse ml-2">(计时中...)</span>
            </div>
          </div>
        </div>

        <!-- 任务添加 FAB -->
        <button v-if="isToday" @click="showAddModal = true" class="btn btn-circle btn-primary fixed bottom-24 right-6 shadow-lg shadow-primary/50 text-3xl text-white font-light pb-1 z-30">
          +
        </button>
      </div>

      <!-- ================= 2. 归档 Tab ================= -->
      <div v-if="currentTab === 'archive'" class="space-y-4 min-h-full">
        
        <div v-if="knowledgeList.length === 0" class="text-center text-gray-400 mt-20">
          <div class="text-4xl mb-4">🗂️</div>
          <p class="mb-2">知识库还是空的</p>
          <p class="text-sm">点击右下角拍一张错题或单词吧！</p>
        </div>

          <!-- 知识卡片瀑布流展示 -->
          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div v-for="item in knowledgeList" :key="item.id" class="card bg-base-100 shadow-sm border border-gray-100 overflow-hidden">
              <!-- 图片类型展示 -->
              <figure v-if="item.type === 'image'" class="px-2 pt-2 bg-gray-100">
                <img :src="item.content" class="rounded-lg object-contain max-h-48 w-full cursor-pointer" @click="viewImage(item.content)" />
              </figure>
              <!-- 文本类型展示 -->
            <div v-if="item.type === 'text'" class="px-4 pt-4 text-gray-700 font-medium whitespace-pre-wrap">
              {{ item.content }}
            </div>
            
            <div class="card-body p-3">
              <div class="flex flex-wrap gap-1 mb-2">
                <div v-for="tag in item.tags" :key="tag" class="badge badge-primary badge-outline badge-sm">{{ tag }}</div>
              </div>
              <div class="text-[10px] text-gray-400 flex justify-between items-center">
                <span>{{ new Date(item.createdAt).toLocaleDateString() }}</span>
                <div>
                  <span class="text-primary cursor-pointer mr-3" @click="openEditKnowledge(item)">编辑</span>
                  <span class="text-error cursor-pointer" @click="deleteKnowledge(item.id)">删除</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- 归档添加 FAB -->
        <button @click="showArchiveModal = true" class="btn btn-circle btn-primary fixed bottom-24 right-6 shadow-lg shadow-primary/50 text-3xl text-white font-light pb-1 z-30">
          +
        </button>
      </div>

      <!-- ================= 3. 复习 Tab ================= -->
      <div v-if="currentTab === 'review'" class="space-y-4 min-h-full flex flex-col items-center pt-2">
        
        <!-- 顶部：手动发起复习控制台 -->
        <div class="w-full max-w-sm card bg-white shadow-sm border border-gray-100 p-4 mb-2">
          <h3 class="font-bold text-gray-700 text-sm mb-3">🎯 发起专项复习</h3>
          
          <!-- 标签筛选区 -->
          <div class="flex flex-wrap gap-2 mb-3">
            <button 
              v-for="tag in predefinedTags" :key="tag"
              class="badge cursor-pointer transition-colors"
              :class="selectedReviewTags.includes(tag) ? 'badge-primary' : 'badge-outline text-gray-400'"
              @click="toggleReviewTag(tag)"
            >
              {{ tag }}
            </button>
          </div>
          
          <div class="flex items-center justify-between">
            <span class="text-xs text-gray-500">
              匹配到 <strong class="text-blue-600 font-black">{{ filteredKnowledgeCount }}</strong> 张卡片
            </span>
            <button 
              class="btn btn-sm bg-blue-600 hover:bg-blue-700 border-none text-white font-bold" 
              :disabled="filteredKnowledgeCount === 0"
              @click="startCustomReview"
            >
              一键加入复习
            </button>
          </div>
        </div>

        <div class="divider w-full max-w-sm m-0">开始复习</div>

        <!-- 没有需要复习的卡片时 -->
        <div v-if="!currentReviewItem" class="text-center text-gray-400 mt-6">
          <div class="text-5xl mb-4">🎉</div>
          <h2 class="text-xl font-bold text-gray-600 mb-2">太棒了！</h2>
          <p class="text-sm">当前复习队列已清空</p>
          <p class="text-xs mt-2 opacity-70">在上方选择标签可以发起新的复习</p>
        </div>

        <!-- 闪卡展示区域 -->
        <div v-else class="w-full max-w-sm card bg-white shadow-xl border border-gray-100 overflow-hidden">
          
          <!-- 卡片上方：进度条/计数 -->
          <div class="bg-gray-50 px-4 py-2 text-xs text-gray-400 flex justify-between border-b border-gray-100">
            <span>待复习: {{ reviewQueue.length }}张</span>
            <span>历史打卡: {{ currentReviewItem.reviewCount || 0 }}次</span>
          </div>

          <!-- 图片卡片 -->
          <figure v-if="currentReviewItem.type === 'image'" class="bg-gray-100 p-2 min-h-[200px] flex items-center justify-center">
            <img :src="currentReviewItem.content" class="rounded-lg object-contain w-full max-h-80 cursor-pointer" @click="viewImage(currentReviewItem.content)" />
          </figure>
          
          <!-- 文字卡片 -->
          <div v-if="currentReviewItem.type === 'text'" class="px-6 py-12 text-gray-800 text-xl font-medium whitespace-pre-wrap text-center min-h-[200px] flex items-center justify-center">
            {{ currentReviewItem.content }}
          </div>
          
          <div class="card-body p-5 text-center">
            <!-- 标签展示 -->
            <div class="flex justify-center flex-wrap gap-1 mb-6">
              <div v-for="tag in currentReviewItem.tags" :key="tag" class="badge badge-primary badge-outline">{{ tag }}</div>
            </div>
            
            <!-- 操作按钮 -->
            <div class="flex gap-4 w-full">
              <button class="btn flex-1 bg-red-500 hover:bg-red-600 border-none text-white font-bold" @click="submitReview(currentReviewItem, 'failed')">
                🙄 忘记了
              </button>
              <button class="btn flex-1 bg-green-500 hover:bg-green-600 border-none text-white font-bold" @click="submitReview(currentReviewItem, 'success')">
                😎 掌握了
              </button>
            </div>
          </div>
        </div>
        
      </div>

      <!-- ================= 4. 设置 Tab ================= -->
      <div v-if="currentTab === 'settings'" class="space-y-6 min-h-full">
        <div class="card bg-white shadow-sm p-5 border border-gray-100">
          <h2 class="text-lg font-bold mb-4 flex items-center"><span class="mr-2">⚙️</span> 云端同步配置</h2>
          <p class="text-sm text-gray-500 mb-4">填写你的 GitHub 细粒度 Token 实现多设备数据同步。</p>
          
          <div class="form-control w-full mb-3">
            <label class="label"><span class="label-text font-medium text-gray-600">Token (PAT)</span></label>
            <input type="password" v-model="config.token" placeholder="github_pat_xxxx..." class="input input-bordered w-full bg-gray-50" />
          </div>
          
          <div class="flex gap-3 mb-6">
            <div class="form-control w-full">
              <label class="label"><span class="label-text font-medium text-gray-600">Owner (用户名)</span></label>
              <input type="text" v-model="config.owner" placeholder="your-name" class="input input-bordered w-full bg-gray-50" />
            </div>
            <div class="form-control w-full">
              <label class="label"><span class="label-text font-medium text-gray-600">Repo (仓库名)</span></label>
              <input type="text" v-model="config.repo" placeholder="study-data" class="input input-bordered w-full bg-gray-50" />
            </div>
          </div>

          <div class="divider w-full m-0 mb-4">数据同步操作</div>
          
          <p class="text-xs text-gray-400 mb-4 text-center">
            提示：在旧手机点击“备份”，在新手机点击“恢复”
          </p>

          <div class="flex flex-col gap-3">
            <button @click="doPush" class="btn bg-blue-600 hover:bg-blue-700 border-none text-white font-bold w-full" :disabled="isSyncing">
              ⬆️ 备份到云端 (Push)
            </button>
            <button @click="doPull" class="btn bg-emerald-600 hover:bg-emerald-700 border-none text-white font-bold w-full" :disabled="isSyncing">
              ⬇️ 从云端恢复 (Pull)
            </button>
          </div>
          
          <div v-if="syncMessage" class="mt-4 p-3 bg-gray-50 rounded text-sm text-center font-bold" :class="syncMessage.includes('❌') ? 'text-red-600' : 'text-blue-600'">
            {{ syncMessage }}
          </div>
        </div>
      </div>
    </main>

    <!-- 底部导航 -->
    <nav class="fixed bottom-0 w-full bg-white border-t border-gray-200 pb-safe z-40">
      <div class="flex justify-around items-center h-16">
        <button @click="currentTab = 'today'" class="flex flex-col items-center justify-center w-full h-full" :class="currentTab === 'today' ? 'text-primary' : 'text-gray-400'">
          <span class="text-2xl mb-1">📅</span>
          <span class="text-[10px] font-medium">任务</span>
        </button>
        <button @click="currentTab = 'archive'" class="flex flex-col items-center justify-center w-full h-full" :class="currentTab === 'archive' ? 'text-primary' : 'text-gray-400'">
          <span class="text-2xl mb-1">🗂️</span>
          <span class="text-[10px] font-medium">归档</span>
        </button>
        <button @click="currentTab = 'review'" class="flex flex-col items-center justify-center w-full h-full" :class="currentTab === 'review' ? 'text-primary' : 'text-gray-400'">
          <span class="text-2xl mb-1">🧠</span>
          <span class="text-[10px] font-medium">复习</span>
        </button>
        <button @click="currentTab = 'settings'" class="flex flex-col items-center justify-center w-full h-full" :class="currentTab === 'settings' ? 'text-primary' : 'text-gray-400'">
          <span class="text-2xl mb-1">⚙️</span>
          <span class="text-[10px] font-medium">设置</span>
        </button>
      </div>
    </nav>

    <!-- ================= 弹窗区域 ================= -->

    <!-- 任务添加弹窗 -->
    <dialog class="modal" :class="{'modal-open': showAddModal}">
      <div class="modal-box bg-white">
        <h3 class="font-bold text-lg mb-4">添加新任务</h3>
        <input type="text" v-model="newTaskTitle" placeholder="例如: 英语阅读20分钟" class="input input-bordered w-full" @keyup.enter="addTask" />
        <div class="modal-action">
          <button class="btn btn-ghost text-gray-600 font-bold" @click="showAddModal = false">取消</button>
          <button class="btn btn-primary text-white font-bold" @click="addTask">添加</button>
        </div>
      </div>
      <div class="modal-backdrop bg-black/30 fixed inset-0 z-[-1]" @click="showAddModal = false"></div>
    </dialog>

    <!-- 任务编辑弹窗 -->
    <dialog class="modal" :class="{'modal-open': showEditModal}">
      <div class="modal-box bg-white">
        <h3 class="font-bold text-lg mb-4">编辑任务</h3>
        <input type="text" v-model="editingTaskTitle" class="input input-bordered w-full mb-6" @keyup.enter="saveEdit" />
        <div class="flex justify-between items-center">
          <button class="btn btn-error text-white font-bold btn-sm" @click="deleteTask">删除</button>
          <div class="space-x-2">
            <button class="btn btn-ghost btn-sm text-gray-600" @click="showEditModal = false">取消</button>
            <button class="btn btn-primary text-white font-bold btn-sm" @click="saveEdit">保存</button>
          </div>
        </div>
      </div>
      <div class="modal-backdrop bg-black/30 fixed inset-0 z-[-1]" @click="showEditModal = false"></div>
    </dialog>

    <!-- 知识归档添加/编辑弹窗 -->
    <dialog class="modal" :class="{'modal-open': showArchiveModal}">
      <div class="modal-box bg-white">
        <h3 class="font-bold text-lg mb-4">{{ newKnowledge.id ? '编辑知识卡片' : '存入知识库' }}</h3>
        
        <!-- 类型切换 -->
        <div class="tabs tabs-boxed mb-4 w-full flex">
          <a class="tab flex-1" :class="{'tab-active bg-secondary text-white': newKnowledge.type === 'image'}" @click="newKnowledge.type = 'image'">📷 拍照片</a>
          <a class="tab flex-1" :class="{'tab-active bg-secondary text-white': newKnowledge.type === 'text'}" @click="newKnowledge.type = 'text'">📝 写文字</a>
        </div>

        <!-- 图片上传区 -->
        <div v-if="newKnowledge.type === 'image'" class="mb-4">
          <div v-if="newKnowledge.content" class="relative">
            <img :src="newKnowledge.content" class="w-full max-h-48 object-contain bg-gray-100 rounded-lg border cursor-pointer" @click="viewImage(newKnowledge.content)" />
            <button @click="newKnowledge.content = ''" class="btn btn-xs btn-circle btn-error absolute top-2 right-2 text-white">✕</button>
          </div>
          <div v-else class="flex items-center justify-center w-full">
            <label class="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed rounded-lg cursor-pointer bg-gray-50 border-gray-300 hover:bg-gray-100">
              <div class="flex flex-col items-center justify-center pt-5 pb-6">
                <span class="text-3xl mb-2">📸</span>
                <p class="text-sm text-gray-500">点击拍照或选图</p>
              </div>
              <input type="file" accept="image/*" class="hidden" @change="handleImageUpload" />
            </label>
          </div>
          <div v-if="isCompressing" class="text-xs text-secondary mt-2 text-center animate-pulse">正在极限压缩图片...请稍候</div>
        </div>

        <!-- 文字输入区 -->
        <div v-if="newKnowledge.type === 'text'" class="mb-4">
          <textarea v-model="newKnowledge.content" class="textarea textarea-bordered w-full" rows="3" placeholder="例如: Apple - 苹果 (名词)"></textarea>
        </div>

        <!-- 快捷标签区 -->
        <div class="mb-4">
          <label class="text-sm text-gray-500 font-bold mb-2 block">快捷标签</label>
          <div class="flex flex-wrap gap-2">
            <button 
              v-for="tag in predefinedTags" :key="tag"
              class="badge badge-lg cursor-pointer transition-colors"
              :class="newKnowledge.tags.includes(tag) ? 'badge-secondary text-white' : 'badge-outline text-gray-500'"
              @click="toggleTag(tag)"
            >
              {{ tag }}
            </button>
          </div>
        </div>

        <div class="modal-action mt-6">
          <button class="btn btn-ghost text-gray-600 font-bold" @click="closeArchiveModal" :disabled="isCompressing">取消</button>
          <button class="btn btn-primary text-white font-bold" @click="saveKnowledge" :disabled="!newKnowledge.content || newKnowledge.tags.length === 0 || isCompressing">
            {{ newKnowledge.id ? '保存修改' : '保存归档' }}
          </button>
        </div>
      </div>
      <div class="modal-backdrop bg-black/30 fixed inset-0 z-[-1]" @click="closeArchiveModal"></div>
    </dialog>

    <!-- 全屏图片查看器 -->
    <div v-if="fullscreenImage" class="fixed inset-0 z-[100] bg-black flex flex-col items-center justify-center transition-opacity">
      <!-- 顶部操作栏，绝对定位且不受缩放影响 -->
      <div class="absolute top-0 left-0 w-full h-16 bg-gradient-to-b from-black/60 to-transparent flex justify-end items-center px-4 z-[110]">
        <button class="btn btn-circle btn-sm btn-ghost text-white text-2xl bg-black/40 hover:bg-black/80 border-none" @click="closeFullscreen">✕</button>
      </div>
      <!-- 图片容器，允许手势缩放 -->
      <div class="w-full h-full overflow-auto flex items-center justify-center p-2" @click.self="closeFullscreen">
        <img :src="fullscreenImage" class="max-w-none max-h-full object-contain" style="min-width: 100%;" />
      </div>
    </div>

  </div>
</template>

<script setup>
import { ref, onMounted, computed, watch } from 'vue';
import { getTodayDateString, getTasksByDate, saveTasksByDate, getKnowledgeList, saveKnowledgeList, exportAllData, importAllData } from './utils/db.js';
import imageCompression from 'browser-image-compression';

// --- 全局状态 ---
const currentTab = ref('today');
const fullscreenImage = ref(null);

const getTabTitle = (tab) => {
  const map = { today: '任务管理', archive: '知识归档', review: '智能复习', settings: '应用设置' };
  return map[tab];
};

const viewImage = (base64Str) => {
  fullscreenImage.value = base64Str;
  // 动态修改 meta 标签，允许手机双指缩放
  const meta = document.querySelector('meta[name="viewport"]');
  if (meta) meta.content = 'width=device-width, initial-scale=1.0, maximum-scale=5.0, user-scalable=yes, viewport-fit=cover';
};

const closeFullscreen = () => {
  fullscreenImage.value = null;
  // 关闭大图时，重新锁死缩放，恢复原生 App 般的手感
  const meta = document.querySelector('meta[name="viewport"]');
  if (meta) meta.content = 'width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover';
};

// =====================================
// 1. 任务管理逻辑
// =====================================
const todayStr = getTodayDateString();
const currentDate = ref(todayStr);
const isToday = computed(() => currentDate.value === todayStr);

const tasks = ref([]);
const showAddModal = ref(false);
const newTaskTitle = ref('');
const showEditModal = ref(false);
const editingTask = ref(null);
const editingTaskTitle = ref('');

const loadTasks = async () => { tasks.value = await getTasksByDate(currentDate.value); };
const saveTasks = async () => { await saveTasksByDate(currentDate.value, tasks.value); };
const changeDate = async (offset) => {
  const dObj = new Date(currentDate.value); dObj.setDate(dObj.getDate() + offset);
  const y = dObj.getFullYear(), m = String(dObj.getMonth()+1).padStart(2,'0'), d = String(dObj.getDate()).padStart(2,'0');
  currentDate.value = `${y}-${m}-${d}`; await loadTasks();
};

const addTask = async () => {
  if (!newTaskTitle.value.trim()) return;
  tasks.value.push({ id: Date.now().toString(), title: newTaskTitle.value.trim(), completed: false, startTime: null, duration: 0 });
  newTaskTitle.value = ''; showAddModal.value = false; await saveTasks(); 
};
const openEditModal = (task) => { editingTask.value = task; editingTaskTitle.value = task.title; showEditModal.value = true; };
const saveEdit = async () => { if (editingTask.value && editingTaskTitle.value.trim()) { editingTask.value.title = editingTaskTitle.value.trim(); await saveTasks(); } showEditModal.value = false; };
const deleteTask = async () => { if (editingTask.value) { tasks.value = tasks.value.filter(t => t.id !== editingTask.value.id); await saveTasks(); } showEditModal.value = false; };
const toggleTimer = async (task) => {
  if (!task.startTime) task.startTime = Date.now();
  else { task.duration += Math.floor((Date.now() - task.startTime) / 1000); task.startTime = null; }
  await saveTasks(); 
};
const formatDuration = (secs) => {
  if (secs < 60) return `${secs} 秒`;
  return `${Math.floor(secs/60)} 分 ${secs%60>0 ? (secs%60)+' 秒':''}`;
};

// =====================================
// 2. 知识归档逻辑 (图片极限压缩与编辑)
// =====================================
const knowledgeList = ref([]);
const showArchiveModal = ref(false);
const isCompressing = ref(false);

const predefinedTags = ['语文', '数学', '英语', '错题', '生字', '单词', '重点'];

const newKnowledge = ref({
  id: null,
  type: 'image',
  content: '',   
  tags: []
});

const loadKnowledge = async () => {
  knowledgeList.value = await getKnowledgeList();
  knowledgeList.value.sort((a, b) => b.createdAt - a.createdAt);
};

const handleImageUpload = async (event) => {
  const file = event.target.files[0];
  if (!file) return;

  isCompressing.value = true;
  try {
    const options = { maxSizeMB: 0.15, maxWidthOrHeight: 1024, useWebWorker: true, initialQuality: 0.7 };
    const compressedFile = await imageCompression(file, options);
    
    const reader = new FileReader();
    reader.readAsDataURL(compressedFile);
    reader.onloadend = () => {
      newKnowledge.value.content = reader.result;
      isCompressing.value = false;
    };
  } catch (error) {
    console.error("图片压缩失败:", error);
    alert("图片处理失败，请重试");
    isCompressing.value = false;
  }
};

const toggleTag = (tag) => {
  const idx = newKnowledge.value.tags.indexOf(tag);
  if (idx > -1) newKnowledge.value.tags.splice(idx, 1);
  else newKnowledge.value.tags.push(tag);
};

const openEditKnowledge = (item) => {
  // 深拷贝，避免在弹窗里修改时直接影响外面的列表
  newKnowledge.value = {
    id: item.id,
    type: item.type,
    content: item.content,
    tags: [...item.tags]
  };
  showArchiveModal.value = true;
};

const saveKnowledge = async () => {
  if (!newKnowledge.value.content || newKnowledge.value.tags.length === 0) return;

  if (newKnowledge.value.id) {
    // 编辑模式：找到对应的元素并替换
    const index = knowledgeList.value.findIndex(k => k.id === newKnowledge.value.id);
    if (index !== -1) {
      knowledgeList.value[index] = {
        ...knowledgeList.value[index],
        type: newKnowledge.value.type,
        content: newKnowledge.value.content,
        tags: [...newKnowledge.value.tags]
      };
    }
  } else {
    // 新增模式
    knowledgeList.value.unshift({
      id: 'k_' + Date.now().toString(),
      type: newKnowledge.value.type,
      content: newKnowledge.value.content,
      tags: [...newKnowledge.value.tags],
      createdAt: Date.now(),
      status: 'learning',
      reviewCount: 0,
      logs: []
    });
  }

  await saveKnowledgeList(knowledgeList.value);
  closeArchiveModal();
};

const deleteKnowledge = async (id) => {
  if (confirm('确定要删除这条知识卡片吗？')) {
    knowledgeList.value = knowledgeList.value.filter(k => k.id !== id);
    await saveKnowledgeList(knowledgeList.value);
  }
};

const closeArchiveModal = () => {
  showArchiveModal.value = false;
  newKnowledge.value = { id: null, type: 'image', content: '', tags: [] };
};

// =====================================
// 3. 智能复习逻辑 (Review)
// =====================================

// --- 手动发起专项复习 ---
const selectedReviewTags = ref([]);

// 切换选中的标签
const toggleReviewTag = (tag) => {
  const idx = selectedReviewTags.value.indexOf(tag);
  if (idx > -1) selectedReviewTags.value.splice(idx, 1);
  else selectedReviewTags.value.push(tag);
};

// 计算有多少张卡片符合当前选中的标签 (包含关系，只要命中一个标签就全算)
const filteredKnowledgeCount = computed(() => {
  if (selectedReviewTags.value.length === 0) return 0;
  return knowledgeList.value.filter(k => 
    k.tags.some(tag => selectedReviewTags.value.includes(tag))
  ).length;
});

// 一键强制加入复习队列 (即使它以前被标记为 'mastered' 或今天已经复习过了)
const startCustomReview = async () => {
  if (selectedReviewTags.value.length === 0) return;
  
  knowledgeList.value.forEach(k => {
    // 如果该卡片命中选中的标签
    if (k.tags.some(tag => selectedReviewTags.value.includes(tag))) {
      k.status = 'learning'; // 强制改回学习状态
      k.lastReviewDate = null; // 清空最后复习日期，这样今天就能重新看
    }
  });

  await saveKnowledgeList(knowledgeList.value);
  // 清空筛选器
  selectedReviewTags.value = [];
};

// --- 自动抽卡逻辑 ---
// 计算当前队列中需要复习的卡片 (防沉迷：今天看过的不再出)
const reviewQueue = computed(() => {
  return knowledgeList.value.filter(k => 
    k.status === 'learning' && k.lastReviewDate !== todayStr
  );
});

// 当前正在复习的卡片
const currentReviewItem = computed(() => {
  return reviewQueue.value.length > 0 ? reviewQueue.value[0] : null;
});

// 提交复习结果
const submitReview = async (item, result) => {
  item.reviewCount = (item.reviewCount || 0) + 1;
  item.lastReviewDate = todayStr;
  
  if (!item.logs) item.logs = [];
  item.logs.push({ date: todayStr, action: 'review', result: result });

  // '掌握了'直接移出复习队列
  if (result === 'success') {
    item.status = 'mastered';
  }

  await saveKnowledgeList(knowledgeList.value);
};

// =====================================
// 初始化
// =====================================
onMounted(async () => {
  await loadTasks();
  await loadKnowledge();
});

// =====================================
// 4. 设置与数据同步 (GitHub API)
// =====================================
const savedConfig = JSON.parse(localStorage.getItem('github_config') || '{}');
const config = ref({ 
  token: savedConfig.token || '', 
  owner: savedConfig.owner || '', 
  repo: savedConfig.repo || '' 
});

// 监听配置变化，自动保存到 localStorage
watch(config, (newVal) => {
  localStorage.setItem('github_config', JSON.stringify(newVal));
}, { deep: true });

const isSyncing = ref(false);
const syncMessage = ref('');

const getStorage = () => {
  if (!config.value.token || !config.value.owner || !config.value.repo) {
    alert("请先把 Token、Owner 和 Repo 填写完整哦！"); 
    return null;
  }
  return new GitHubStorage(config.value.token, config.value.owner, config.value.repo);
};

// 备份(Push)：将本地所有数据打包成 JSON 上传到 GitHub
const doPush = async () => {
  const s = getStorage(); 
  if (!s) return;
  
  isSyncing.value = true;
  syncMessage.value = '正在打包本地数据...';
  
  try {
    const exportData = await exportAllData();
    if (!exportData) throw new Error("读取本地数据失败");
    
    const jsonStr = JSON.stringify(exportData);
    syncMessage.value = '正在上传到 GitHub...';
    
    // 尝试获取旧文件的 SHA 值（如果是更新必须带上）
    let sha = null;
    try {
      const exist = await s.getFile('study_backup.json');
      if (exist) sha = exist.sha;
    } catch(e) {
      // 404 文件不存在属于正常情况（第一次备份）
    }

    await s.saveFile('study_backup.json', jsonStr, 'Auto backup from mobile', sha);
    syncMessage.value = '✅ 备份成功！时间：' + new Date().toLocaleTimeString();
  } catch (err) {
    syncMessage.value = `❌ 备份失败: ${err.message}`;
  } finally {
    isSyncing.value = false;
  }
};

// 恢复(Pull)：从 GitHub 下载 JSON 并覆盖本地数据
const doPull = async () => {
  const s = getStorage(); 
  if (!s) return;
  
  if (!confirm('⚠️ 从云端恢复将覆盖本机目前的所有数据，确定继续吗？')) return;

  isSyncing.value = true;
  syncMessage.value = '正在从云端下载数据...';
  
  try {
    const result = await s.getFile('study_backup.json');
    if (result) {
      syncMessage.value = '正在覆盖本机数据...';
      const importDataObj = JSON.parse(result.content);
      const success = await importAllData(importDataObj);
      
      if (success) {
        // 刷新当前的界面数据
        await loadTasks();
        await loadKnowledge();
        syncMessage.value = '✅ 恢复成功！本地数据已更新。';
      } else {
        throw new Error("写入本地数据库失败");
      }
    } else {
      syncMessage.value = '⚠️ 云端没有找到备份文件 (study_backup.json)';
    }
  } catch (err) {
    syncMessage.value = `❌ 恢复失败: ${err.message}`;
  } finally {
    isSyncing.value = false;
  }
};
</script>

<style>
.pb-safe { padding-bottom: env(safe-area-inset-bottom); }
</style>