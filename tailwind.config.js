export default {
  content: [
    "./index.html",
    "./src/**/*.{vue,js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {},
  },
  plugins: [
    require('daisyui'),
  ],
  daisyui: {
    themes: [
      {
        light: {
          "color-scheme": "light",
          "primary": "#2563EB",   /* 深亮蓝色 */
          "primary-content": "#ffffff",
          "secondary": "#059669", /* 翡翠绿 */
          "secondary-content": "#ffffff",
          "accent": "#D97706",
          "accent-content": "#ffffff",
          "neutral": "#374151",
          "neutral-content": "#ffffff",
          "base-100": "#ffffff",  /* 纯白背景 */
          "base-200": "#F3F4F6",  /* 浅灰背景 (卡片边缘等) */
          "base-300": "#E5E7EB",
          "base-content": "#1F2937", /* 主要文字颜色 */
          "info": "#0284C7",
          "success": "#16A34A",
          "warning": "#F59E0B",
          "error": "#DC2626",
          "--rounded-box": "1rem", // 卡片大圆角
          "--rounded-btn": "0.5rem", // 按钮稍小圆角
          "--rounded-badge": "1.9rem",
          "--tab-radius": "0.5rem",
        },
      },
    ],
  },
}