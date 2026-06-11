/**
 * Complement Report 模块 - 差分隐私补充报告生成器
 *
 * 功能说明：
 * - 从 index.html 和 dp-echarts.js 移植而来，负责生成和管理 complement report 数据
 * - 支持隐私保护和效用维护的详细报告生成
 * - 提供数据可视化对比和状态指示
 *
 * 作者：系统自动移植
 * 版本：1.0
 * 日期：2025-11-23
 */

// ============================================================================
// 全局变量定义
// ============================================================================

/**
 * Complement Report 数据存储对象
 *
 * 数据结构说明：
 * - ADS (Algorithm and Data Scheme): 算法和数据方案信息
 * - PRD (Privacy Preservation Declaration): 隐私保护声明
 * - URD (Utility Maintenance Declaration): 效用维护声明
 */
window.complementReportData = {
    ADS: null,  // Formulated DP Scheme - 配置的差分隐私方案
    PRD: null,  // Privacy Preservation Declaration - 隐私保护声明
    URD: null   // Utility Maintenance Declaration - 效用维护声明
};

// ============================================================================
// 样式初始化函数
// ============================================================================

/**
 * 初始化 complement report 相关的CSS样式
 *
 * 功能：
 * - 动态创建并注入所有必要的CSS样式
 * - 避免重复初始化（通过检查样式元素是否存在）
 * - 支持响应式设计和交互效果
 */
function initComplementReportStyles() {
    // 检查是否已经初始化过样式，避免重复添加
    if (document.getElementById('complement-report-styles')) {
        // console.log('Complement Report 样式已经初始化，跳过');
        return;
    }

    // 创建样式元素
    const style = document.createElement('style');
    style.id = 'complement-report-styles';

    // 定义完整的CSS样式
    style.textContent = `
        /* ========================================
           Complement Report 主样式
           ======================================== */
        .complement-report {
            width: 100%;                    /* 占满容器宽度 */
                         /* 最大高度，超出时显示滚动条 */
            overflow-y: hidden;              /* 垂直滚动 */
            font-family: 'Segoe UI', Arial, sans-serif; /* 统一字体 */
        }

        /* 报告区块样式 */
        .report-section {
            background: white;             /* 白色背景 */
            border-radius: 8px;            /* 圆角边框 */
            padding: 12px;                  /* 内边距 */
            margin-bottom: 12px;           /* 下边距 */
            border: 1px solid #e9ecef;     /* 浅色边框 */
            transition: transform 0.2s ease; /* 悬停动画效果 */
        }

        /* 悬停效果 - 向上浮起并添加阴影 */
        .report-section:hover {
            transform: translateY(-1px);   /* 向上移动1px */
            box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1); /* 添加阴影效果 */
        }

        /* 报告标题样式 */
        .report-title {
            color: #2c3e50;                /* 深灰色文字 */
            margin: 0 0 12px 0;            /* 下边距 */
            padding-bottom: 8px;           /* 下内边距 */
            border-bottom: 2px solid #3498db; /* 蓝色底部边框 */
            font-size: 16px;               /* 字体大小 */
            font-weight: 600;              /* 字体粗细 */
        }

        /* 报告内容样式 */
        .report-content {
            color: #495057;                /* 文字颜色 */
            line-height: 1.6;              /* 行高 */
            font-size: 14px;               /* 字体大小 */
            // white-space: pre-wrap;        /* 保持空白符格式 */
        }

        /* 状态图标样式 */
        .report-image {
            width: 15px;                   /* 图标宽度 */
            position: relative;            /* 相对定位 */
            top: 2px;                      /* 向下偏移2px对齐文字 */
            margin-right: 4px;             /* 右边距 */
        }

        /* 次要信息文字样式 */
        .report-light-dark {
            color: #6c757d;                /* 灰色文字 */
            font-size: 14px;               /* 小字体 */
            margin: 4px 0 8px 20px;        /* 左右上下边距 */
        }

        /* 目标信息样式 */
        .target-info {
            font-weight: 500;              /* 中等粗细 */
            color: #2c3e50;                /* 深灰色 */
            margin: 8px 0 6px 0;           /* 上下边距 */
        }

        /* ========================================
           Feedback Container 样式（原始功能保留）
           ======================================== */
        .feedback-container {
            width: 400px;                  /* 固定宽度 */
            margin-left: 20px;             /* 左边距 */
            padding: 15px;                  /* 内边距 */
            border: 1px solid #ddd;       /* 边框 */
            font-family: 'Segoe UI', Arial, sans-serif; /* 字体 */
        }

        /* 内容包装器 */
        .content-wrapper {
            display: flex;                  /* 弹性布局 */
            flex-direction: column;         /* 垂直排列 */
            gap: 20px;                     /* 元素间距 */
        }

        /* 内容区块 */
        .content-section {
            background: white;             /* 白色背景 */
            border-radius: 8px;            /* 圆角 */
            padding: 10px;                  /* 内边距 */
            border: 1px solid #e9ecef;     /* 浅色边框 */
            transition: transform 0.2s ease; /* 悬停动画 */
        }

        /* 悬停效果 - 更明显的浮起效果 */
        .content-section:hover {
            transform: translateY(-2px);   /* 向上移动2px */
        }

        /* 区块标题 */
        .section-title {
            color: #2c3e50;                /* 深灰色 */
            margin: 0 0 15px 0;            /* 下边距 */
            padding-bottom: 10px;          /* 下内边距 */
            border-bottom: 2px solid #3498db; /* 蓝色边框 */
            font-size: 20px;               /* 大字体 */
            font-weight: 600;              /* 粗体 */
        }

        /* 区块内容 */
        .section-content {
            color: #495057;                /* 文字颜色 */
            line-height: 1.6;              /* 行高 */
            font-size: 18px;               /* 字体大小 */
            white-space: pre-wrap;        /* 保持格式 */
        }

        /* 动态图片样式 */
        .dynamic-image {
            width: 15px;                   /* 图片宽度 */
            position: relative;            /* 相对定位 */
            top: 2px;                      /* 对齐偏移 */
        }

        /* 次要文字样式 */
        .lightDark {
            color: #6c757d;                /* 灰色 */
            font-size: 13px;               /* 小字体 */
            margin-left: 20px;             /* 左边距 */
        }
    `;

    // 将样式添加到文档头部
    document.head.appendChild(style);
    // console.log('Complement Report 样式初始化完成');
}

// ============================================================================
// 核心业务函数
// ============================================================================

/**
 * 内容更新逻辑 - 处理MESS数据并生成报告内容
 *
 * 说明：从 dp-echarts.js 移植的核心函数
 *
 * @param {Array} MESS - 包含 [ADS, PRD, URD] 的数组
 *                 - ADS: 算法和数据方案信息
 *                 - PRD: 隐私保护声明数据
 *                 - URD: 效用维护声明数据
 */
function updateContent(MESS, URD_extra = null, URD_extra_meta = null) {
    // console.log('🔄 Complement Report - 开始更新内容数据');
    // console.log('📥 接收到的MESS数据:', MESS);
    // console.log('📊 MESS数据长度:', MESS ? MESS.length : 'undefined');

    // 解构MESS数组，获取三个主要数据部分
    let [ADS, PRD, URD] = MESS;

    // 新增：存储额外数据
    if (URD_extra) {
        window.complementReportData.URD_extra = URD_extra;
        window.complementReportData.URD_extra_meta = URD_extra_meta;
        // console.log('📊 未定义指标数据 (URD_extra):', URD_extra);
        // console.log('📊 未定义指标元数据 (URD_extra_meta):', URD_extra_meta);
    }

    // console.log('🔍 解析后的数据:');
    // console.log('  - ADS (算法和数据方案):', ADS);
    // console.log('  - PRD (隐私保护声明):', PRD);
    // console.log('  - URD (效用维护声明):', URD);

    // ====================================================================
    // 处理 ADS (Algorithm and Data Scheme) 数据
    // ====================================================================
    let ADS_str = '';
    let idx = 1; // 目标编号计数器

    // 遍历所有目标信息
    for (let PI in ADS) {
        // 添加目标标题
        ADS_str += `Target information${idx}: ${PI} <br>`;
        idx += 1;

        // 添加目标下的所有键值对
        for (let key in ADS[PI]) {
            ADS_str += `    ${key}: ${ADS[PI][key]} <br>`;
        }
    }
    // 移除最后一个多余的<br>标签
    ADS_str = ADS_str.slice(0, -4);

    // ====================================================================
    // 处理 PRD (Privacy Preservation Declaration) 数据
    // ====================================================================
    let PRD_str = '';
    idx = 1; // 重置计数器

    // 遍历所有隐私目标
    for (let PI in PRD) {
        // 添加目标标题
        PRD_str += `Target information${idx}: ${PI} <br>`;
        idx += 1;

        // 处理每个隐私指标
        for (let key in PRD[PI]) {
            // 根据状态选择对应的图标（1=绿色对勾，0=红色叉号）
            let imgStr = `<img class="dynamic-image" src="${PRD[PI][key][0] === 1 ? 'app/assets/report-state/1.png' : 'app/assets/report-state/0.png'}" alt="">`;

            // 确定比较状态文本
            let compare_str = PRD[PI][key][0] === 0 ? 'worse than' : 'better than';

            // 如果两个值相等，则表示状态相同
            if (`${PRD[PI][key][1]}` === `${PRD[PI][key][2]}`) {
                compare_str = "same as";
            }

            // 构建显示内容：图标 + 指标名称 + 当前值 + 比较状态 + 目标值
            PRD_str += `${imgStr} ${key}: ${PRD[PI][key][1]} <br><p class="lightDark">    ${compare_str} ${PRD[PI][key][2]}</p>`;
        }
    }

    // ====================================================================
    // 处理 URD (Utility Maintenance Declaration) 数据
    // ====================================================================
    let URD_str = '';
    idx = 1; // 重置计数器

    // 遍历所有效用指标
    for (let PI in URD) {
        // 确定比较状态
        let compare_str = URD[PI][0] === 0 ? 'worse than' : 'better than';

        // 如果目标值等于当前值，则状态相同
        if (URD[PI][2] === URD[PI][1]) {
            compare_str = "same as";
        }

        // 根据状态选择图标
        let imgStr = `<img class="dynamic-image" src="${URD[PI][0] === 1 ? 'app/assets/report-state/1.png' : 'app/assets/report-state/0.png'}" alt="">`;

        // 解析指标类型（C=一致性概率，S=平均不相似度）
        let type = PI.split('_')[1];
        let type_str = type === 'C' ? 'consistency prob.-' : 'avg. dissimilarity-';

        // 构建显示内容
        URD_str += `${imgStr} ${PI.split('_')[0]}: ${type_str}${URD[PI][2]} <br><p class="lightDark">    ${compare_str} ${URD[PI][1]}</p>`;
    }

    // ====================================================================
    // 更新全局数据和DOM
    // ====================================================================
    const content = {
        'formulated-dp-scheme': ADS_str,                    // 配置的DP方案
        'privacy-preservation-declaration': PRD_str,        // 隐私保护声明
        'utility-maintenance-declaration': URD_str           // 效用维护声明
    };

    // 更新全局数据存储
    window.complementReportData.ADS = ADS;
    window.complementReportData.PRD = PRD;
    window.complementReportData.URD = URD;

    // console.log('💾 Complement Report 数据已更新到全局变量');
    // console.log('📊 全局数据概览:');
    // console.log('  - window.complementReportData.ADS:', ADS);
    // console.log('  - window.complementReportData.PRD:', PRD);
    // console.log('  - window.complementReportData.URD:', URD);
    // console.log('📊 完整的全局数据对象:', window.complementReportData);

    // 如果存在对应的DOM元素，则更新其内容
    Object.keys(content).forEach(id => {
        const element = document.getElementById(id);
        if (element) element.innerHTML = content[id];
    });
}

/**
 * 初始化 Feedback Container - 创建报告显示容器
 *
 * 说明：从 dp-echarts.js 移植，用于显示完整的 complement report
 * 功能：创建一个独立的面板，包含三个主要报告部分
 */
function initFeedbackContainer() {
    // 检查容器是否已存在，避免重复创建
    if (!document.querySelector('.feedback-container')) {
        // 创建主容器
        const container = document.createElement('div');
        container.className = 'feedback-container';

        // 构建容器HTML结构
        container.innerHTML = `
            <div class="content-wrapper">
                <div class="FirstText">Complement Report</div>
                <div style="height: 82vh; overflow: auto">
                    ${['Formulated DP Scheme', 'Privacy Preservation Declaration', 'Utility Maintenance Declaration']
                .map(title => `
                        <div class="content-section">
                          <h3 class="section-title">${title}</h3>
                          <div class="section-content" id="${title.toLowerCase().replace(/ /g, '-')}"></div>
                        </div>
                      `).join('')}
                </div>
            </div>
        `;

        // 将容器添加到文档中
        document.body.appendChild(container);
        // console.log('Feedback Container 初始化完成');
    }
}

/**
 * 生成 Complement Report 数据的主要函数
 *
 * 工作流程：
 * 1. 创建 DPECharts 实例
 * 2. 配置隐私设置
 * 3. 调用渲染方法获取数据
 * 4. 处理返回结果或生成模拟数据
 *
 * @param {Object} echartsOption - ECharts 配置对象，包含图表设置
 * @param {Object} privacyOptions - 隐私配置对象，包含隐私和效用目标
 * @returns {Promise<Object>} 返回包含 complement report 数据的 Promise
 */
function generateComplementReport(echartsOption, privacyOptions) {
    return new Promise((resolve, reject) => {
        try {
            // console.log('🚀 开始生成 Complement Report 数据...');
            // console.log('📈 ECharts配置:', echartsOption);
            // console.log('🔒 隐私配置:', privacyOptions);

            // 创建临时的 DPECharts 实例用于数据处理
            const tempChart = new DPECharts(document.querySelector('#stage2Content #chartInsideContainer'));

            // 将隐私配置设置到 ECharts 选项中
            echartsOption.dpSettings = privacyOptions;

            // 调用 DPECharts 的 render 方法（不绘制图表，只获取数据）
            tempChart.render(echartsOption, true).then(result => {
                // console.log('📊 DPECharts 返回的数据:', result);

                // 处理新的返回格式 { MESS, URD_extra, URD_extra_meta }
                let MESS, URD_extra = null, URD_extra_meta = null;

                if (result && typeof result === 'object') {
                    if (result.MESS) {
                        // 新格式：对象包含 MESS, URD_extra, URD_extra_meta
                        MESS = result.MESS;
                        URD_extra = result.URD_extra;
                        URD_extra_meta = result.URD_extra_meta;
                    } else if (Array.isArray(result)) {
                        // 旧格式：直接是 MESS 数组
                        MESS = result;
                    }
                }

                // console.log('📊 MESS 数据:', MESS);
                // console.log('📊 URD_extra 数据:', URD_extra);
                window.complementReportData.MESS = MESS;

                if (MESS && MESS.length) {
                    // console.log('📊 MESS 数组长度:', MESS.length);
                    // console.log('📊 MESS 各部分详情:');
                    MESS.forEach((part, index) => {
                        const partNames = ['ADS', 'PRD', 'URD'];
                        // console.log(`  ${index}. ${partNames[index]}:`, part);
                        // console.log(`     类型: ${typeof part}, 是否为对象: ${typeof part === 'object' && part !== null}`);
                        if (typeof part === 'object' && part !== null) {
                            // console.log(`     键数量: ${Object.keys(part).length}`);
                            // console.log(`     键列表: ${Object.keys(part)}`);
                        }
                    });
                }

                // 验证返回数据的有效性
                if (MESS && MESS.length >= 3) {
                    // 解构获取三个主要数据部分
                    const [ADS, PRD, URD] = MESS;

                    // 更新全局数据存储
                    window.complementReportData.ADS = ADS || {};
                    window.complementReportData.PRD = PRD || {};
                    window.complementReportData.URD = URD || {};

                    // 存储额外的未定义指标数据
                    if (URD_extra) {
                        window.complementReportData.URD_extra = URD_extra;
                        window.complementReportData.URD_extra_meta = URD_extra_meta;
                        // console.log('📊 未定义指标已保存:', URD_extra);
                    }

                    // console.log('Complement Report 真实数据已生成:', window.complementReportData);
                    resolve(window.complementReportData);
                } else {
                    // DPECharts 未返回有效数据，生成模拟数据
                    console.warn('DPECharts 未返回有效数据，生成模拟数据用于演示');
                    const mockData = generateMockComplementReport(privacyOptions);

                    // 更新全局数据存储为模拟数据
                    window.complementReportData.ADS = mockData.ADS;
                    window.complementReportData.PRD = mockData.PRD;
                    window.complementReportData.URD = mockData.URD;

                    // console.log('Mock Complement Report 数据已生成:', window.complementReportData);
                    resolve(window.complementReportData);
                }
            }).catch(error => {
                // 处理 DPECharts 渲染错误
                console.error('生成 complement report 时出错:', error);
                console.warn('DPECharts 渲染出错，生成模拟数据作为后备');

                // 生成模拟数据
                const mockData = generateMockComplementReport(privacyOptions);
                window.complementReportData.ADS = mockData.ADS;
                window.complementReportData.PRD = mockData.PRD;
                window.complementReportData.URD = mockData.URD;

                resolve(window.complementReportData);
            });
        } catch (error) {
            // 处理初始化错误
            console.error('初始化 complement report 生成器时出错:', error);
            console.warn('初始化出错，生成模拟数据作为后备');

            // 生成模拟数据
            const mockData = generateMockComplementReport(privacyOptions);
            window.complementReportData.ADS = mockData.ADS;
            window.complementReportData.PRD = mockData.PRD;
            window.complementReportData.URD = mockData.URD;

            resolve(window.complementReportData);
        }
    });
}

/**
 * 生成模拟的 complement report 数据
 *
 * 用途：
 * - 当 DPECharts 无法生成真实数据时提供备用数据
 * - 用于演示和测试功能
 * - 确保用户界面的正常工作
 *
 * @param {Object} privacyOptions - 隐私配置对象
 * @returns {Object} 包含 ADS, PRD, URD 的模拟数据对象
 */
function generateMockComplementReport(privacyOptions) {
    // console.log('🎲 开始生成模拟 Complement Report 数据...');
    // console.log('🔒 隐私配置 (用于生成模拟数据):', privacyOptions);

    // 初始化三个数据结构
    const ADS = {};  // 算法和数据方案
    const PRD = {};  // 隐私保护声明
    const URD = {};  // 效用维护声明

    // ====================================================================
    // 为每个 privacy goal 生成模拟数据
    // ====================================================================
    if (privacyOptions.privacy && Array.isArray(privacyOptions.privacy)) {
        privacyOptions.privacy.forEach((item, index) => {
            // 获取目标名称，如果没有则使用默认名称
            const targetName = item.attr || `target${index + 1}`;

            // 生成 ADS 数据 - 算法和配置信息
            ADS[targetName] = {
                'DP mechanism': Math.random() > 0.5 ? 'Laplace' : 'Gaussian',  // 随机选择差分隐私机制
                'Epsilon': (Math.random() * 0.9 + 0.1).toFixed(2),        // 随机隐私预算 (0.1-1.0)
                'Algorithm': ['DAWA', 'DPcube', 'MWEM', 'HB', 'Privelet', 'AHP', 'PHP', 'EFPA'][Math.floor(Math.random() * 8)]  // 随机算法
            };

            // 生成 PRD 数据 - 隐私保护效果评估
            PRD[targetName] = {
                'Privacy Budget': [          // 隐私预算使用情况 [状态, 当前值, 目标值]
                    Math.random() > 0.5 ? 1 : 0,                           // 1=符合要求, 0=不符合
                    (Math.random() * 0.9 + 0.1).toFixed(2),               // 当前值
                    (Math.random() * 0.9 + 0.1).toFixed(2)                // 目标值
                ],
                'Attack Success Rate': [      // 攻击成功率评估 [状态, 当前值, 目标值]
                    Math.random() > 0.7 ? 1 : 0,                           // 随机状态，偏向要求严格
                    (Math.random() * 50 + 30).toFixed(1),                 // 当前值 (30-80%)
                    (Math.random() * 50 + 30).toFixed(1)                  // 目标值 (30-80%)
                ],
                'Data Utility': [             // 数据效用评估 [状态, 当前值, 目标值]
                    Math.random() > 0.6 ? 1 : 0,                           // 随机状态
                    (Math.random() * 0.4 + 0.6).toFixed(2),               // 当前值 (0.6-1.0)
                    (Math.random() * 0.4 + 0.6).toFixed(2)                // 目标值 (0.6-1.0)
                ]
            };
        });
    }

    // ====================================================================
    // 为每个 utility goal 生成模拟数据
    // ====================================================================
    if (privacyOptions.utility && Array.isArray(privacyOptions.utility)) {
        privacyOptions.utility.forEach((item, index) => {
            // 获取洞察名称，如果没有则使用默认名称
            const insightName = item.insight.type || `insight${index + 1}`;

            // 生成 ADS 数据 - 效用指标信息
            ADS[insightName] = {
                'Utility Metric': Math.random() > 0.5 ? 'MAE' : 'MSE',      // 随机选择指标类型
                'Threshold': (Math.random() * 0.3 + 0.1).toFixed(2),        // 随机阈值 (0.1-0.4)
                'Consistency': (Math.random() * 0.3 + 0.7).toFixed(2)       // 一致性 (0.7-1.0)
            };

            // 生成 URD 数据 - 效用维护评估
            // C 表示一致性概率，S 表示平均不相似度
            URD[`${insightName}_C`] = [           // 一致性概率 [状态, 当前值, 目标值]
                Math.random() > 0.6 ? 1 : 0,                           // 随机状态
                (Math.random() * 0.3 + 0.7).toFixed(2),               // 当前值 (0.7-1.0)
                (Math.random() * 0.3 + 0.7).toFixed(2)                // 目标值 (0.7-1.0)
            ];

            URD[`${insightName}_S`] = [           // 平均不相似度 [状态, 当前值, 目标值]
                Math.random() > 0.6 ? 1 : 0,                           // 随机状态
                (Math.random() * 0.4 + 0.6).toFixed(2),               // 当前值 (0.6-1.0)
                (Math.random() * 0.4 + 0.6).toFixed(2)                // 目标值 (0.6-1.0)
            ];
        });
    }

    // console.log('✅ 模拟数据生成完成');
    // console.log('📊 生成的数据概览:');
    // console.log('  - ADS 对象键数量:', Object.keys(ADS).length);
    // console.log('  - PRD 对象键数量:', Object.keys(PRD).length);
    // console.log('  - URD 对象键数量:', Object.keys(URD).length);
    // console.log('📊 生成的完整数据:', { ADS, PRD, URD });
    return { ADS, PRD, URD };
}

// ============================================================================
// 报告内容生成函数
// ============================================================================

/**
 * 获取特定 privacy goal 的 complement report 内容
 *
 * 功能：
 * - 从全局数据中提取指定隐私目标的报告信息
 * - 格式化为HTML用于界面显示
 * - 包含状态图标和比较信息
 *
 * @param {number} goalIndex - 目标在列表中的索引（从0开始）
 * @param {string} attr - 目标的属性名称（如字段名）
 * @returns {string} HTML格式的报告内容
 */
function getPrivacyGoalReport(goalIndex, attr) {
    // 检查数据是否可用
    if (!window.complementReportData.PRD) {
        return '<div class="report-section"><p>No complement report data available</p></div>';
    }

    let reportContent = '';

    // 在 PRD 数据中查找匹配的目标
    for (let PI in window.complementReportData.PRD) {
        // 支持两种匹配方式：精确匹配属性名或按索引匹配
        if (PI.includes(attr) || PI.includes(`target${goalIndex + 1}`)) {
            // 添加目标信息标题
            reportContent += `<div class="target-info">Target information: ${PI}</div>`;

            // 遍历该目标下的所有隐私指标
            for (let key in window.complementReportData.PRD[PI]) {
                const data = window.complementReportData.PRD[PI][key];

                // 根据状态选择对应的图标
                const imgStr = `<img class="report-image" src="${data[0] === 1 ? 'app/assets/report-state/1.png' : 'app/assets/report-state/0.png'}" alt="">`;

                // 确定比较状态文本
                let compare_str = data[0] === 0 ? 'worse than' : 'better than';

                // 如果两个值相等，则状态相同
                if (data[1] === data[2]) {
                    compare_str = "same as";
                }

                // 构建指标显示内容：图标 + 指标名 + 当前值 + 比较状态 + 目标值
                reportContent += `${imgStr} ${key}: ${data[1]}<p class="report-light-dark">    ${compare_str} ${data[2]}</p>`;
            }

            // 找到匹配的目标后停止搜索
            break;
        }
    }

    // 如果没有找到匹配的数据
    if (!reportContent) {
        return '<div class="report-section"><p>No specific data found for this goal</p></div>';
    }

    // 返回完整的隐私保护声明报告
    return `
                <div class="report-content">${reportContent}</div>
    `;
}

/**
 * 获取特定 utility goal 的 complement report 内容
 *
 * 功能：
 * - 从全局数据中提取指定效用目标的报告信息
 * - 支持不同类型的效用指标（一致性和相似度）
 * - 格式化为HTML用于界面显示
 *
 * @param {number} goalIndex - 目标在列表中的索引（从0开始）
 * @param {string} type - 效用目标的 insight.type（如 'maxID', 'minID', 'skewness' 等）
 * @returns {string} HTML格式的报告内容
 */
function getUtilityGoalReport(goalIndex, type) {
    // 添加调试信息
    // console.log('🔍 getUtilityGoalReport 调用参数:', { goalIndex, type });
    // console.log('🔍 当前 URD 数据键:', window.complementReportData.URD ? Object.keys(window.complementReportData.URD) : []);

    // 检查数据是否可用
    if (!window.complementReportData.URD) {
        return '<div class="report-section"><p>No complement report data available</p></div>';
    }
    let reportContent = '';

    // 在 URD 数据中查找匹配的效用指标
    for (let PI in window.complementReportData.URD) {
        // 解析指标名称：格式为 "insightName_type"
        const piParts = PI.split('_');
        const piType = piParts[0];          // insight 类型（来自 insight.type）
        const piTarget = piParts.slice(1).join('_');  // 目标信息（类型标识）

        // 匹配逻辑：使用 insight.type 进行精确匹配
        if (piType === type) {
            const data = window.complementReportData.URD[PI];

            // 根据状态选择对应的图标
            const imgStr = `<img class="report-image" src="${data[0] === 1 ? 'app/assets/report-state/1.png' : 'app/assets/report-state/0.png'}" alt="">`;

            // 确定比较状态文本
            let compare_str = data[0] === 0 ? 'worse than' : 'better than';

            // 如果两个值相等，则状态相同
            if (data[2] === data[1]) {
                compare_str = "same as";
            }

            // 确定指标类型描述
            const insightType = PI.split('_')[1];
            const type_str = insightType === 'C' ? 'consistency prob.-' : 'avg. dissimilarity-';

            // 构建指标显示内容
            let data1 = typeof data[1] == 'object' ? data[1]['probability'] : data[1]
            let data2 = insightType === 'C' ? (parseFloat(data[2]) * 100).toFixed(0) + '%' : data[2]
            reportContent += `${imgStr} ${PI.split('_')[0]}: ${type_str}${data2}<p class="report-light-dark">    ${compare_str} ${data1}</p>`;
        }
    }

    // 如果没有找到匹配的数据
    if (!reportContent) {
        return '<div class="report-section"><p>No specific data found for this goal</p></div>';
    }

    // 返回完整的效用维护声明报告
    return `
            <div class="report-content">${reportContent}</div>
`;
    // return `
    //     <div class="complement-report">
    //         <div class="report-section">
    //             <h3 class="report-title">Utility Maintenance Declaration</h3>
    //             <div class="report-content">${reportContent}</div>
    //         </div>
    //     </div>
    // `;
}

// ============================================================================
// 模块初始化
// ============================================================================

/**
 * 初始化 complement report 模块
 *
 * 功能：
 * - 初始化所有必要的样式
 * - 设置全局变量
 * - 记录初始化状态
 */
function initComplementReport() {
    try {
        // 初始化样式
        initComplementReportStyles();

        // 验证全局变量是否正确设置
        if (!window.complementReportData) {
            console.warn('全局 complementReportData 变量未正确初始化');
            window.complementReportData = {
                ADS: null,
                PRD: null,
                URD: null
            };
        }

        // console.log('✅ Complement Report 模块初始化成功');
        // console.log('📊 可用API:', Object.keys(window.ComplementReport || {}));

    } catch (error) {
        console.error('❌ Complement Report 模块初始化失败:', error);
    }
}

// ============================================================================
// 全局导出和自动初始化
// ============================================================================

// 检查是否在浏览器环境中运行
if (typeof window !== 'undefined') {
    /**
     * 导出 complement report 功能到全局作用域
     * 提供统一的API接口供外部调用
     */
    window.ComplementReport = {
        /**
         * 初始化模块
         */
        init: initComplementReport,

        /**
         * 生成 complement report 数据
         * @param {Object} echartsOption - ECharts配置
         * @param {Object} privacyOptions - 隐私配置
         * @returns {Promise} 数据生成Promise
         */
        generate: generateComplementReport,

        /**
         * 更新内容数据
         * @param {Array} MESS - 数据数组
         */
        updateContent: updateContent,

        /**
         * 初始化反馈容器
         */
        initFeedbackContainer: initFeedbackContainer,

        /**
         * 获取隐私目标报告
         * @param {number} goalIndex - 目标索引
         * @param {string} attr - 属性名
         * @returns {string} HTML内容
         */
        getPrivacyReport: getPrivacyGoalReport,

        /**
         * 获取效用目标报告
         * @param {number} goalIndex - 目标索引
         * @param {string} type - 目标类型
         * @param {string} attr - 属性名
         * @returns {string} HTML内容
         */
        getUtilityReport: getUtilityGoalReport,

        /**
         * 获取未定义指标的报告（仅显示未达成的）
         * @returns {string} HTML内容
         */
        getUndefinedMetricsReport: function () {
            if (!window.complementReportData.URD_extra) {
                return '';
            }

            let URD_extra = window.complementReportData.URD_extra;
            let reportContent = '';

            // 只显示未达成的指标 (status = 0)
            for (let PI in URD_extra) {
                const data = URD_extra[PI];

                // 跳过已达成的
                if (data[0] === 1) {
                    continue;
                }

                // 使用原有格式的 CSS 类名
                const imgStr = `<img class="report-image" src="app/assets/report-state/0.png" alt="">`;

                let type = PI.split('_')[1];
                // 使用原有格式的 type_str
                let type_str = type === 'C' ? 'consistency prob.-' : 'avg. dissimilarity-';
                let metricName = PI.split('_')[0];

                // 处理 achieved 值格式（与 getUtilityGoalReport 保持一致）
                let data2 = type === 'C' ? (parseFloat(data[2]) * 100).toFixed(0) + '%' : data[2];

                // 使用原有格式的 HTML 结构
                reportContent += `${imgStr} ${metricName}: ${type_str}${data2}<p class="report-light-dark">    worse than ${data[1]}</p>`;
            }

            return reportContent;
        },

        /**
         * 获取当前数据
         * @returns {Object} 当前数据对象
         */
        getData: () => window.complementReportData
    };

    /**
     * 自动初始化逻辑
     * 根据文档加载状态选择合适的初始化时机
     */
    if (document.readyState === 'loading') {
        // 文档仍在加载中，等待DOMContentLoaded事件
        document.addEventListener('DOMContentLoaded', () => {
            // console.log('🚀 文档加载完成，开始初始化 Complement Report 模块...');
            initComplementReport();
        });
    } else {
        // 文档已加载完成，立即初始化
        // console.log('🚀 文档已加载，立即初始化 Complement Report 模块...');
        initComplementReport();
    }

    // 在控制台输出使用说明
    // console.log(`
    // 🎯 Complement Report 模块已加载完成！

    // 📚 使用方法：
    // - 生成报告: window.ComplementReport.generate(echartsOption, privacyOptions)
    // - 获取隐私报告: window.ComplementReport.getPrivacyReport(index, attr)
    // - 获取效用报告: window.ComplementReport.getUtilityReport(index, type, attr)
    // - 获取数据: window.ComplementReport.getData()
    // - 初始化容器: window.ComplementReport.initFeedbackContainer()

    // 🔍 模块版本: 1.0
    // 📅 更新日期: 2025-11-23
    //     `);
} else {
    // 非浏览器环境（如Node.js）
    console.warn('⚠️ Complement Report 模块在非浏览器环境中运行，部分功能可能不可用');
}

// ============================================================================
// 模块结束
// ============================================================================