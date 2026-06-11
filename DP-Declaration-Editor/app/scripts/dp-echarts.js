// dp-echarts.js
function getNoisyValues(algorithm, values, epsilon, sensitivity) {
    let noisy_values;
    // 随意设置的负载查询
    let Q = [];
    for(let di in values) {
        let dii = parseInt(di);
        for (let i = 0; i < 10; i++) {
            Q.push([dii, dii]);
        }
    }
    // // // console.log('xxx')
    if (algorithm === 'identity') {
        noisy_values = Identity(values, epsilon, sensitivity);
    } else if(algorithm === 'Laplace') {
        noisy_values = Identity(values, epsilon, sensitivity);
    }
    else if (algorithm === 'DPcube') {
        noisy_values = DPECharts.addDPcubeNoise(values, epsilon, sensitivity);
    } else if(algorithm === 'MWEM') {
        noisy_values = DPECharts.addMWEMNoise(Q, values, epsilon, sensitivity)
    } else if(algorithm === 'HB') {
        noisy_values = DPECharts.addHBNoise(values, epsilon, sensitivity);
    } else if(algorithm === 'Privelet') {
        noisy_values = DPECharts.addPriveletNoise(values, epsilon, sensitivity);
    } else if(algorithm === 'AHP') {
        noisy_values = DPECharts.addAHPNoise(values, epsilon, sensitivity);
    } else if(algorithm === 'DAWA') {
        noisy_values = DPECharts.addDAWANoise(Q, values, epsilon, sensitivity)
    } else if(algorithm === 'PHP') {
        noisy_values = DPECharts.addPHPNoise(values, epsilon, sensitivity);
    } else if(algorithm === 'EFPA') {
        noisy_values = DPECharts.addEFPANoise(values, epsilon, sensitivity)
    }
    return noisy_values.map(num => Math.round(num)).map(d => d>0?d:0);
}
let recordedData = [];
const units = {
    dp: {
        type: 'units:dp',
        transform: function (params) {
            const rawData = params.upstream.cloneRawData();
            // // // console.log(rawData);
            const {epsilon, algorithm} = params.config; // add default case and error management

            // const data = rawData.map(o=>({...o, [dimension]: o[dimension]*factor}));
            recordedData.push([]);
            let dIdx = recordedData.length - 1;
            const data = rawData.map(o=>{
                let values = Object.values(o).filter(item => typeof item === 'number');
                // histogram 的特殊处理
                recordedData[dIdx].push(values[1]);
                if(typeof values[0] === 'number' && !isNaN(values[0])) {
                    let sensitivity = 1;
                    let noisy_values = getNoisyValues(algorithm, values, epsilon, sensitivity);
                    noisy_values = noisy_values.map(d => Math.round(d * 100) / 100);
                    let idx = 0;
                    for(let k of Object.keys(o)) {
                        if(typeof o[k] === 'number' && !isNaN(o[k])) {
                            o[k] = noisy_values[idx];
                            idx += 1;
                        }
                    }
                }
                return o;
            });
            // // // console.log(data);
            return [{
                dimensions: params.upstream.cloneAllDimensionInfo(),
                data
            }];
        }
    }

};
echarts.registerTransform(units.dp);
echarts.registerTransform(ecStat.transform.histogram);


class Laplace {
    /**
     * Laplace Class
     *
     * BoundedSum computes the sum of values in a dataset, in a differentially private manner.
     * Incrementally provides a differentially private sum, clamped between upper
     * and lower values. Bounds can be manually set or privately inferred.
     *
     * @param {number} b - Scale parameter for Laplace distribution
     */
    constructor(b) {
        this.b = b;
    }

    /**
     * Calculate Laplace probability density
     *
     * @param {number} x - The point to be calculated
     * @returns {number} Laplace probability density at the given point
     */
    laplaceF(x) {
        const b = this.b;
        return 1 / (2 * b) * Math.exp(-Math.abs(x) / b);
    }

    /**
     * Calculate Laplace cumulative distribution
     *
     * @param {number} x - The point to be calculated
     * @returns {number} Laplace cumulative distribution at the given point
     */
    laplaceCumulativeF(x) {
        const b = this.b;
        return 0.5 + Math.sign(x) / 2 * (1 - Math.exp(-Math.abs(x) / b));
    }

    /**
     * Calculate Laplace differential volume for f
     *
     * @param {number} x - The point to be calculated
     * @returns {number} The calculated value
     */
    laplaceDVF(x) {
        const b = this.b;
        return this.laplaceF(x) / 2 + Math.abs(x) / (4 * b * b) * Math.exp(-Math.abs(x) / b);
    }

    /**
     * Calculate Laplace differential volume for cumulative F
     *
     * @param {number} x - The point to be calculated
     * @returns {number} The calculated value
     */
    laplaceDVCumulativeF(x) {
        const b = this.b;
        if (x >= 0) {
            return this.laplaceCumulativeF(x) / 2 + 0.5 - x / (4 * b) * Math.exp(-x / b) - Math.exp(-x / b) / 4;
        } else {
            return this.laplaceCumulativeF(x) / 2 - x / (4 * b) * Math.exp(x / b) + Math.exp(x / b) / 4;
        }
    }
}

class DPECharts {
    constructor(domElement) {
        this.domElement = domElement;
        if (this.domElement) {
            this.chart = echarts.init(this.domElement);
        }
        this.AllMetrics = metrics;
        // this.AnalysisTask2MetricsMap = insight_map;
        this.privacyBudgetVagueMap = { // adjust epsilon low -- 0.1
            'low': 0.1,
            'medium': 0.5,
            'high': 1.0
        }
        this.utilityTargetAdjustMap = { // adjust low -- [60, 90, 0.2]
            'O': {
                "high": ["60%"],
                'medium': ["40%"],
                'low': ['20%']
            },
            'S': {
                "high": ['20%'],
                'medium': ["40%"],
                'low': ["60%"],


            },
            'T': {
                "high": ["60%", '50%'],
                'medium': ["40%", '50%'],
                'low': ['20%', '50%'],


            },
            'V': {
                "high": ['20%'],
                'medium':['40%'],
                'low': ['60%'],
            }
        }

        this.PLRAdjustMap = {
            'low': '51%', // ≈ epsilon 0.1
            'medium': '56%', // ≈ epsilon 0.5
            'high': '62%' // ≈ epsilon 1.0
        }
    }

    // 差分隐私噪声算法
    static addLaplaceNoise(data, epsilon, sensitivity = 1) {
        return Identity(data, epsilon);
    }

    static addDPcubeNoise(data, epsilon, sensitivity=1) {
        return DPcube(data, epsilon);
    }

    static addMWEMNoise(Q, data, epsilon, sensitivity=1) {
        return MWEM(Q, data, epsilon);
    }

    static addHBNoise(data, epsilon, sensitivity=1) {
        return HB(data, epsilon);
    }

    static addPriveletNoise(data, epsilon, sensitivity=1) {
        return new PriveletEngine().execute(data, epsilon, sensitivity);
    }

    static addDAWANoise(Q, data, epsilon) {
        return new DAWA().execute(Q, data, epsilon);
    }

    static addEFPANoise(data, epsilon, sensitivity=1) {
        return EFPA(data, 1, epsilon);
    }

    static addAHPNoise(data, epsilon, sensitvity=1) {
        return new AHP().execute(data, epsilon, 0.35, 0.85);
    }

    static addPHPNoise(data, epsilon, sensitivity=1) {
        return PHP(data, epsilon);
    }

    static getDataFeatures(data) {
        // 生成包含每个数组特征的对象列表
        // const minVal = Math.min(...data);
        // const maxVal = Math.max(...data);
        // const size = data.length;
        // const maxSignificance = Max_Significance(data); // 假设 Max_Significance 是一个已定义的函数
        // const anomalySignificance = Anomaly_Significance(data); // 假设 Anomaly_Significance 是一个已定义的函数
        // const variance = calculateVariance(data);
        // const mean = calculateMean(data);
        const heavy_tailedness = calculateKurtosis(data);

        return {
            heavy_tailedness: heavy_tailedness,
        };
        function Max_Significance(data) {
            if (data.length < 2) {
                return null; // 如果数组长度不足 2，返回 null
            }

            let first = -Infinity, second = -Infinity;
            let sum = 0;

            // 找到两个最大值并计算数组总和
            for (let num of data) {
                sum += num; // 计算总和
                if (num > first) {
                    second = first;
                    first = num;
                } else if (num > second) {
                    second = num;
                }
            }

            // 计算最大显著性
            const maxSignificance = first / sum + 1 - second / first;
            return maxSignificance;
        }

        function Anomaly_Significance(data) {
            // 计算均值
            const mean = data.reduce((sum, num) => sum + num, 0) / data.length;

            // 计算标准差
            const variance = data.reduce((sum, num) => sum + Math.pow(num - mean, 2), 0) / data.length;
            const std = Math.sqrt(variance);

            // 计算异常显著性
            const diff = std !== 0
                ? Math.max(...data.map(num => Math.abs(num - mean))) / std
                : 0;

            return diff;
        }

        // 计算数组的方差
        function calculateVariance(arr) {
            const mean = calculateMean(arr);
            return arr.reduce((sum, value) => sum + Math.pow(value - mean, 2), 0) / arr.length;
        }

        // 计算数组的平均值
        function calculateMean(arr) {
            return arr.reduce((sum, value) => sum + value, 0) / arr.length;
        }

        
        
    }

    static laplace_DV_P(interval, b) {
        let L = new Laplace(b)
        let p1 = L.laplaceDVCumulativeF(interval[1])
        let p2 = L.laplaceDVCumulativeF(interval[0])
        return p1 - p2
    }

    static deepClone(obj, cache = new WeakMap()) {
        // 如果是基本类型或 null，直接返回
        if (obj === null || typeof obj !== 'object') {
            return obj;
        }

        // 如果已经拷贝过，直接返回缓存的结果
        if (cache.has(obj)) {
            return cache.get(obj);
        }

        // 处理日期对象
        if (obj instanceof Date) {
            return new Date(obj);
        }

        // 处理正则表达式
        if (obj instanceof RegExp) {
            return new RegExp(obj);
        }

        // 处理数组
        if (Array.isArray(obj)) {
            const arrCopy = [];
            cache.set(obj, arrCopy); // 缓存当前对象
            for (const item of obj) {
                arrCopy.push(DPECharts.deepClone(item, cache));
            }
            return arrCopy;
        }

        // 处理普通对象
        const objCopy = {};
        cache.set(obj, objCopy); // 缓存当前对象
        for (const key in obj) {
            if (obj.hasOwnProperty(key)) {
                objCopy[key] = DPECharts.deepClone(obj[key], cache);
            }
        }

        return objCopy;
    }

    binarySearch(left, right, precision, params, target) {
        let func = DPECharts.laplace_DV_P;
        while (right - left >= precision) {
            let mid = (left + right) / 2;
            let f = func(params, mid);
            let flag = func(params, left) < func(params, right);

            if (f < target) {
                if (flag) {
                    left = mid;
                } else {
                    right = mid;
                }
            } else {
                if (flag) {
                    right = mid;
                } else {
                    left = mid;
                }
            }
        }

        if (Math.abs(func(params, (left + right) / 2) - target) > precision) {
            return false;
        } else {
            return parseFloat(((left + right) / 2).toFixed(5));
        }
    }

    DPKnobEpsilonRecommendationFromPrivacy(privacy_target) {
        // 值得细化的一部分是：敏感属性选择 和 敏感程度对隐私预算的推荐
        let AttackTargetType = 'cate' // cat
        if(AttackTargetType === 'num') {
            let scope = privacy_target[0];
        }
        else { // cat
            // 需要大于 0.5 还有待商榷
            let ASP = privacy_target;
            if(/^\d+(\.\d+)?%$/.test(ASP)) {
                ASP = parseFloat(ASP.match(/^(\d+(\.\d+)?)%$/)[1]) / 100;
            }
            let left = 1e-200;
            let right = 10000000;
            let precision = 1e-5
            let b = this.binarySearch(left, right, precision, [0, 0.5],  ASP - 0.5)
            let epsilon = parseFloat((1 / b).toFixed(2))
            // // // console.log(epsilon);
            return epsilon;
        }
    }

    getMetricValue(data, metric) {
        return 0.2
    }

    getEpsilonAchieved(data, metric, type, epsilon, other=null) {
        // let type = metrics_type_map[metric];
        if(type === 'O') {
            return getEpsilonAchieved(data, metric, type, epsilon)
        }
        else if(type === 'T') {
            return getEpsilonAchieved(data, metric, type, epsilon, other)
        }
        else if(type === 'S') {
            return getEpsilonAchieved(data, metric, type, epsilon)
        }
        else if(type === 'V') {
            return getEpsilonAchieved(data, metric, type, epsilon)
        }
    }

    DPKnobEpsilonRecommendationFromUtility(data, metric, utility_target) {
        // let data = [1,2,3,4,5,6]; // 暂时拟定的数据
        let metric_value = this.getMetricValue(data, metric);
        let epsilon;
        // let utility_scope, utility_prop, extra_epsilon;
        //
        // const categories = ["low", "medium", "high"];
        // if (utility_scope !== undefined && typeof utility_scope !== "number" && categories.includes(utility_scope.toLowerCase())) {
        //     utility_scope = '50%';
        // }
        // if(/^\d+(\.\d+)?%$/.test(utility_scope)) {
        //     utility_scope = parseFloat(utility_scope.match(/^(\d+(\.\d+)?)%$/)[1]) / 100;
        // }
        // // 数值的情况不需要 if
        // // else if(!isNaN(utility_scope) && !isNaN(parseFloat(utility_scope))) {
        // //
        // // }
        //
        // // 概率转化为小数
        // if(/^\d+(\.\d+)?%$/.test(utility_prop)) {
        //     utility_prop = parseFloat(utility_prop.match(/^(\d+(\.\d+)?)%$/)[1]) / 100;
        // }
        // // 额外隐私预算转化为小数
        // if(/^\d+(\.\d+)?%$/.test(extra_epsilon)) {
        //     extra_epsilon = parseFloat(extra_epsilon.match(/^(\d+(\.\d+)?)%$/)[1]) / 100;
        // }
        let metric_split = metric.split('_');
        let type = metric_split[1] === 'C' ?  insight_type_map[metric_split[0]][0] : insight_type_map[metric_split[0]][1];
        let input;
        if(type === 'O') {
            let utility_prop = utility_target;
            if(/^\d+(\.\d+)?%$/.test(utility_prop)) {
                utility_prop = parseFloat(utility_prop.match(/^(\d+(\.\d+)?)%$/)[1]) / 100;
            }
            input = [utility_prop]
        }
        else if (type === 'S') {
            let utility_scope = utility_target;
            // if(/^\d+(\.\d+)?%$/.test(utility_scope)) {
            //     utility_scope = parseFloat(utility_scope.match(/^(\d+(\.\d+)?)%$/)[1]) / 100;
            // }

            input = [utility_scope];
        }
        else if (type === 'T') {
            let utility_prop = utility_target.probability;
            if(/^\d+(\.\d+)?%$/.test(utility_prop)) {
                utility_prop = parseFloat(utility_prop.match(/^(\d+(\.\d+)?)%$/)[1]) / 100;
            }

            let utility_scope = utility_target.threshold;
            if(/^\d+(\.\d+)?%$/.test(utility_scope)) {
                utility_scope = parseFloat(utility_scope.match(/^(\d+(\.\d+)?)%$/)[1]) / 100;
            }
            input = [utility_prop, utility_scope];
        }
        else if(type === 'V') {
            let utility_scope = utility_target;
            // if(/^\d+(\.\d+)?%$/.test(utility_scope)) {
            //     utility_scope = parseFloat(utility_scope.match(/^(\d+(\.\d+)?)%$/)[1]) / 100;
            // }
            input = [utility_scope]
        }


        return DPKnobEpsilonRecommendationFromUtility(data, metric, type, input)



    }


    // EpsilonRecommendation(privacy_metrics) {
    //     let sensitivity = 1;
    //     let deltaV = 1; // 不是特别确定的一个点
    //     let epsilon_upper_bound = sensitivity / deltaV * Math.log((n-1)*privacy_metrics / (1-privacy_metrics))
    //     return epsilon_upper_bound;
    // }

    /**
     * 检查效用目标是否达成
     * @param {number|Array|string} achievedValue - 达成的效用值（可能是数字、数组或格式字符串）
     * @param {string} accMetric - 指标名称 (如 "maxID_C")
     * @param {string} typeChar - 类型字符 (O/S/T/V)
     * @returns {boolean} 是否达成
     */
    _checkUtilityAchieved(achievedValue, accMetric, typeChar) {
        // 处理字符串格式的 achievedValue（如 "high similarity (0.13%)"）
        if (typeof achievedValue === 'string') {
            // 使用正则表达式提取括号中的百分数
            const match = achievedValue.match(/\(([\d.]+)%\)/);
            if (match) {
                // 将百分数转换为小数（例如 "0.13" → 0.0013）
                achievedValue = parseFloat(match[1]) / 100;
            } else {
                // 如果无法提取，尝试直接解析为数字
                const parsed = parseFloat(achievedValue);
                if (!isNaN(parsed)) {
                    achievedValue = parsed;
                } else {
                    console.warn('无法解析 achievedValue:', achievedValue);
                    return false;
                }
            }
        }

        // O/T 类型：值越大越好（一致性概率）
        if(typeChar === 'O' || typeChar === 'T') {
            if(Array.isArray(achievedValue)) {
                achievedValue = achievedValue[0] / achievedValue[1];
            }
            // "high" 对应 60% (0.6)
            return achievedValue >= 0.6;
        }
        // S/V 类型：值越小越好（不相似度/误差）
        else if(typeChar === 'S' || typeChar === 'V') {
            if(Array.isArray(achievedValue)) {
                achievedValue = achievedValue[0];
            }
            // "high" 对应 20% (0.2)
            return achievedValue <= 0.2;
        }
        return false;
    }

    AlgorithmRecommendation(dataFeatures, utility_metrics, epsilon) {
        function findClosestIndex(arr, num) {
            let closestIndex = 0;
            let smallestDiff = Math.abs(arr[0] - num);

            arr.forEach((value, index) => {
                const currentDiff = Math.abs(value - num);
                if (currentDiff < smallestDiff) {
                    smallestDiff = currentDiff;
                    closestIndex = index;
                }
            });

            return closestIndex;
        }
        let heavy_tailedness = dataFeatures['heavy_tailedness']
        // 使用原生 JavaScript Fetch 和 Promise 获取每个 utility_metrics 元素对应的 JSON 文件
        let algorithm_list = ['DAWA', 'Privelet', 'MWEM', 'HB', 'DPcube', 'Laplace', 'AHP', 'PHP', 'EFPA'];
        const jsonPromises = utility_metrics.map(metric => {
            let epsilon_list = [0.09, 0.27, 0.45, 0.63, 0.81];
            let heavy_tailedness_list = [-2, -1, 0, 1, 2];
            let epsilon_idx = findClosestIndex(epsilon_list, epsilon);
            let heavy_tailedness_idx = findClosestIndex(heavy_tailedness_list, heavy_tailedness);
            let metricMap = {
                'maxID_C': 'Max_element_C',
                'maxID_S': 'Max_element_significance_S',
                'minID_C': 'Min_element_C',
                'minID_S': 'Min_element_significance_S',
                'outliersID_C': 'Outliers_element_C',
                'outliersID_S': 'Outliers_element_significance_S',
                'skewness_C': 'Skewness_value_C',
                'skewness_S': 'Skewness_value_S',
                'discreteness_C': 'Discreteness_value_C',
                'discreteness_S': 'Discreteness_value_S',
                'heavyTailedness_C': 'Heavy_Tailedness_value_C',
                'heavyTailedness_S': 'Heavy_Tailedness_value_S',
                'rank_C': 'Rank_element_C',
                'rank_S': 'Rank_element_S',
                'maximum_C': 'Max_value_C',
                'maximum_S': 'Max_value_S',
                'minimum_C': 'Min_value_C',
                'minimum_S': 'Min_value_S',
                'outliers_value_C': 'Outliers_value_C',
                'outliers_value_S': 'Outliers_value_S',
                'clustersID_C': 'Clusters_element_C',
                'clustersID_S': 'Clusters_element_significance_S',
                'outlineL2_C': 'MSE_value_C',
                'outlineL2_S': 'MSE_value_S',
                'outlineL1_C': 'MAE_value_C',
                'outlineL1_S': 'MAE_value_S',
            }
            metric = metricMap[metric];

            return fetch(`./app/data/dt_data/v12_${metric}_(${heavy_tailedness_list[heavy_tailedness_idx]})_${epsilon_list[epsilon_idx]}_newDT.json`)
                .then(response => {
                    if (!response.ok) {
                        throw new Error(`HTTP error! status: ${response.status}`);
                    }
                    return response.json();
                })
                .catch(error => {
                    console.error(`无法加载 ${metric}.json`, error);
                    return null;
                });
        });

        return Promise.all(jsonPromises).then(jsonFiles => {
            // 用一个变量保存 JSON 文件的数据
            const jsonData = jsonFiles.filter(file => file !== null);

            // 对每棵决策树进行评估并获取推荐算法及其 FoBA
            let sumList = [0,0,0,0,0,0,0,0,0]
            for(let jd of jsonData) {
                let curD = jd[0]
                for(let i in jd) {
                    sumList[i] += curD[i];
                }
            }
            let maxV = Math.max(...sumList);
            let maxIdx = sumList.indexOf(maxV);
            return algorithm_list[maxIdx];
        });
    }

    isNumeric(value) {
        return !isNaN(value) && !isNaN(parseFloat(value));
    }

    utility_targets_adjust(ut, metric, type) {
        if(ut==='') {
            ut = ['high'];
        }
        if(ut === 'low' || ut === 'medium' || ut === 'high') {
            let utilityTargetAdjustMap = this.utilityTargetAdjustMap[type];
            return utilityTargetAdjustMap[ut][0]
        }
        return ut;

    }
    privacy_targets_adjust(pt) {
        let PLRAdjustMap = this.PLRAdjustMap;
        if(pt === 'low') {
            return PLRAdjustMap[pt];
        } else if(pt === 'medium') {
            return PLRAdjustMap[pt];
        } else if(pt === 'high') {
            return PLRAdjustMap[pt];
        }
        if(/^\d+(\.\d+)?%$/.test(pt)) {
            pt = parseFloat(pt.match(/^(\d+(\.\d+)?)%$/)[1]) / 100;
        }
        return pt;
    }

    compareEffect(curEffect, adjustMap, type) {
        // // console.log('---------------', curEffect)
        if(Array.isArray(curEffect)) {
            curEffect = curEffect[0]/curEffect[1];
        }
        for(let key in adjustMap) {
            let value;
            if(/^\d+(\.\d+)?%$/.test(adjustMap[key][0])) {
                value = parseFloat(adjustMap[key][0].match(/^(\d+(\.\d+)?)%$/)[1]) / 100;
                if(type === 'O' || type === 'T') {
                    value = 1 - value
                }
                if(curEffect < value) {
                    if(type === 'O' || type === 'T') {
                        return key + ` (${((1 - curEffect) * 100).toFixed(2) + '%'})`;
                    }
                    else {
                        return key + ` similarity (${(curEffect * 100).toFixed(2) + '%'})`;
                    }
                }
            }
            else {
                value = adjustMap[key][0];
                if(curEffect < value) {
                    return key + ` (${(curEffect).toFixed(2)})`;
                }
            }

        }
        if(/^\d+(\.\d+)?%$/.test(adjustMap['low'][0])) {
            return 'low' + ` (${(curEffect * 100).toFixed(2) + '%'})`;
        }
        else {
            return 'low' + ` (${(curEffect).toFixed(2)})`;
        }
    }
    
    changeStr(str, rawStr, type, state=null) {
        // // console.log('--------',  str, rawStr);
        let vague_list = ['low', 'medium', 'high'];
        if (/^\d+(\.\d+)?%$/.test(rawStr)) {
            if(Array.isArray(str)) {
                return [(str[0] / str[1]).toFixed(2) + '%', rawStr]
            }
            if(type === 'O' || type === 'T') {
                str = 1-str;
            }
            return [(str * 100).toFixed(2) + '%', rawStr];
        }
        if (vague_list.includes(rawStr)) {
            if(Array.isArray(str)) {
                if (str[1] === 0 || str[1] === Infinity) {
                    str = 0;
                }
                else {
                    str = str[0] / str[1];
                }
            }
            // if(state !== null) {
            //     if(state === 0 && vague_list.indexOf(rawStr)>=1) {
            //         return vague_list[vague_list.indexOf(rawStr)-1]
            //     }
            // }
            if(type === 'S' || type === 'V') {
                rawStr = rawStr + ` similarity (${this.utilityTargetAdjustMap[type][rawStr][0]})`;
            }
            else {
                rawStr = rawStr + ` (${this.utilityTargetAdjustMap[type][rawStr][0]})`;
            }
            let vagueValue = this.compareEffect(str, this.utilityTargetAdjustMap[type], type);
            return [vagueValue, rawStr]
        }
        if(Array.isArray(str)) {
            return [str[0].toFixed(2), rawStr];
        }
        else {
            return [str.toFixed(2), rawStr];
        }
    }

    dpSettingAnalysis(dpSettings, data) {
        // 返回变量
        for(let [i, d] of Object.entries(data)) {
            if (typeof d[0] === 'object') {
                data[i] = data[i].map(d => d.value);
            }
        }
        let epsilon;
        let spec_utility_metrics = [];
        let epsilon_utility_targets = {};
        let epsilon_utility_achieved = {};
        let privacy_target_level = {};
        let ADS = {}, PRD = {}, URD = {};
        // ========== 新增: 评估未定义的 metrics，使用 "high" 默认值 ==========
        let URD_extra = {};
        let URD_extra_meta = {};
        if(dpSettings === undefined) {
            epsilon = 0.2;
            spec_utility_metrics = this.AllMetrics;
        }
        else {
            // 输入变量拆解
            privacy_target_level = dpSettings['privacy'];
            let privacy_epsilon_list = [];
            if(privacy_target_level === undefined || privacy_target_level === '') {
                privacy_target_level = []
                privacy_epsilon_list.push(0.2);
            }
            privacy_epsilon_list = []
            for(let privacy_target of privacy_target_level) {
                // 确定 epsilon 的部分
                // -- 隐私目标获取隐私预算
				let cur_privacy_epsilon_list = [];
				let targetInformation = privacy_target['target']['attr']; // 如果没有设置 targetInformation 的情况
                if(targetInformation === undefined) {
                    targetInformation = 'Income'
                }
                ADS[targetInformation] = {};
                PRD[targetInformation] = {};
                let privacy_target_keys = Object.keys(privacy_target);
                if(privacy_target_keys.indexOf('target') !== -1) {
                    privacy_target_keys.splice(privacy_target_keys.indexOf('target'), 1);
                }
                // if(privacy_target_keys.indexOf('targetGroup') !== -1) {
                //     privacy_target_keys.splice(privacy_target_keys.indexOf('targetGroup'), 1);
                // }
                
                for(let key of privacy_target_keys) {
                    let privacy_epsilon;
                    let privacy_target_level_type = key;
                    let privacy_target_level_value = privacy_target[key];
                    let achieved_privacy_target = ""
                    if(privacy_target_level_type === 'privacyBudget') {
                        if(this.isNumeric(privacy_target_level_value)) {
                            privacy_epsilon = parseFloat(privacy_target_level_value);
                            // achieved_privacy_target = privacy_epsilon;
                        }
                        else {
                            privacy_epsilon = this.privacyBudgetVagueMap[privacy_target_level_value];
                            // achieved_privacy_target = privacy_target_level_value;
                        }

                    } else if(privacy_target_level_type === 'attackSuccRate') {
                        let privacy_target_level_value_adj = this.privacy_targets_adjust(privacy_target_level_value);
                        privacy_epsilon = this.DPKnobEpsilonRecommendationFromPrivacy(privacy_target_level_value_adj);
                        // achieved_privacy_target = (DPECharts.laplace_DV_P([0, 0.5], 1/privacy_epsilon)*100).toFixed(2) + '%';
                    } else if(privacy_target_level_type === 'level') {
                        if(privacy_target_level_value === 'low') {
                            privacy_epsilon = 1.0;
                        }
                        else if(privacy_target_level_value === 'medium') {
                            privacy_epsilon = 0.5;
                        } else {
                            privacy_epsilon = 0.1;
                        }
                        // achieved_privacy_target = privacy_target_level_value;
                    }
                    privacy_epsilon_list.push(privacy_epsilon);
                    cur_privacy_epsilon_list.push(privacy_epsilon)
                    // PRD[targetInformation][key] = [1, achieved_privacy_target, privacy_target_level_value];
                }
                let cur_privacy_epsilon = Math.min(...cur_privacy_epsilon_list);
                ADS[targetInformation]['Privacy budget'] = cur_privacy_epsilon;
                for(let key of privacy_target_keys) {
                    let privacy_epsilon;
                    let privacy_target_level_type = key;
                    let privacy_target_level_value = privacy_target[key];
                    let achieved_privacy_target = ""
                    let vagueList = ['low', 'medium', 'high'];
                    if(privacy_target_level_type === 'privacyBudget') {
                        if(this.isNumeric(privacy_target_level_value)) {
                            achieved_privacy_target = cur_privacy_epsilon;
                        }
                        else {
                            if(cur_privacy_epsilon <= 0.1) {
                                achieved_privacy_target = `low (${cur_privacy_epsilon})`;
                            }
                            else if(cur_privacy_epsilon <= 0.5) {
                                achieved_privacy_target = `medium (${cur_privacy_epsilon})`;
                            }
                            else {
                                achieved_privacy_target = `high (${cur_privacy_epsilon})`;
                            }
                            // achieved_privacy_target = privacy_target_level_value + ` (${cur_privacy_epsilon})`;
                        }

                    } else if(privacy_target_level_type === 'attackSuccRate') {
                        let percent = DPECharts.laplace_DV_P([0, 0.5], 1/cur_privacy_epsilon);
                        achieved_privacy_target = (percent*100+50).toFixed(2) + '%';
                        if(vagueList.includes(privacy_target_level_value)) {
                            let curLevel = '';
                            if(percent >= 0.62) {
                                curLevel = 'high'
                            } else if(percent > 0.56) {
                                curLevel = 'medium'
                            } else {
                                curLevel = 'low'
                            }
                            achieved_privacy_target = `${curLevel} (${achieved_privacy_target})`
                        }
                    } else if(privacy_target_level_type === 'level') {
                        if(cur_privacy_epsilon <= 0.1) {
                            achieved_privacy_target = `high (privacy budget = ${cur_privacy_epsilon})`;
                        }
                        else if(cur_privacy_epsilon <= 0.5) {
                            achieved_privacy_target = `medium (privacy budget = ${cur_privacy_epsilon})`;
                        }
                        else {
                            achieved_privacy_target = `low (privacy budget = ${cur_privacy_epsilon})`;
                        }
                        // achieved_privacy_target = privacy_target_level_value;
                    }

                    if(vagueList.includes(privacy_target_level_value)) {
                        if(privacy_target_level_type === 'privacyBudget') {
                            privacy_target_level_value += ` (${this.privacyBudgetVagueMap[privacy_target_level_value]})`;
                        }
                        else if(privacy_target_level_type === 'attackSuccRate') {
                            privacy_target_level_value += ` (${this.PLRAdjustMap[privacy_target_level_value]})`
                        }
                        // level
                        else{
                            if(privacy_target_level_value === 'low') {
                                privacy_target_level_value += ` (privacy budget = ${this.privacyBudgetVagueMap['high']})`;
                            }
                            else if(privacy_target_level_value === 'high') {
                                privacy_target_level_value += ` (privacy budget = ${this.privacyBudgetVagueMap['low']})`;
                            }
                            else {
                                privacy_target_level_value += ` (privacy budget = ${this.privacyBudgetVagueMap[privacy_target_level_value]})`;
                            }
                        }
                    }


                    PRD[targetInformation][key] = [1, achieved_privacy_target, privacy_target_level_value];
                }



                // // console.log(privacy_epsilon_list)
								 //Math.min(...privacy_epsilon_list);
            }
            // 这里加上 information 之后还需要进行优化
            let privacy_epsilon = Math.min(...privacy_epsilon_list);

            let utility_epsilon_list = [];
            let utility_target_metrics = dpSettings['utility'];
            for(let utility_target of utility_target_metrics) {
                // utility_epsilon get start
                let utility_epsilon;

                let keys = Object.keys(utility_target);
                if(!keys.includes('insight')) {
                    // // // console.log('xxxxxxxxxx')
                }
                else {

                    keys.splice(keys.indexOf('insight'), 1);
                    // console.log(keys)
                    for(let metric_type of keys) {
                        if(utility_target[metric_type] === '') {
                            utility_target[metric_type] = 'high';
                        }
                        // console.log(utility_target)
                        let acc_metric = `${utility_target['insight']['type']}_${metric_type[0].toUpperCase()}`;
                        // console.log(acc_metric)
                        spec_utility_metrics.push(acc_metric);
                        let metric_split = acc_metric.split('_');
                        let type = metric_split[1] === 'C' ?  insight_type_map[metric_split[0]][0] : insight_type_map[metric_split[0]][1];

                        let cur_utility_target;
                        // if(metric_split[1] === 'C') {
                        //     if(/^\d+(\.\d+)?%$/.test(utility_target[metric_type])) {
                        //         cur_utility_target = (100 - parseFloat(utility_target[metric_type].match(/^(\d+(\.\d+)?)%$/)[1])).toFixed(2) + '%'
                        //     }
                        //     else {
                        //         cur_utility_target = utility_target[metric_type]
                        //     }
                        // } else {
                        cur_utility_target = utility_target[metric_type];
                        // }

                        let epsilon_utility_target = this.utility_targets_adjust(cur_utility_target, acc_metric, type);
                        let epsilon = -1;
                        for(let d of data) {
                            let temp = this.DPKnobEpsilonRecommendationFromUtility(d, acc_metric, epsilon_utility_target);
                            epsilon = Math.max(epsilon, temp);
                        }
                        // // console.log('utility recommend:', epsilon, privacy_epsilon);
                        utility_epsilon_list.push(epsilon);
                        
                        let eut;
                        if(type === 'T') {
                            let scope = 0.5//utility_target[metric_type];
                            // if(/^\d+(\.\d+)?%$/.test(scope)) {
                            //     scope = parseFloat(scope.match(/^(\d+(\.\d+)?)%$/)[1]) / 100;
                            //  }
                            eut = 1.0
                            for(let d of data) {
                                let temp = this.getEpsilonAchieved(d, acc_metric, type, privacy_epsilon, scope)[0]
                                eut = Math.min(temp, eut);
                            }
                            [eut, cur_utility_target] = this.changeStr(eut, cur_utility_target, type)
                        }
                        else {
                            eut = 0.0
                            if(acc_metric == 'rank_S') {
                                console.log('xxxxxxxx');
                                
                            }
                            for(let d of data) {
                                let temp = this.getEpsilonAchieved(d, acc_metric, type, privacy_epsilon)
                                if(temp.length === 1) {
                                    temp = temp[0]
                                }
                                if(temp.length === 2) {
                                    if(!Array.isArray(eut)) {
                                        eut = [0, 0]
                                    }
                                    if(temp[0] > eut[0]) {
                                        eut = temp
                                    }
                                }
                                else {
                                    eut = Math.max(temp, eut);
                                }
                            }


                            [eut, cur_utility_target] = this.changeStr(eut, cur_utility_target, type, ) //epsilon > privacy_epsilon ? 0 : 1
                        }
                        // console.log(epsilon, privacy_epsilon)
                        URD[acc_metric] = [epsilon > privacy_epsilon ? 0 : 1 ,cur_utility_target, eut];
                    }
                    // // console.log(URD)
                }

                // if(Object.keys(epsilon_utility_targets).length !== 0) {
                //     let epsilon_list = [];
                //     for(let key in epsilon_utility_targets) {
                //         let epsilon_utility_target = this.utility_targets_adjust(epsilon_utility_targets[key], key);
                //         let re_epsilon = this.DPKnobEpsilonRecommendationFromUtility(data, key, epsilon_utility_target);
                //         epsilon_list.push(re_epsilon);
                //     }
                //     utility_epsilon = Math.min(...epsilon_list);
                // }
                // utility_epsilon get end
            }
            let utility_epsilon = Math.min(...utility_epsilon_list);
            console.log(utility_epsilon)

            // ========== 新增: 识别用户未定义的 insight ==========
            let userDefinedInsights = new Set();
            if(utility_target_metrics) {
                for(let utility_target of utility_target_metrics) {
                    if(utility_target && utility_target['insight']) {
                        userDefinedInsights.add(utility_target['insight']['type']);
                    }
                }
            }

            // 生成所有可能的 metric-type 组合
            let allPossibleMetrics = [];
            for(let metric of this.AllMetrics) {
                let insight_types = insight_type_map[metric];
                if(!insight_types) continue;

                for(let type_char of insight_types) {
                    let metric_type = metric_type_Map[type_char];
                    let acc_metric = `${metric}_${metric_type}`;
                    allPossibleMetrics.push({
                        baseMetric: metric,
                        typeChar: type_char,
                        accMetric: acc_metric
                    });
                }
            }

            // 筛选出未定义的 metrics
            let undefinedMetrics = allPossibleMetrics.filter(m =>
                !userDefinedInsights.has(m.baseMetric)
            );



            for(let um of undefinedMetrics) {
                let default_target = 'high';
                let epsilon_utility_target = this.utility_targets_adjust(
                    default_target,
                    um.accMetric,
                    um.typeChar
                );

                // 使用推荐的 privacy_epsilon 评估
                let eut;
                let cur_utility_target = default_target;

                if(um.typeChar === 'T') {
                    let scope = 0.5;
                    eut = 1.0;
                    for(let d of data) {
                        let temp = this.getEpsilonAchieved(d, um.accMetric, um.typeChar, privacy_epsilon, scope)[0];
                        eut = Math.min(temp, eut);
                    }
                    if(Number.isNaN(eut)) {
                        console.log('aaaaaaaaaaaaaaaaaaaaa'); 
                    }
                    [eut, cur_utility_target] = this.changeStr(eut, cur_utility_target, um.typeChar);

                } else {
                                    if(um.accMetric == 'minimum_S' || um.accMetric == 'minID_S') {
                    console.log('xxxxxxxx');   
                }
                    eut = 0.0;
                    console.log(um.accMetric);

                    for(let d of data) {
                        let temp = this.getEpsilonAchieved(d, um.accMetric, um.typeChar, privacy_epsilon);
                        if(temp.length === 1) {
                            temp = temp[0];
                        }
                        if(temp.length === 2) {
                            if(!Array.isArray(eut)) {
                                eut = [0, 0];
                            }
                            if(temp[0] > eut[0]) {
                                eut = temp;
                            }
                        } else {
                            eut = Math.max(temp, eut);
                        }
                    }
                    [eut, cur_utility_target] = this.changeStr(eut, cur_utility_target, um.typeChar);

                }

                // 判断是否达成目标
                eut = eut.replaceAll('Infinity', '100')
                if(Number.isNaN(eut)) {
                    console.log('aaaaaaaaaaaaaaaaaaaaa'); 
                }
                if(um.accMetric == 'rank_S') {
                    console.log('xxxxxxxx');   
                }
                eut = eut.replaceAll('-', '')
                // console.log(eut)
                let isAchieved = this._checkUtilityAchieved(eut, um.accMetric, um.typeChar);

                URD_extra[um.accMetric] = [isAchieved ? 1 : 0, cur_utility_target, eut];
                URD_extra_meta[um.accMetric] = {
                    isUserDefined: false,
                    defaultTarget: 'high',
                    baseMetric: um.baseMetric,
                    metricType: um.typeChar
                };
                
                
            }
            console.log(URD_extra_meta);
            
            console.log(URD_extra);
            // get utility achieved
            // for(let key in epsilon_utility_targets) {
            //     let type = metrics_type_map[key];
            //     if(type === 'T') {
            //         if(/^\d+(\.\d+)?%$/.test(epsilon_utility_targets[key][1])) {
            //             epsilon_utility_targets[key][1] = parseFloat(epsilon_utility_targets[key][1].match(/^(\d+(\.\d+)?)%$/)[1]) / 100;
            //         }
            //         epsilon_utility_achieved[key] = this.getEpsilonAchieved(data, key, privacy_epsilon, epsilon_utility_targets[key][1])
            //     }
            //     else {
            //         epsilon_utility_achieved[key] = this.getEpsilonAchieved(data, key, privacy_epsilon)
            //     }
            //
            // }


            if(utility_epsilon === undefined) {
                epsilon = privacy_epsilon;
            }
            else if(utility_epsilon <= privacy_epsilon) {
                epsilon = privacy_epsilon;
            } else {
                epsilon = ['None', privacy_epsilon, utility_epsilon] // 表示无法同时满足目标
            }

            // 确定感兴趣的 效用指标 的部分
            if(utility_target_metrics === undefined) {
                spec_utility_metrics = this.AllMetrics;
            }
            // else {
            //     // 效用指标
            //
            //     let specs = utility_target_insights;
            //     if(specs !== undefined) {
            //         for (let spec of specs) {
            //             // 分析任务
            //             for (let metric of this.AnalysisTask2MetricsMap[spec]) {
            //                 spec_utility_metrics.push(metric);
            //             }
            //         }
            //     }
            // } // Over 确定感兴趣的 效用指标 的部分

        }
        // console.log(URD_extra)
        return [epsilon, spec_utility_metrics, privacy_target_level, epsilon_utility_targets, epsilon_utility_achieved, [ADS, PRD, URD], URD_extra, URD_extra_meta]
    }

    DPOption(option, algorithm, epsilon, dataIdx = null) {
        // ========== DEBUG START ==========
        // console.log('='.repeat(80));
        // console.log('DPOption Function Called');
        // console.log('='.repeat(80));
        // console.log('Input Parameters:');
        // console.log('  - algorithm:', algorithm);
        // console.log('  - epsilon:', epsilon);
        // console.log('  - dataIdx:', dataIdx);
        // console.log('  - option (original):', JSON.stringify(option, null, 2));
        // console.log('-'.repeat(80));
        // ========== DEBUG END ==========
        
        option = DPECharts.deepClone(option);
        
        // ========== DEBUG START ==========
        // console.log('After deepClone:');
        // console.log('  - option (cloned):', JSON.stringify(option, null, 2));
        // console.log('-'.repeat(80));
        // ========== DEBUG END ==========
        
        // 一、存在 dataset 的情况
        if(option.dataset !== undefined) {
            // ========== DEBUG START ==========
            // console.log('Branch: option.dataset is defined');
            // console.log('  - dataset:', JSON.stringify(option.dataset, null, 2));
            // ========== DEBUG END ==========
            // 考虑一个 dataset 的情况
            let dataset = option.dataset;
            
            // ========== DEBUG START ==========
            // console.log('  - dataset.length:', dataset.length);
            // ========== DEBUG END ==========
            
            if(dataset.length === 1) {
                // ========== DEBUG START ==========
                // console.log('  Sub-branch: dataset.length === 1');
                // console.log('  Adding transform to dataset...');
                // ========== DEBUG END ==========
                
                // 1. 添加 transform
                dataset.push({
                    transform: {
                        type: 'units:dp',
                        config: {epsilon, algorithm}
                    }
                })
                
                // ========== DEBUG START ==========
                // console.log('  Transform added:', JSON.stringify(dataset[1], null, 2));
                // ========== DEBUG END ==========
                
                // let dataLen;
                // 2. 添加 datasetIndex
                let series = option.series;
                
                // ========== DEBUG START ==========
                // console.log('  Updating series datasetIndex...');
                // console.log('  - series count:', series.length);
                // ========== DEBUG END ==========
                
                for (let v of series) {
                    v['datasetIndex'] = 1;
                }
                
                // ========== DEBUG START ==========
                // console.log('  Series updated:', JSON.stringify(series, null, 2));
                // ========== DEBUG END ==========
            }
            else {
                // ========== DEBUG START ==========
                // console.log('  Sub-branch: dataset.length > 1');
                // console.log('  - dataIdx:', dataIdx);
                // ========== DEBUG END ==========
                
                let entries = dataIdx === null ? dataset : [dataset[dataIdx]];
                
                // ========== DEBUG START ==========
                // console.log('  - entries to process:', entries.length);
                // ========== DEBUG END ==========
                
                for(let d of entries) {
                    // ========== DEBUG START ==========
                    // console.log('  Processing entry:', JSON.stringify(d, null, 2));
                    // ========== DEBUG END ==========
                    
                    if(d.transform !== undefined) {
                        // ========== DEBUG START ==========
                        // console.log('    Entry has transform');
                        // console.log('    - transform type:', typeof d.transform);
                        // ========== DEBUG END ==========
                        
                        if(typeof d.transform === 'object') {
                            d.transform = [d.transform, {
                                type: 'units:dp',
                                config: {epsilon, algorithm}
                            }]
                            
                            // ========== DEBUG START ==========
                            // console.log('    Transform updated:', JSON.stringify(d.transform, null, 2));
                            // ========== DEBUG END ==========
                        }
                    }
                }
            }
        }
        // 二、不存在 dataset 的情况
        else {
            // ========== DEBUG START ==========
            // console.log('Branch: option.dataset is undefined');
            // console.log('Processing series data directly...');
            // ========== DEBUG END ==========
            let series = option.series;
            
            // ========== DEBUG START ==========
            // console.log('  - series is Array:', Array.isArray(series));
            // ========== DEBUG END ==========
            
            if(Array.isArray(series)) {
                // ========== DEBUG START ==========
                // console.log('  Processing series array, count:', series.length);
                // ========== DEBUG END ==========
                
                for (let [seriesIdx, v] of series.entries()) {
                    // ========== DEBUG START ==========
                    // console.log(`  Processing series[${seriesIdx}]:`, v.name || 'unnamed');
                    // console.log(`    - data length:`, v['data'] ? v['data'].length : 0);
                    // ========== DEBUG END ==========
                    
                    let values = v['data'].map(d => d.value?d.value:d);
                    
                    // ========== DEBUG START ==========
                    // console.log(`    - extracted values:`, values);
                    // ========== DEBUG END ==========
                    let sensitivity = 1;
                    let noisy_values;
                    if(Array.isArray(values[0])) {
                        noisy_values = values.map(value => getNoisyValues(algorithm, value, epsilon, sensitivity));
                        noisy_values = noisy_values.map(d => d.map(x => Math.round(x * 100) / 100));
                    }
                    else {
                        noisy_values = getNoisyValues(algorithm, values, epsilon, sensitivity);
                        noisy_values = noisy_values.map(d => Math.round(d * 100) / 100);
                    }
                    
                    
                    // ========== DEBUG START ==========
                    // console.log(`    - noisy_values (raw):`, noisy_values);
                    // ========== DEBUG END ==========
                    
                    if(noisy_values === undefined) {
                        // ========== DEBUG START ==========
                        console.warn(`    WARNING: noisy_values is undefined for series[${seriesIdx}]`);
                        // ========== DEBUG END ==========
                    }
                    
                    // ========== DEBUG START ==========
                    // console.log(`    - noisy_values (rounded):`, noisy_values);
                    // ========== DEBUG END ==========
                    
                    let idx = 0;
                    v['data'] = v['data'].map(d => {
                        if (typeof d === "object") {
                            d['value'] = noisy_values[idx];
                            idx += 1;
                            return d;
                        } else {
                            return noisy_values[idx++];
                        }
                    })
                    
                    // ========== DEBUG START ==========
                    // console.log(`    - updated data:`, v['data']);
                    // ========== DEBUG END ==========
                }
            }
            else {
                let seriesData = series.data;
                let values = seriesData.map(d => d.value?d.value:d);
                let sensitivity = 1;
                let noisy_values = getNoisyValues(algorithm, values, epsilon, sensitivity);
                noisy_values = noisy_values.map(d => Math.round(d * 100) / 100);
                let idx = 0;
                series.data = seriesData.map(d => {
                    if (typeof d === "object") {
                        d['value'] = noisy_values[idx++];
                        return d;
                    } else {
                        return noisy_values[idx++];
                    }
                })

            }
        }
        return option;
    }

    runEChartsWithoutRendering(option) {
        // 创建一个隐藏的 div
        const hiddenDiv = document.createElement('div');
        hiddenDiv.style.display = 'none'; // 设置为不显示
        document.body.appendChild(hiddenDiv); // 添加到 body 中

        // 初始化 ECharts 实例
        const chartInstance = echarts.init(hiddenDiv);

        // 设置 option
        chartInstance.setOption(option);

        // 返回 ECharts 实例，方便后续操作
        return chartInstance;
    }

    // 声明式语法处理函数
    async render(options, draw=true) {
        recordedData = []
        options = JSON.parse(JSON.stringify(options));
        let dpSettings = options.dpSettings;
				let MESS = [];
				let ADS = {}, PRD = {}, URD = {};
        if(dpSettings === undefined) {
            const chart = this.chart;
            // // // console.log(options)
            chart.setOption(options);
        }
        else {
            // let epsilon = this.DPKnobEpsilonRecommendation(dpSettings['privacy_metrics']);
            let sensitivity = 1;
            let algorithm;
            let temp_dpSettings = JSON.parse(JSON.stringify(dpSettings));
            let temp_epsilon = 0.2 //this.dpSettingAnalysis(temp_dpSettings, [[1,2,3,4]])[0] * 0.1;

            // option 中的数据探索功能
            // 首先仍然是需要区分 dataset 和 option
            // 如果是 dataset, 需要查看 series 中使用的 datasetIdx, 找到对应的 如果有 transform
            // 理论上, 是不是只要执行并保存数据就好了呢????
            let temp_options = this.DPOption(options, 'EFPA', temp_epsilon);
            let chartInstance = this.runEChartsWithoutRendering(temp_options);

            return new Promise(resolve => {
                chartInstance.on('finished', async () => {
                    // // // console.log(recordedData);
                    let finalData = []
                    let transformIdxMap = {};
                    let transformIdxList = [];
                    let dataset = options.dataset;
                    let t = 0;
                    if(dataset !== undefined) {
                        for (let [idx, d] of Object.entries(dataset)) {
                            if (d.transform !== undefined) {
                                transformIdxMap[idx] = t++;
                                transformIdxList.push(idx);
                            }
                        }
                    }

                    let series = options.series;
                    for (let s of series) {
                        let datasetIdx = s['datasetIndex'];
                        if(datasetIdx !== undefined) {
                            let newIdx = transformIdxMap[datasetIdx];
                            if (newIdx !== undefined) {
                                finalData.push(recordedData[newIdx])
                            } else {
                                finalData.push(dataset[datasetIdx]);
                            }
                        }
                        else if(s['data'] !== undefined) {
                            finalData.push(s['data']);
                        }
                    }
                    // epsilon(暂时固定为 0.5) --> finalData --> algorithm
                    // finalData --> epsilon
                    //
                    // for(let data of finalData) {
                    let tempFinalData = JSON.parse(JSON.stringify(finalData));
                    // console.log(tempFinalData)

                    let [epsilon, spec_utility_metrics, privacy_target_level, epsilon_utility_targets, epsilon_utility_achieved, MESS, URD_extra, URD_extra_meta] = this.dpSettingAnalysis(dpSettings, tempFinalData)
                    // // console.log(privacy_target_level)
                    if(Array.isArray(epsilon)) { // 不同时满足两个目标
                        privacy_target_level['type'] = privacy_target_level['type'] === 'value' ? 'privacy_level' : privacy_target_level['type']
                        // options['graphic'][1]['style']['text'] = `Current privacy budget(ε): ${epsilon[1]}` +
                        //   `\nPrivacy target: ${privacy_target_level['type']} = ${privacy_target_level['value']} is met` +
                        //   `\nUtility target is not met`
                        for(let metric of Object.keys(epsilon_utility_targets)) {
                            let type = metrics_type_map[metric];
                            let first_param;
                            let second_param;
                            if(type === 'O' || type === 'T') {
                                first_param = 'percent';
                            }
                            else if(type === 'S' || type === 'V') {
                                first_param = 'scope';
                            }
                            if(type === 'T') {
                                second_param = 'scope'
                                // options['graphic'][1]['style']['text'] += `\n${metric} ${first_param} was expected to achieve ${epsilon_utility_targets[metric][0]}, but only achieved ${epsilon_utility_achieved[metric][0].toFixed(2)}`;
                                // options['graphic'][1]['style']['text'] += `\n${metric} ${second_param} was expected to achieve ${epsilon_utility_targets[metric][1]}, but only achieved ${epsilon_utility_achieved[metric][1].toFixed(2)}`;
                            }
                            else {
                                let inList = ['low', 'medium', 'high']
                                let extraMess = ''
                                if(inList.includes(epsilon_utility_targets[metric][0])) {
                                    extraMess = '(' + this.utilityTargetAdjustMap[type][epsilon_utility_targets[metric][0]] + ')';
                                }
                                let achieved = Math.round(parseFloat(epsilon_utility_achieved[metric][0].toFixed(2))*100)+'%'
                                // options['graphic'][1]['style']['text'] += `\n${metric} ${first_param} was expected to achieve ${epsilon_utility_targets[metric][0]} ${extraMess}, but only achieved ${achieved}`;
                            }
                        }
                        // options['title']['text'] += `|privacy_ε:${epsilon[1]};utility_ε:${epsilon[2]}|`
                        epsilon = epsilon[1];
                    }
                    else {
                        privacy_target_level['type'] = privacy_target_level['type'] === 'value' ? 'privacy_level' : privacy_target_level['type']
                        // options['graphic'][1]['style']['text'] = `Current privacy budget(ε): ${epsilon}` +
                        //   `\nPrivacy target: ${privacy_target_level['type']} = ${privacy_target_level['value']} is met` +
                        //   `\nUtility target is met`
                    }
                    // }

                    // // // console.log(finalData);
                    let epsilon_part = epsilon;
                    // // console.log(0.1)
                    for (let [dataIdx, data] of Object.entries(finalData)) {
                        let dataFeatures = DPECharts.getDataFeatures(data);
                        let noisyCounts = data;

                        algorithm = await this.AlgorithmRecommendation(dataFeatures, spec_utility_metrics, epsilon);
                        let test_algorithm = await this.AlgorithmRecommendation(dataFeatures, ['maxID_C', 'outlineL1_S'], epsilon);
                        // console.log(test_algorithm)
                        // algorithm = 'Laplace';
                        let targetInformationList = Object.keys(MESS[0]);
                        if(targetInformationList[dataIdx] === undefined) {
                            targetInformationList[dataIdx] = 'Laplace';
                        }
                        else {
                            MESS[0][targetInformationList[dataIdx]]['DP mechanism'] = algorithm;
                        }
                        options = this.DPOption(options, algorithm, epsilon_part, transformIdxList[dataIdx]);
                    }



                    // Step 4: 使用 ECharts 渲染图表
                    const chart = this.chart;
                    // // console.log(options)
                    // // // console.log(recordedNoiseData)
                    // let errorData = getErrorData(finalData[0], epsilon, algorithm);
                    // let errorBarOptions = addErrorBarToBarChart(options, errorData);
                    // options['title']['text'] += `|${epsilon}-${algorithm}|`
                    if(draw) {
                        // console.log('xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx')
                        chart.setOption(options);
                    }
                    // 返回 MESS 和额外的未定义指标数据
                    resolve({ MESS, URD_extra, URD_extra_meta })

                });

            })
        }

    }
}

function initFeedbackContainer() {
  // 如果容器不存在则创建
  if (!document.querySelector('.feedback-container')) {
    const container = document.createElement('div');
    container.className = 'feedback-container';

    // 创建容器结构
    container.innerHTML = `
<!--      <div class="control-buttons">-->
<!--        <button class="update-btn">默认状态</button>-->
<!--        <button class="update-btn">更新状态</button>-->
<!--      </div>-->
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
        <button id="executeBtn">Proceed</button>
<!--        <div class="content-section">-->
<!--          <div class="section-content" style="font-size: 14px">Achieve effect better or worse than user goal</div>-->
<!--        </div>-->

      </div>
    `;

    // 插入到文档中
    document.body.appendChild(container);

  requestAnimationFrame(() => {
      document.getElementById('executeBtn').addEventListener('click', () => {
          const button = document.getElementById("executeBtn");
          button.disabled = true;
          button.style.backgroundColor = "#cccccc"; // 灰色背景
          // this.classList.toggle("clicked");
          try {
              // 获取配置
              const echartsOption = JSON.parse(echartsEditor.getValue());
              const privacyOptions = JSON.parse(editor1.value);
              echartsOption.dpSettings = privacyOptions;
              // 更新图表
              myChart.render(echartsOption)
              //     .then(MESS => {
              //     updateContent(MESS)
              // });
              // }



          } catch (e) {
              alert('配置解析错误: ' + e.message);
          }
      });
  });

    // 添加事件监听
    // container.querySelectorAll('.update-btn').forEach((btn, index) => {
    //   btn.addEventListener('click', () => updateContent(index ? 'update' : 'default'));
    // });

    // 注入样式
    if (!document.getElementById('feedback-styles')) {
      const style = document.createElement('style');
      style.id = 'feedback-styles';
      style.textContent = `
        .feedback-container {
          width: 400px;
          margin-left: 20px;
          padding: 15px;
          border: 1px solid #ddd;
          // background: #f8f9fa;
          // border-radius: 12px;
          // box-shadow: 0 4px 6px rgba(0, 0, 0, 0.05);
          font-family: 'Segoe UI', Arial, sans-serif;
   
        }
        .content-wrapper {
          display: flex;
          flex-direction: column;
          gap: 20px;
        }
        .content-section {
          background: white;
          border-radius: 8px;
          padding: 10px;
          border: 1px solid #e9ecef;
          transition: transform 0.2s ease;
        }
        .content-section:hover {
          transform: translateY(-2px);
        }
        .section-title {
          color: #2c3e50;
          margin: 0 0 15px 0;
          padding-bottom: 10px;
          border-bottom: 2px solid #3498db;
          font-size: 20px;
          font-weight: 600;
        }
        .section-content {
          color: #495057;
          line-height: 1.6;
          font-size: 18px;
          white-space: pre-wrap;
        }
        .control-buttons {
          text-align: right;
          margin-bottom: 20px;
        }
        .dynamic-image {
          width: 15px;
          position: relative;
          top: 2px;
        }
        // .update-btn {
        //   background: #3498db;
        //   color: white;
        //   border: none;
        //   padding: 8px 16px;
        //   border-radius: 5px;
        //   cursor: pointer;
        //   transition: background 0.3s ease;
        //   margin-left: 10px;
        // }
        // .update-btn:hover {
        //   background: #2980b9;
        // }
      `;
      document.head.appendChild(style);
    }
  }
}

// 内容更新逻辑
function updateContent(MESS, URD_extra = null, URD_extra_meta = null) {
  // 处理新的返回格式 { MESS, URD_extra, URD_extra_meta }
  let actualMESS = MESS;
  if (MESS && typeof MESS === 'object' && MESS.MESS) {
    actualMESS = MESS.MESS;
    URD_extra = MESS.URD_extra;
    URD_extra_meta = MESS.URD_extra_meta;
  }

  let [ADS, PRD, URD] = actualMESS;
	let ADS_str = '';
	let idx = 1;
	for(let PI in ADS) {
		ADS_str += `Target information${idx}: ${PI} <br>`;
		idx += 1;
		for(let key in ADS[PI]) {
			ADS_str += `    ${key}: ${ADS[PI][key]} <br>`;
		}
	}
	ADS_str = ADS_str.slice(0, -4);

	let PRD_str = '';
	idx = 1
	for(let PI in PRD) {
		PRD_str += `Target information${idx}: ${PI} <br>`;
		idx += 1;
		for(let key in PRD[PI]) {
			// 添加 icon 标识的代码
			// PRD[PI][key][0]
      let imgStr = `<img class="dynamic-image" src="${PRD[PI][key][0]===1 ? 'app/assets/report-state/1.png' : 'app/assets/report-state/0.png'}" alt="">`;
      let compare_str = PRD[PI][key][0] === 0 ? 'worse than' : 'better than'
      if(`${PRD[PI][key][1]}` === `${PRD[PI][key][2]}`) {
          compare_str = "same as"
      }
			PRD_str += `${imgStr} ${key}: ${PRD[PI][key][1]} <br><p class="lightDark">    ${compare_str} ${PRD[PI][key][2]}</p>`;
		}
	}
	// PRD_str = PRD_str.slice(0, -4);

	let URD_str = '';
	idx = 1
	for(let PI in URD) {
		// 添加 icon 标识的代码
		// URD[PI][0]
    let compare_str = URD[PI][0] === 0 ? 'worse than' : 'better than'
    if(URD[PI][2] === URD[PI][1]) {
      compare_str = "same as"
    }
    let imgStr = `<img class="dynamic-image" src="${URD[PI][0]===1 ? 'app/assets/report-state/1.png' : 'app/assets/report-state/0.png'}" alt="">`;
    let type = PI.split('_')[1];
    let type_str = type === 'C' ? 'consistency prob.-' : 'avg. dissimilarity-';
		URD_str += `${imgStr} ${PI.split('_')[0]}: ${type_str}${URD[PI][2]} <br><p class="lightDark">    ${compare_str} ${URD[PI][1]}</p>`;
	}
	// URD_str = URD_str.slice(0, -4);

	// 新增：处理未定义的指标（只显示未达成的）
	if(URD_extra) {
		for(let PI in URD_extra) {
			const data = URD_extra[PI];
			// 跳过已达成的
			if(data[0] === 1) {
				continue;
			}
			const meta = URD_extra_meta[PI];
			const imgStr = `<img class="dynamic-image" src="app/assets/report-state/0.png" alt="">`;
			let type = PI.split('_')[1];
			let type_str = type === 'C' ? 'consistency prob.-' : 'avg. dissimilarity-';
			let metricName = PI.split('_')[0];
			URD_str += `${imgStr} <strong>${metricName}</strong> (auto-evaluated): ${type_str}${data[2]} <br><p class="lightDark">    worse than ${data[1]}</p>`;
		}
	}

  const content = {
    'formulated-dp-scheme': ADS_str,
    'privacy-preservation-declaration': PRD_str,
    'utility-maintenance-declaration': URD_str
  };

  // 更新所有内容区域
  Object.keys(content).forEach(id => {
    const element = document.getElementById(id);
    if (element) element.innerHTML = content[id];
  });
}

// 将 DPECharts 作为全局变量暴露出来
if (typeof window !== 'undefined') {
    window.DPECharts = DPECharts;
}

// const a = new DPECharts(undefined);
// // // console.log(a.DPKnobEpsilonRecommendationFromPrivacy([0, 0.56]))