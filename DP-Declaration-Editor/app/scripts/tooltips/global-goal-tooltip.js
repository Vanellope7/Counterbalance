/**
 * 全局目标提示框组件
 * 管理所有 goal-status-indicator 的提示显示，与 app/scripts/complement-report.js 集成
 */
class GlobalGoalTooltip {
    constructor() {
        this.tooltip = null;
        this.currentIndicator = null;
        this.currentGoalData = null;
        this.initPromise = null;
        this.isLoadingReport = false;
        this.currentReportTimeout = null;
        this.hideTimeout = null;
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
        this.bindEvents();
        // console.log('GlobalGoalTooltip 初始化完成');
    }

    /**
     * 创建提示框元素
     */
    createTooltip() {
        this.tooltip = document.createElement('div');
        this.tooltip.className = 'global-goal-tooltip';
        this.tooltip.id = 'globalGoalTooltip';
        this.tooltip.innerHTML = `
<!--            <div class="tooltip-title">Complement Report</div>-->
<!--            <div class="tooltip-status" id="tooltip-status">-->
<!--                <div style="padding: 10px; text-align: center; color: #666; font-size: 13px;">-->
<!--                    等待加载 Complement Report...-->
<!--                </div>-->
<!--            </div>-->
            <div class="tooltip-content" id="tooltip-content">
                <div style="padding: 10px; text-align: center; color: #666; font-size: 13px;">
                    
                </div>
            </div>
        `;
        document.body.appendChild(this.tooltip);
    }

    /**
     * 绑定事件监听
     */
    bindEvents() {
        // 使用事件委托来处理动态添加的元素
        document.addEventListener('mouseover', (e) => {
            const indicator = e.target.closest('.goal-status-indicator, .section-status-indicator');
            if (indicator) {
                this.showTooltip(indicator);
            }
        });

        // 处理鼠标离开 indicator 的情况
        document.addEventListener('mouseout', (e) => {
            const indicator = e.target.closest('.goal-status-indicator, .section-status-indicator');
            if (indicator) {
                // 延迟检查，看鼠标是否移动到了 tooltip 上
                setTimeout(() => {
                    if (!this.tooltip.contains(document.activeElement) &&
                        !this.tooltip.matches(':hover')) {
                        // 检查鼠标是否在 tooltip 内
                        const tooltipRect = this.tooltip.getBoundingClientRect();
                        const mouseX = e.clientX;
                        const mouseY = e.clientY;
                        const isInTooltip = mouseX >= tooltipRect.left &&
                            mouseX <= tooltipRect.right &&
                            mouseY >= tooltipRect.top &&
                            mouseY <= tooltipRect.bottom;

                        if (!isInTooltip && !this.isMouseOverIndicator()) {
                            this.hideTooltip();
                        }
                    }
                }, 50);
            }
        });

        // 为 tooltip 添加 mouseenter 事件，阻止隐藏
        this.tooltip.addEventListener('mouseenter', () => {
            // 鼠标进入 tooltip，取消任何隐藏计划
            if (this.hideTimeout) {
                clearTimeout(this.hideTimeout);
                this.hideTimeout = null;
            }
        });

        // 为 tooltip 添加 mouseleave 事件
        this.tooltip.addEventListener('mouseleave', (e) => {
            // 鼠标离开 tooltip，检查是否回到了 indicator
            this.hideTimeout = setTimeout(() => {
                if (!this.tooltip.matches(':hover') && !this.isMouseOverIndicator()) {
                    this.hideTooltip();
                }
            }, 100);
        });

        // 点击其他地方时隐藏提示框
        document.addEventListener('click', (e) => {
            if (!e.target.closest('.goal-status-indicator, .section-status-indicator') && !this.tooltip.contains(e.target)) {
                this.hideTooltip();
            }
        });

        // 窗口大小改变时重新定位
        window.addEventListener('resize', () => {
            if (this.currentIndicator) {
                this.positionTooltip(this.currentIndicator);
            }
        });
    }

    /**
     * 检查鼠标是否在指示器上
     */
    isMouseOverIndicator() {
        const indicators = document.querySelectorAll('.goal-status-indicator, .section-status-indicator');
        for (let indicator of indicators) {
            const rect = indicator.getBoundingClientRect();
            // 检查鼠标位置
            if (rect.left <= event?.clientX && event?.clientX <= rect.right &&
                rect.top <= event?.clientY && event?.clientY <= rect.bottom) {
                return true;
            }
        }
        return false;
    }

    /**
     * 显示提示框
     */
    async showTooltip(indicator) {
        // 避免重复显示
        if (this.currentIndicator === indicator) return;

        this.currentIndicator = indicator;

        // 判断是单个目标指示器还是section指示器
        if (indicator.classList.contains('section-status-indicator')) {
            // 处理section级别的指示器
            const sectionType = indicator.getAttribute('data-section-type');
            this.handleSectionIndicator(indicator, sectionType);
        } else {
            // 处理单个目标的指示器（原有逻辑）
            const goalSection = indicator.closest('.form-repeat-item');
            const goalType = goalSection?.dataset.type || '';
            const goalIndex = this.extractGoalIndex(goalSection, goalType);

            if (goalIndex === null) {
                console.warn('无法提取目标索引');
                return;
            }

            this.currentGoalData = {
                goalSection,
                goalType,
                goalIndex,
                indicator
            };

            // 更新状态信息
            this.updateStatusInfo(goalSection);

            // 定位并显示提示框
            this.positionTooltip(indicator);
            this.tooltip.classList.add('show');

            // 延迟加载 complement report，避免快速移动时重复请求
            if (this.currentReportTimeout) {
                clearTimeout(this.currentReportTimeout);
            }

            this.currentReportTimeout = setTimeout(() => {
                this.loadComplementReport(goalType, goalIndex);
            }, 300);
        }
    }

    /**
     * 处理section级别的指示器
     */
    async handleSectionIndicator(indicator, sectionType) {
        this.currentGoalData = {
            sectionType,
            indicator,
            isSection: true
        };

        // 显示加载状态
        const contentElement = document.getElementById('tooltip-content');
        // if (contentElement) {
        //     const goalCount = indicator.getAttribute('data-goal-count') || 0;
        //     const satisfiedCount = indicator.getAttribute('data-satisfied-count') || 0;

        //     contentElement.innerHTML = `
        //         <div style="padding: 12px; font-size: 13px;">
        //             <div style="font-weight: 600; margin-bottom: 10px; color: #333;">
        //                 ${sectionType === 'privacy' ? 'Privacy' : 'Utility'} Goals Overview
        //             </div>
        //             <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
        //                 <span>Total Goals:</span>
        //                 <span style="font-weight: 600;">${goalCount}</span>
        //             </div>
        //             <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px;">
        //                 <span>Achieved:</span>
        //                 <span style="font-weight: 600; color: ${satisfiedCount == goalCount ? '#10b981' : '#f59e0b'};">${satisfiedCount}/${goalCount}</span>
        //             </div>
        //             <div style="padding-top: 10px; border-top: 1px solid #e5e7eb; font-size: 12px; color: #666; text-align: center;">
        //                 Loading detailed reports...
        //             </div>
        //         </div>
        //     `;
        // }

        // 定位并显示提示框
        this.positionTooltip(indicator);
        this.tooltip.classList.add('show');

        // 延迟加载所有报告
        if (this.currentReportTimeout) {
            clearTimeout(this.currentReportTimeout);
        }

        this.currentReportTimeout = setTimeout(() => {
            this.loadAllSectionReports(sectionType);
        }, 300);
    }

    /**
     * 隐藏提示框
     */
    hideTooltip() {
        if (this.currentReportTimeout) {
            clearTimeout(this.currentReportTimeout);
            this.currentReportTimeout = null;
        }

        if (this.hideTimeout) {
            clearTimeout(this.hideTimeout);
            this.hideTimeout = null;
        }

        this.tooltip.classList.remove('show');
        this.currentIndicator = null;
        this.currentGoalData = null;
        this.isLoadingReport = false;
    }

    /**
     * 更新状态信息
     */
    updateStatusInfo(goalSection) {
        const statusElement = document.getElementById('tooltip-status');
        const isSatisfied = goalSection.classList.contains('status-satisfied');

        if (statusElement) {
            statusElement.className = `tooltip-status ${isSatisfied ? 'satisfied' : 'unsatisfied'}`;
            statusElement.innerHTML = `
                <div style="margin-bottom: 8px; font-size: 12px; color: #666;">
                    ${isSatisfied ? '✓' : '✗'} ${isSatisfied ? 'Goal Satisfied' : 'Goal Not Satisfied'}
                </div>
            `;
        }
    }

    /**
     * 从目标section提取索引
     */
    extractGoalIndex(goalSection, goalType) {
        const idParts = goalSection.id.split('-');
        if (goalType === 'privacy' && idParts[0] === 'privacy') {
            return parseInt(idParts[2]); // privacy-item-{index}
        } else if (goalType === 'utility' && idParts[0] === 'utility') {
            return parseInt(idParts[2]); // utility-item-{index}
        }
        return null;
    }

    /**
     * 获取目标数据（用于 app/scripts/complement-report.js）
     */
    getGoalData(goalSection, goalType, goalIndex) {
        if (goalType === 'privacy') {
            const attr = document.getElementById(`privacy-attr-${goalIndex}`)?.value || '';
            return { goalIndex, attr, type: 'privacy' };
        } else if (goalType === 'utility') {
            const type = document.getElementById(`utility-type-${goalIndex}`)?.value || '';
            const attr = document.getElementById(`utility-attr-${goalIndex}`)?.value || '';
            return { goalIndex, type, attr };
        }
        return { goalIndex, type: '', attr: '' };
    }

    /**
     * 加载某个section的所有报告
     */
    async loadAllSectionReports(sectionType) {
        if (this.isLoadingReport || !this.currentGoalData) return;

        this.isLoadingReport = true;
        const contentElement = document.getElementById('tooltip-content');

        // 收集所有的目标索引
        const goalIndices = [];
        const sectionSelector = sectionType === 'privacy' ? '[id^="privacy-item-"]' : '[id^="utility-item-"]';
        const goalElements = document.querySelectorAll(sectionSelector);

        goalElements.forEach(element => {
            const idParts = element.id.split('-');
            if (idParts.length >= 3) {
                goalIndices.push(parseInt(idParts[2]));
            }
        });
        let titleName;
        if (sectionType === 'privacy') {
            titleName = 'Privacy Preservation Result';
        }
        else {
            titleName = 'Utility Maintenance Result';
        }
        // 生成所有报告的内容
        let allReportsContent = `
            <div style="padding: 12px; max-width: 380px; max-height: calc(100vh - 48px); overflow-y: auto;">
                <div class="complement-report">
                    <div class="report-section">
                        <h3 class="report-title">Utility Maintenance Result</h3>

        `;

        for (let i = 0; i < goalIndices.length; i++) {
            const goalIndex = goalIndices[i];
            let reportContent = '';

            try {
                if (sectionType === 'privacy') {
                    const attr = document.getElementById(`privacy-attr-${goalIndex}`)?.value || `Goal ${goalIndex + 1}`;
                    reportContent = window.ComplementReport?.getPrivacyReport(goalIndex, attr) ||
                        `<div style="color: #999;">No report available for ${attr}</div>`;
                } else {
                    const type = document.getElementById(`utility-type-${goalIndex}`)?.value || `Goal ${goalIndex + 1}`;
                    reportContent = window.ComplementReport?.getUtilityReport(goalIndex, type) ||
                        `<div style="color: #999;">No report available for ${type}</div>`;
                }
            } catch (error) {
                reportContent = `<div style="color: #ef4444;">Error loading report: ${error.message}</div>`;
            }

            // 获取目标的状态
            const goalElement = document.getElementById(`${sectionType}-item-${goalIndex}`);
            const isSatisfied = goalElement?.classList.contains('status-satisfied');
            const statusIcon = isSatisfied ? '✅' : '❌';
            const statusColor = isSatisfied ? '#10b981' : '#ef4444';

            allReportsContent += `
                <div style="font-size: 12px; line-height: 1.4;">
                    ${reportContent}
                </div>
            `;
        }

        // 新增：显示未达成的未定义指标（仅在效用报告中显示）
        if (sectionType === 'utility' && window.complementReportData?.URD_extra) {
            const extraReportHTML = this._formatUndefinedMetricsReport();
            if (extraReportHTML) {
                allReportsContent += `
    <div style="margin-top: 16px; padding-top: 16px; border-top: 2px dashed #dee2e6;">
        <h3 class="report-title" style="font-size: 14px; margin-top: 0;">Additional Insights Detected</h3>
        <div class="report-content">
            ${extraReportHTML}
        </div>
    </div>
`;
            }
        }

        allReportsContent += `                    </div>
                </div>`

        allReportsContent += '</div>';

        // 更新内容
        if (contentElement) {
            contentElement.innerHTML = allReportsContent;
        }

        if (this.currentIndicator) {
            this.positionTooltip(this.currentIndicator);
        }

        this.isLoadingReport = false;
    }

    /**
     * 加载 Complement Report
     * 调用 app/scripts/complement-report.js 中的函数
     */
    async loadComplementReport(goalType, goalIndex) {
        if (this.isLoadingReport || !this.currentGoalData) return;

        this.isLoadingReport = true;
        const contentElement = document.getElementById('tooltip-content');

        // 显示加载状态
        if (contentElement) {
            contentElement.innerHTML = `
                <div style="padding: 10px; text-align: center; color: #666; font-size: 13px;">
                    正在加载 Complement Report...
                </div>
            `;
        }

        try {
            // 检查 loadComplementReport 函数是否存在
            if (typeof window.loadComplementReport === 'function') {
                const goalData = this.getGoalData(this.currentGoalData.goalSection, goalType, goalIndex);
                await window.loadComplementReport(goalType, goalIndex, goalData);
            } else {
                console.warn('loadComplementReport 函数未找到，请确保 app/scripts/complement-report.js 已加载');

                // 模拟加载完成
                setTimeout(() => {
                    if (contentElement) {
                        contentElement.innerHTML = `
                            <div style="padding: 15px; text-align: center; color: #666; font-size: 13px;">
                                Complement Report 功能正在开发中<br>
                                请确保 app/scripts/complement-report.js 已正确加载
                            </div>
                        `;
                    }
                }, 500);
            }
        } catch (error) {
            console.error('加载 Complement Report 失败:', error);
            if (contentElement) {
                contentElement.innerHTML = `
                    <div style="padding: 15px; text-align: center; color: #ef4444; font-size: 13px;">
                        加载 Complement Report 失败<br>
                        ${error.message}
                    </div>
                `;
            }
        } finally {
            this.isLoadingReport = false;
        }
    }

    /**
     * 定位提示框 - 显示在指示器右侧
     */
    positionTooltip(indicator) {
        const rect = indicator.getBoundingClientRect();
        const tooltipRect = this.tooltip.getBoundingClientRect();

        // 默认尺寸
        const tooltipWidth = tooltipRect.width || 350;
        const tooltipHeight = tooltipRect.height || 300;
        const isFormEditorSectionIndicator =
            indicator.classList.contains('section-status-indicator') &&
            indicator.closest('.form-editor');
        const horizontalOffset = 8; // 水平间距
        const verticalOffset = 8; // 垂直间距

        // 计算位置：显示在指示器右侧
        let left = rect.right + horizontalOffset;
        let top = rect.top + (rect.height / 2) - (tooltipHeight / 2);

        if (isFormEditorSectionIndicator) {
            top = rect.top;
        }

        // 边界检查 - 水平方向
        if (left < 10) {
            left = 10;
        } else if (left + tooltipWidth > window.innerWidth - 10) {
            left = window.innerWidth - tooltipWidth - 10;
        }

        // 边界检查 - 垂直方向
        if (top < 10) {
            top = 10;
        } else if (top + tooltipHeight > window.innerHeight - 10) {
            top = window.innerHeight - tooltipHeight - 10;
        }

        // 设置位置
        this.tooltip.style.left = `${left}px`;
        this.tooltip.style.top = `${top}px`;
        this.tooltip.classList.remove('show-left', 'show-right', 'show-above', 'show-below');

        // 根据位置添加相应的类
        if (left < rect.left) {
            this.tooltip.classList.add('show-left');
        } else {
            this.tooltip.classList.add('show-right');
        }

        if (top < rect.top) {
            this.tooltip.classList.add('show-above');
        } else {
            this.tooltip.classList.add('show-below');
        }
    }

    /**
     * 更新提示框内容（用于 app/scripts/complement-report.js）
     * 这个函数会被 app/scripts/complement-report.js 调用来更新内容
     */
    updateTooltipContent(goalType, goalIndex, content) {
        const contentElement = document.getElementById('tooltip-content');
        if (contentElement && this.currentGoalData &&
            this.currentGoalData.goalType === goalType &&
            this.currentGoalData.goalIndex === goalIndex) {
            contentElement.innerHTML = content;
        }
    }

    /**
     * 获取当前目标数据（用于调试）
     */
    getCurrentGoalData() {
        return this.currentGoalData;
    }

    /**
     * 格式化未定义指标报告
     * @returns {string} HTML 内容
     */
    _formatUndefinedMetricsReport() {
        if (!window.complementReportData?.URD_extra) return '';

        let URD_extra = window.complementReportData.URD_extra;
        let reportContent = '';

        for (let PI in URD_extra) {
            const data = URD_extra[PI];
            if (data[0] === 1) continue; // 跳过已达成的

            // 使用原有格式的 CSS 类名
            const imgStr = `<img class="report-image" src="app/assets/report-state/0.png" alt="">`;

            let type = PI.split('_')[1];
            // 使用原有格式的 type_str
            let type_str = type === 'C' ? 'consistency prob.-' : 'avg. dissimilarity-';
            let metricName = PI.split('_')[0];

            // 处理 achieved 值格式（与 getUtilityGoalReport 保持一致）
            // type === 'C' ? (parseFloat(data[2])*100).toFixed(0)+'%' : 
            let data2 = data[2];



            // 使用原有格式的 HTML 结构
            reportContent += `${imgStr} ${metricName}: ${type_str}${data2}<p class="report-light-dark">    worse than ${data[1]}</p>`;
        }

        return reportContent;
    }

    /**
     * 强制隐藏（用于外部调用）
     */
    forceHide() {
        this.hideTooltip();
    }
}

// 创建全局实例
const globalGoalTooltip = new GlobalGoalTooltip();

// 页面加载完成后自动初始化
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        globalGoalTooltip.init();
    });
} else {
    globalGoalTooltip.init();
}

// 导出到全局作用域（供 app/scripts/complement-report.js 使用）
window.globalGoalTooltip = globalGoalTooltip;
