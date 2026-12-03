import { Octokit } from 'octokit';

// 这个类用来封装对 GitHub 的所有读写操作
export class GitHubStorage {
  constructor(token, owner, repo) {
    this.octokit = new Octokit({ auth: token });
    this.owner = owner;
    this.repo = repo;
  }

  // 辅助函数：将字符串转为 Base64（支持中文）
  static textToBase64(text) {
    return btoa(unescape(encodeURIComponent(text)));
  }

  // 辅助函数：将 Base64 转为字符串
  static base64ToText(base64) {
    return decodeURIComponent(escape(atob(base64)));
  }

  /**
   * 读取仓库中的文件
   * @param {string} path - 文件路径，例如 "data/tasks.json"
   * @returns {Promise<{ content: string, sha: string } | null>} - 包含内容和文件的 SHA 值（更新时需要）
   */
  async getFile(path) {
    try {
      const response = await this.octokit.rest.repos.getContent({
        owner: this.owner,
        repo: this.repo,
        path: path,
      });
      
      const fileData = response.data;
      return {
        content: GitHubStorage.base64ToText(fileData.content),
        sha: fileData.sha, // 更新文件时必须带上上一次的 sha
      };
    } catch (error) {
      if (error.status === 404) {
        console.warn(`File ${path} not found. It might be a new file.`);
        return null;
      }
      throw error;
    }
  }

  /**
   * 保存或更新仓库中的文件
   * @param {string} path - 文件路径
   * @param {string} content - 要保存的文本内容（如 JSON 字符串）
   * @param {string} message - Commit 提交信息
   * @param {string} [sha] - 如果是更新文件，需传入上一次获取的 sha 值
   */
  async saveFile(path, content, message, sha = null) {
    const params = {
      owner: this.owner,
      repo: this.repo,
      path: path,
      message: message,
      content: GitHubStorage.textToBase64(content),
    };

    if (sha) {
      params.sha = sha;
    }

    const response = await this.octokit.rest.repos.createOrUpdateFileContents(params);
    return response.data;
  }
}
