/**
 * 全局提示提示框组件
 * 从 describe.json 加载提示内容，统一管理所有 field-hint 的提示显示
 */
class GlobalHintTooltip {
    constructor() {
        this.tooltip = null;
        this.currentField = null;
        this.describeData = null;
        this.isLoading = false;
        this.initPromise = null;
    }

    /**
     * 初始化组件
     */
    async init() {
        if (this.initPromise) return this.initPromise;

        this.initPromise = this._initialize();
        return this.initPromise;
    }

    async _initialize() {
        this.createTooltip();
        await this.loadDescribeData();
        this.bindEvents();
    }

    /**
     * 创建提示框元素
     */
    createTooltip() {
        this.tooltip = document.createElement('div');
        this.tooltip.className = 'global-hint-tooltip';
        this.tooltip.id = 'globalHintTooltip';
        document.body.appendChild(this.tooltip);
    }

    /**
     * 加载 describe.json 数据
     */
    async loadDescribeData() {
        if (this.isLoading) return;

        this.isLoading = true;
        try {
            const response = await fetch('app/config/describe.json');
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            this.describeData = await response.json();
            // console.log('describe.json 加载成功');
        } catch (error) {
            console.error('加载 describe.json 失败:', error);
            this.describeData = { formFields: [] };
        } finally {
            this.isLoading = false;
        }
    }

    /**
     * 绑定事件监听
     */
    bindEvents() {
        // 使用事件委托来处理动态添加的元素
        document.addEventListener('mouseover', (e) => {
            const fieldHint = e.target.closest('.field-hint');
            if (fieldHint) {
                this.showTooltip(fieldHint);
            }
        });

        document.addEventListener('mouseout', (e) => {
            const fieldHint = e.target.closest('.field-hint');
            if (fieldHint && !this.tooltip.contains(e.relatedTarget)) {
                this.hideTooltip();
            }
        });

        // 点击其他地方时隐藏提示框
        document.addEventListener('click', (e) => {
            if (!e.target.closest('.field-hint') && !this.tooltip.contains(e.target)) {
                this.hideTooltip();
            }
        });

        // 窗口大小改变时重新定位
        window.addEventListener('resize', () => {
            if (this.currentField) {
                this.positionTooltip(this.currentField);
            }
        });
    }

    /**
     * 显示提示框
     */
    async showTooltip(fieldHint) {
        // 避免重复显示
        if (this.currentField === fieldHint) return;

        this.currentField = fieldHint;

        // 确保数据已加载
        if (!this.describeData) {
            await this.loadDescribeData();
        }

        const fieldId = fieldHint.id.replace('-field-hint', '');
        const fieldData = this.describeData.formFields?.find(field => field.id === fieldId);

        if (fieldData?.hint) {
            this.updateTooltipContent(fieldData.hint);
            this.positionTooltip(fieldHint);
            this.tooltip.classList.add('show');
        } else {
            console.warn(`未找到字段 ${fieldId} 的提示信息`);
        }
    }

    /**
     * 隐藏提示框
     */
    hideTooltip() {
        this.tooltip.classList.remove('show');
        this.currentField = null;
    }

    /**
     * 更新提示框内容
     */
    updateTooltipContent(hintData) {
        this.tooltip.innerHTML = `
            <div class="tooltip-title">${this.escapeHtml(hintData.title || '提示')}</div>
            <div class="tooltip-content">${hintData.content || ''}</div>
        `;
    }

    /**
     * 定位提示框
     */
    positionTooltip(fieldHint) {
        const rect = fieldHint.getBoundingClientRect();
        const tooltipRect = this.tooltip.getBoundingClientRect();

        // 默认尺寸
        const tooltipWidth = tooltipRect.width || 500;
        const tooltipHeight = tooltipRect.height || 200;
        const offset = 8; // 与图标的间距

        // 计算理想位置：默认显示在图标下方，居中对齐
        let idealLeft = rect.left + (rect.width / 2) - (tooltipWidth / 2);
        let top = rect.bottom + offset;
        let arrowOffset = '50%'; // 三角形默认居中位置

        // 边界检查 - 水平方向
        let adjustedLeft = idealLeft;
        if (idealLeft < 10) {
            adjustedLeft = 10;
            // 计算三角形偏移量：图标中心到tooltip左侧的距离
            const iconCenterX = rect.left + (rect.width / 2);
            arrowOffset = `${iconCenterX - adjustedLeft}px`;
        } else if (idealLeft + tooltipWidth > window.innerWidth - 10) {
            adjustedLeft = window.innerWidth - tooltipWidth - 10;
            // 计算三角形偏移量：图标中心到tooltip左侧的距离
            const iconCenterX = rect.left + (rect.width / 2);
            arrowOffset = `${iconCenterX - adjustedLeft}px`;
        }

        // 边界检查 - 垂直方向
        const showAbove = top + tooltipHeight > window.innerHeight - 10;
        if (showAbove) {
            // 显示在上方
            top = rect.top - tooltipHeight - offset;
            this.tooltip.classList.add('show-above');
        } else {
            // 显示在下方
            this.tooltip.classList.remove('show-above');
        }

        // 设置位置
        this.tooltip.style.left = `${adjustedLeft}px`;
        this.tooltip.style.top = `${top}px`;

        // 设置三角形位置 - 对齐到图标中心
        this.tooltip.style.setProperty('--arrow-left', arrowOffset);
    }

    /**
     * HTML 转义，防止 XSS
     */
    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    /**
     * 获取字段数据（用于调试）
     */
    getFieldData(fieldId) {
        return this.describeData?.formFields?.find(field => field.id === fieldId);
    }

    /**
     * 重新加载数据（用于调试或更新）
     */
    async reloadDescribeData() {
        this.describeData = null;
        await this.loadDescribeData();
    }
}

// 创建全局实例
const globalHintTooltip = new GlobalHintTooltip();

// 页面加载完成后自动初始化
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        globalHintTooltip.init();
    });
} else {
    globalHintTooltip.init();
}

// 导出到全局作用域（可选）
window.globalHintTooltip = globalHintTooltip;