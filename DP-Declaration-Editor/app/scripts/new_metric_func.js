// metric func

// base func
function SUM(data) {
    return data.reduce((accumulator, currentValue) => accumulator + currentValue, 0);
}

function Get_Metric_Func(metric) {
    return window[metric];
}
function laplaceNoise(scale) {
    let u = Math.random() - 0.5;
    return -scale * Math.sign(u) * Math.log(1 - 2 * Math.abs(u));
}
function addLaplaceNoiseToArray(array, scale) {
    return array.map(value => value + laplaceNoise(scale));
}
function find_two_largest(nums) {
    if (nums.length < 2) {
        return [null, null];  // 如果数组长度不足2，返回 [null, null]
    }

    let first = -Infinity, second = -Infinity;
    for (let num of nums) {
        if (num > first) {
            second = first;
            first = num;
        } else if (num > second) {
            second = num;
        }
    }
    return [first, second];
}
function calculate_standardized_skewness(data) {
    const n = data.length;
    const mean = data.reduce((sum, value) => sum + value, 0) / n;

    // 计算每个数据点与均值的三次差异和二次差异
    const thirdMoment = data.reduce((sum, value) => sum + Math.pow(value - mean, 3), 0) / n;
    const secondMoment = data.reduce((sum, value) => sum + Math.pow(value - mean, 2), 0) / n;

    // 计算标准化偏度系数
    const skewnessCoefficient = thirdMoment / Math.pow(secondMoment, 1.5);
    return skewnessCoefficient;
}

function calculateKurtosis(data) {
    if (data.length < 4) {
        return -3;
        // throw new Error("数据长度至少需要 4 个元素");
    }

    // 计算均值
    const mean = data.reduce((acc, val) => acc + val, 0) / data.length;

    // 计算方差（无偏估计，分母为 n-1）
    const variance = data.reduce((acc, val) => acc + Math.pow(val - mean, 2), 0) / (data.length - 1);

    // 计算四阶中心矩（无偏估计，分母为 n）
    const fourthMoment = data.reduce((acc, val) => acc + Math.pow(val - mean, 4), 0) / data.length;

    // 计算峰态（Fisher 峰态，默认减去 3）
    const kurtosis = fourthMoment / Math.pow(variance, 2) - 3;

    return kurtosis;
}
function calculate_discreteness(data) {
    // 计算方差
    const mean = data.reduce((acc, val) => acc + val, 0) / data.length;
    const variance = data.reduce((acc, val) => acc + Math.pow(val - mean, 2), 0) / data.length;

    return variance;
}
function find_two_minimum(nums) {
    if (nums.length < 2) {
        return [null, null];  // 如果数组长度不足2，返回 [null, null]
    }

    let first = Infinity, second = Infinity;
    for (let num of nums) {
        if (num < first) {
            second = first;
            first = num;
        } else if (num < second) {
            second = num;
        }
    }
    return [first, second];
}

function calculatePercentile(data, percentile) {
    data.sort((a, b) => a - b); // 先对数组排序
    const index = (percentile / 100) * (data.length - 1);
    const lower = Math.floor(index);
    const upper = lower + 1;
    const weight = index - lower;

    if (upper >= data.length) {
        return data[lower];
    }
    return data[lower] * (1 - weight) + data[upper] * weight;
}

// O: get special element Idx
function maxID_C(data) {
    if (data.length === 0) {
        throw new Error("数组不能为空");
    }

    let maxIndex = 0;
    let maxValue = data[0];

    for (let i = 1; i < data.length; i++) {
        if (data[i] > maxValue) {
            maxValue = data[i];
            maxIndex = i;
        }
    }
    return maxIndex;
}
function minID_C(data) {
    if (data.length === 0) {
        throw new Error("Array is empty");
    }

    let minIndex = 0;
    let minValue = data[0];

    for (let i = 1; i < data.length; i++) {
        if (data[i] < minValue) {
            minValue = data[i];
            minIndex = i;
        }
    }
    return minIndex;
}
function outliersID_C(data) {
    // 计算第1四分位数 Q1 和 第3四分位数 Q3
    const Q1 = calculatePercentile(data, 25);
    const Q3 = calculatePercentile(data, 75);

    // 计算IQR
    const IQR = Q3 - Q1;

    // 确定异常值的上下界限
    const lowerBound = Q1 - 1.5 * IQR;
    const upperBound = Q3 + 1.5 * IQR;

    // 标记出异常值
    const outliers = data.reduce((acc, x, i) => {
        if (x < lowerBound || x > upperBound) {
            acc.push(i); // 记录异常值的索引
        }
        return acc;
    }, []);

    return outliers;
}
function rank_C(data) {
    const sortedIndex = data
        .map((value, index) => ({value, index})) // 保留原始索引
        .sort((a, b) => a.value - b.value) // 按值排序
        .map(({index}) => index); // 提取排序后的索引
    return sortedIndex;
}

// cluster 暂不实现
// function clustersID_C(data) {
//   // 将数据转换为二维数组格式 [[val1], [val2], ...]
//   const { KMeans } = ML.KMeans;
//   const formatData = (arr) => arr.map((x) => [x]);
//
//   // 转换输入数据
//   const array = formatData(data);
//
//   // 执行 MeanShift 聚类
//   const options = { bandwidth: 2 }; // 需根据数据调整 bandwidth 参数
//   const clusters = new KMeans(options);
//
//
//   const labels = clusters.cluster(array);
//   return labels
// }

function Multi_O(data, metric, epsilon, time) {
    let ret = [];
    let func = Get_Metric_Func(metric);
    for(let i = 0;i<time;i++) {
        let noise_data = addLaplaceNoiseToArray(data, 1 / epsilon)
        const func_ret1 = func(data);
        const func_ret2 = func(noise_data);
        if(Array.isArray(func_ret1)) {
            ret.push(JSON.stringify(func_ret1) === JSON.stringify(func_ret2) ? 0 : 1)
        }
        else {
            ret.push(func_ret1 === func_ret2 ? 0 : 1)
        }
    }
    return 1 - SUM(ret) / ret.length;
}

// O: get recommended epsilon
function binarySearch_O_utility(data, metric, percent) {
    let time = 2000
    let precision = 0.01
    let [left, right] = [0.01, 1.00];
    while (left < right) {
        let mid = (left + right) / 2;
        mid = parseFloat(mid.toFixed(2))
        let P_v = Multi_O(data, metric, mid, time);
        if (P_v < parseFloat(percent.probability.split('%')[0])/100) {
            left = parseFloat((mid + 0.01).toFixed(2));

        } else {
            right = mid;
        }
    }
    return right;
}
function get_O_utility(data, metric, epsilon) {
    let time = 2000
    let P_v = Multi_O(data, metric, epsilon, time);
    return [P_v];
}

//-----------------------------------------------------------------------\\

// S: significance_S
function maxID_S(data) {
    const [max1, max2] = find_two_largest(data);
    const p = max1 / data.reduce((sum, val) => sum + val, 0) + 1 - max2 / max1;
    return p;
}
function minID_S(data) {
    const [min1, min2] = find_two_minimum(data);
    let p;
    if(min1 !== 0) {
        p = Math.max(...data) / min1 + min2 / min1;
    }
    else {
        p = 0;
    }
    return p;
}
function outliersID_S(data) {
        // 计算均值和标准差的辅助函数
    function calculateStats(arr) {
        const mean = arr.reduce((sum, value) => sum + value, 0) / arr.length;
        const std = Math.sqrt(arr.reduce((sum, value) => sum + Math.pow(value - mean, 2), 0) / arr.length);
        return { mean, std };
    }

    // 计算数据的均值和标准差
    const { mean: mean1, std: std1 } = calculateStats(data);

    // 计算每个元素与均值的最大差异数值的绝对值
    const diff1 = std1 !== 0 ? Math.max(...data.map(value => Math.abs(value - mean1))) / std1 : 0;
    // 返回两个列表的差值绝对值
    return diff1;
}
// function clustersID_S(data) {
//   const { KMeans } = ML.KMeans;
//   // 将数据转换为二维数组格式 [[val1], [val2], ...]
//   const formatData = (arr) => arr.map((x) => [x]);
//
//   // 转换输入数据
//   const array = formatData(data);
//
//   const ans = KMeans(array, 2);
//
//
//   const labels = ans.clusters;
//
//   let cluster_centers = clusters.centroids;
//
//   // 计算聚类得分（模拟 `get_cluster_store` 的逻辑）
//   const getClusterScore = (data, labels, centers) => {
//     // 示例逻辑：计算所有点到所属聚类中心的平均距离平方和
//     let totalDistance = 0;
//     for (let i = 0; i < data.length; i++) {
//       const point = data[i];
//       const clusterIdx = labels[i];
//       const center = centers[clusterIdx];
//       // 计算欧氏距离平方（二维数据简化版）
//       const distance = Math.pow(point[0] - center[0], 2);
//       totalDistance += distance;
//     }
//     return totalDistance / data.length; // 返回平均距离平方
//   };
//   const score = getClusterScore(array, labels, cluster_centers);
//   return score;
// }

function Multi_S(data, metric, epsilon, time) {
    let ret = [];
    let func = Get_Metric_Func(metric);
    for(let i = 0;i<time;i++) {
        let noise_data = addLaplaceNoiseToArray(data, 1 / epsilon)
        const func_ret1 = func(data);
        const func_ret2 = func(noise_data);
        ret.push(Math.abs(func_ret1-func_ret2));
    }
    return SUM(ret) / ret.length;
}

// S: get recommended epsilon
function binarySearch_S_utility(data, metric, scope) {
    let curV = Get_Metric_Func(metric)(data);
    let scopeV;
    if(/^\d+(\.\d+)?%$/.test(scope)) {
        scope = parseFloat(scope.match(/^(\d+(\.\d+)?)%$/)[1]) / 100;
        scopeV = curV  * scope;
    }
    else {
        scopeV = scope;
    }
    let time = 2000
    let precision = 0.01
    let [left, right] = [0.01, 1.00];
    while (parseFloat((right - left).toFixed(2)) > precision) {
        let mid = (left + right) / 2;
        mid = parseFloat(mid.toFixed(2))
        let f = Multi_S(data, metric, mid, time);
        if (f < scopeV) {
            right = mid;
        } else {
            left = mid;
        }
    }

    return right;
}

function get_S_utility(data, metric, epsilon) {
    let time = 2000
    let curV = Get_Metric_Func(metric)(data);
    let f = Multi_S(data, metric, epsilon, time);
    return [f, curV];
}


//----------------------------------------------------------------------------------\\
// T: get percent and scope
function skewness_C(data, noise_data, scope) {
    let s1 = calculate_standardized_skewness(data);
    let s2 = calculate_standardized_skewness(noise_data);
    return Math.abs(s1-s2) < s1*scope ? 1 : 0
}

function discreteness_C(data, noise_data, scope) {
    let d1 = calculate_discreteness(data);
    let d2 = calculate_discreteness(noise_data);
    return Math.abs(d1-d2) < d1*scope ? 1 : 0
}

function heavyTailedness_C(data, noise_data, scope) {
    let hv1 = calculateKurtosis(data);
    let hv2 = calculateKurtosis(noise_data);
    return Math.abs(hv1 - hv2) < scope*hv1 ? 1 : 0;
}

function maximum_C(data, noise_data, scope) {
    let max1 = Math.max(...data);
    let max2 = Math.max(...noise_data);
    return Math.abs(max1-max2) < scope ? 1 : 0;
}

function minimum_C(data, noise_data, scope) {
    let min1 = Math.min(...data);
    let min2 = Math.min(...noise_data);
    return Math.abs(min1-min2) < scope ? 1 : 0;
}

function outlineL2_C(data, noise_data, scope) {
    let outlineL2 = data.reduce((sum, value, index) => {
        return sum + Math.pow(value - noise_data[index], 2);
    }, 0);
    return outlineL2 < scope ? 0 : 1;
}

function outlineL1_C(data, noise_data, scope) {
    let outlineL1 = data.reduce((acc, value, index) => acc + Math.abs(value - noise_data[index]), 0);
    return outlineL1 < scope ? 0 : 1;
}

function Multi_T(data, metric, scope, mid, time) {
    let ret = [];
    let func = Get_Metric_Func(metric);
    for(let i = 0;i<time;i++) {
        let noise_data = addLaplaceNoiseToArray(data, 1 / mid)
        ret.push(func(data, noise_data, scope));
    }
    return SUM(ret) / ret.length;
}
function binarySearch_T_utility(data, metric, percent, scope) {
    let time = 2000
    let [left, right] = [0.01, 1.00];
    let precision = 0.01;
    while (parseFloat((right - left).toFixed(2)) > precision) {
        let mid = (left + right) / 2;
        mid = parseFloat(mid.toFixed(2))
        let P_v = Multi_T(data, metric, scope, mid, time);
        if (P_v > percent) {
            left = mid;
        } else {
            right = mid;
        }
    }

    return right;
}
function get_T_utility(data, metric, epsilon, scope) {
    let time = 2000
    let P_v = Multi_T(data, metric, scope, epsilon, time);
    return [P_v, scope];
}



// V: get scope
function skewness_S(data, noise_data=undefined) {
    let skew1 = calculate_standardized_skewness(data);
    if(noise_data===undefined) {
        return skew1;
    }
    let skew2 = calculate_standardized_skewness(noise_data);
    return Math.abs(skew1 - skew2)
}

function discreteness_S(data, noise_data=undefined) {
    let Disc1 = calculate_discreteness(data);
    if(noise_data===undefined) {
        return Disc1;
    }
    let Disc2 = calculate_discreteness(noise_data);
    return Math.abs(Disc1 - Disc2)
}

function heavyTailedness_S(data, noise_data=undefined) {
    let hv1 = calculateKurtosis(data);
    if(noise_data===undefined) {
        return hv1;
    }
    let hv2 = calculateKurtosis(noise_data);
    return Math.abs(hv1 - hv2);
}

function rank_S(data, noise_data=undefined) {
    const sortedIndex1 = data
        .map((value, index) => ({value, index})) // 保留原始索引
        .sort((a, b) => a.value - b.value) // 按值排序
        .map(({index}) => index); // 提取排序后的索引
    let sortedIndex2
    if(noise_data !== undefined) {
        sortedIndex2 = noise_data
            .map((value, index) => ({value, index}))
            .sort((a, b) => a.value - b.value)
            .map(({index}) => index);
    }
    let ret = 0;
    if(noise_data !== undefined) {
        for (let i in sortedIndex1) {
            ret += Math.abs(sortedIndex1[i] - sortedIndex2[i]);
        }
    }
    return ret;
}

function maximum_S(data, noise_data=undefined) {
    let max1 = Math.max(...data);
    if(noise_data===undefined) {
        return max1;
    }
    let max2 = Math.max(...noise_data);
    return Math.abs(max1-max2);
}

function minimum_S(data, noise_data=undefined) {
    let min1 = Math.min(...data);
    if(noise_data===undefined) {
        return min1;
    }
    let min2 = Math.min(...noise_data);
    return Math.abs(min1-min2);
}

function Outliers_value_S(data, noise_data) {

}
function outlineL2_S(data, noise_data=undefined) {
    const mean = arr => arr.reduce((a, b) => a + b, 0) / arr.length;
    if(noise_data === undefined) {
        return mean(data) * mean(data);
    }
    return data.reduce((sum, value, index) => {
        return sum + Math.pow(value - noise_data[index], 2);
    }, 0);
}
function outlineL1_S(data, noise_data) {
    const average = arr => arr.reduce((a, b) => a + b, 0) / arr.length;
    if(noise_data === undefined) {
        return average(data)
    }
    return data.reduce((acc, value, index) => acc + Math.abs(value - noise_data[index]), 0);
}
function Multi_V(data, metric, mid, time) {
    let ret = [];
    let func = Get_Metric_Func(metric);
    for(let i = 0;i<time;i++) {
        let noise_data = addLaplaceNoiseToArray(data, 1 / mid)
        ret.push(func(data, noise_data));
    }
    return SUM(ret) / ret.length;
}
function binarySearch_V_utility(data, metric, scope) {
    let time = 2000
    let curV = Get_Metric_Func(metric)(data);
    let [left, right] = [0.01, 1.00];
    let precision = 0.01;
    let scopeV;
    if(/^\d+(\.\d+)?%$/.test(scope)) {
        scope = parseFloat(scope.match(/^(\d+(\.\d+)?)%$/)[1]) / 100;
        scopeV = curV  * scope;
    }
    else {
        scopeV = scope;
    }
    while (parseFloat((right - left).toFixed(2)) > precision) {
        let mid = (left + right) / 2;
        mid = parseFloat(mid.toFixed(2))
        let f = Multi_V(data, metric, mid, time);
        if (f < scopeV) {
            right = mid;
        } else {
            left = mid;
        }
    }

    return right;
}
function get_V_utility(data, metric, epsilon) {
    let time = 2000;
    let f = Multi_V(data, metric, epsilon, time);
    let curV = Get_Metric_Func(metric)(data);
    return [f, curV];
}

function DPKnobEpsilonRecommendationFromUtility(data, metric, metric_type, input) {
    // console.log('xxxx')
    let Func = window[`binarySearch_${metric_type}_utility`];
    return Func(data, metric, ...input);
}

function getEpsilonAchieved(data, metric, type, epsilon, other=null) {
    let Func = window[`get_${type}_utility`];
    if(type === 'T') {
        return Func(data, metric, epsilon, other);
    }
    else {
        return Func(data, metric, epsilon);
    }
    
}
// MaxID_O
// MaxSignificance_S
// MinID_O
// MinSignificance_S
// OutliersElement_O
// OutliersSignificance
// Skewness_T
// Skewness_V
// Discreteness_T
// Discreteness_V
// HeavyTailedness_T
// HeavyTailedness_V
// RankID_O
// RankID_V
//



let metrics = [
           'maxID', 'minID',
           'outliersID',
           'skewness',
           'discreteness',
           'heavyTailedness',
           'rank',
           'maximum', 'minimum',
           'clustersID_C', 'clustersID_S',
           'outlineL2', 'outlineL1'
]

    // utility_extra_epsilon 0.2
    // O [percent]
    // S [scope]
    // T [percent, scope]
    // V [scope]

let insight_type_map = {
    'maxID': 'OS',
    'minID': 'OS',
    'outliersID': 'OS',
    'skewness': 'TV',
    'discreteness': 'TV',
    'heavyTailedness': 'TV',
    'rank': 'OV',
    'maximum': 'TV',
    'minimum': 'TV',
    'outliers_value': 'TV',
    'clustersID': 'OS',
    'outlineL2': 'TV',
    'outlineL1': 'TV',
}
let metric_type_Map = {
    'O': 'C',
    'T': 'C',
    'S': 'S',
    'V': 'S'
}
function input_generator() {
    let All_privacy_setting = [
        {
            "privacy": ""
        },
        {
            "privacy": [
                {
                    'targetInformation': 'sales',
                    'securityLevel': 'low'
                }
            ]
        },
        {
            "privacy": [
                {
                    'targetInformation': 'sales',
                    'securityLevel': 'medium'
                }
            ]
        },
        {
            "privacy": [
                {
                    'targetInformation': 'sales',
                    'securityLevel': 'high'
                }
            ]
        },
        {
            "privacy": [
                {
                    'targetInformation': 'sales',
                    'privacyBudget': 'low'
                }
            ]
        },

        {
            "privacy": [
                {
                    'targetInformation': 'sales',
                    'privacyBudget': 'medium'
                }
            ]
        },

        {
            "privacy": [
                {
                    'targetInformation': 'sales',
                    'privacyBudget': 'high'
                }
            ]
        },

        {
            "privacy": [
                {
                    'targetInformation': 'sales',
                    'privacyBudget': 0.5
                }
            ]
        },
        {
            "privacy": [
                {
                    'targetInformation': 'sales',
                    'attackSuccRate': 'low'
                }
            ]
        },
        {
            "privacy": [
                {
                    'targetInformation': 'sales',
                    'attackSuccRate': 'medium'
                }
            ]
        },

        {
            "privacy": [
                {
                    'targetInformation': 'sales',
                    'attackSuccRate': 'high'
                }
            ]
        },

        {
            "privacy": [
                {
                    'targetInformation': 'sales',
                    'attackSuccRate': '40%'
                }
            ]
        }
    ]
    let All_utility_setting = [];
    // // console.log(metrics);
    for(let metric of metrics) {
        if(insight_type_map[metric] === 'OS' || insight_type_map[metric] === 'OV') {
            All_utility_setting.push({
                'utility': [
                    {
                        'insight': metric,
                        'consistency': '',
                        'similarity': ''
                    }
                ]
            })
            All_utility_setting.push({
                'utility': [
                    {
                        'insight': metric,
                        'consistency': 'low',
                        'similarity': 'low'
                    }
                ]
            })
            All_utility_setting.push({
                'utility': [
                    {
                        'insight': metric,
                        'consistency': '50%',
                        'similarity': '50%'
                    }
                ]
            })
            All_utility_setting.push({
                'utility': [
                    {
                        'insight': metric,
                        'consistency': '50%',
                        'similarity': 10
                    }
                ]
            })
            All_utility_setting.push({
                'utility': [
                    {
                        'insight': metric,
                        'consistency': '50%',
                    }
                ]
            })
        }
        else if(insight_type_map[metric] === 'TV') {
            All_utility_setting.push({
                'utility': [
                    {
                        'insight': metric,
                        'consistency': '',
                        'similarity': ''
                    }
                ]
            })
            All_utility_setting.push({
                'utility': [
                    {
                        'insight': metric,
                        'consistency': 'low',
                        'similarity': 'low'
                    }
                ]
            })
            All_utility_setting.push({
                'utility': [
                    {
                        'insight': metric,
                        'consistency': {
                            'scope': '50%',
                            'percentage': '50%'
                        },
                        'similarity': '50%'
                    }
                ]
            })
            All_utility_setting.push({
                'utility': [
                    {
                        'insight': metric,
                        'consistency': {
                            'scope': 10,
                            'percentage': 'low'
                        },
                        'similarity': 10
                    }
                ]
            })
            All_utility_setting.push({
                'utility': [
                    {
                        'insight': metric,
                        'consistency': {
                            'scope': '',
                            'percentage': ''
                        },
                        'similarity': ''
                    }
                ]
            })
            All_utility_setting.push({
                'utility': [
                    {
                        'insight': metric,
                        'consistency': {
                            'scope': 'low',
                            'percentage': ''
                        },
                    }
                ]
            })
        }
    }

    // for(let insight of Object.keys(insight_map)) {
    //     All_utility_setting.push({
    //         'utility': {
    //             "insights": [insight]
    //         }
    //     })
    // }
    let ret = [];
    for(let ps of All_privacy_setting) {
        for(let us of All_utility_setting) {
            let curs = {
                'privacy': ps['privacy'],
                'utility': us['utility']
            }
            ret.push(curs);
        }
    }
    return ret
}
function echarts_input_generator() {
    return [
        {
            tooltip: {
                trigger: 'axis',
                axisPointer: {
                    type: 'shadow'
                }
            },
            legend: {
                data: ['Income >50K', 'Income <=50K'],
                top: 20,
                textStyle: {
                    fontSize: 14
                }
            },
            grid: {
                left: '3%',
                right: '4%',
                bottom: '4%',
                containLabel: true
            },
            xAxis: {
                type: 'category',
                data: ['19-30', '31-40', '41-50', '51-60', '61-70', 'Greater than 70'],
                axisLabel: {
                    fontSize: 12,
                    interval: 0
                },
                name: 'Age Group',
                nameLocation: 'medium',
                nameGap: 25,
                nameTextStyle: {
                    fontSize: 14,
                    fontWeight: 'bold'
                }
            },
            yAxis: {
                type: 'value',
                name: 'Number of People',
                nameTextStyle: {
                    fontSize: 14,
                    fontWeight: 'bold'
                },
                axisLabel: {
                    fontSize: 12
                }
            },
            series: [
                {
                    name: 'Income >50K',
                    type: 'line',
                    data: [511, 2309, 2662, 1707, 539, 113],
                    itemStyle: {
                        color: '#4E79A7'
                    },
                    lineStyle: {
                        width: 3
                    },
                    symbolSize: 8,
                    label: {
                        show: true,
                        position: 'top',
                        fontSize: 12
                    }
                },
                {
                    name: 'Income <=50K',
                    type: 'line',
                    data: [8255, 6304, 4513, 2711, 1476, 516],
                    itemStyle: {
                        color: '#E15759'
                    },
                    lineStyle: {
                        width: 3
                    },
                    symbolSize: 8,
                    label: {
                        show: true,
                        position: 'top',
                        fontSize: 12
                    }
                }
            ],
            title: {
                text: 'Income Distribution Across Age Groups',
                left: 'center',
                // top: 20,
                textStyle: {
                    fontSize: 18,
                    fontWeight: 'bold'
                }
            }
        },
        {
            tooltip: {
                trigger: 'axis',
                axisPointer: {
                    type: 'shadow'
                },
                formatter: function(params) {
                    let result = params[0].axisValue + '<br/>';
                    let totalHigh = 0;
                    let totalLow = 0;

                    params.forEach(param => {
                        result += `${param.seriesName}: ${param.value}<br/>`;
                        if(param.seriesName.includes('>50K')) {
                            totalHigh += param.value;
                        } else {
                            totalLow += param.value;
                        }
                    });

                    result += `<hr style="margin: 5px 0;border-top: 1px dashed #ccc;">`;
                    result += `高收入总计: ${totalHigh}<br/>`;
                    result += `低收入总计: ${totalLow}<br/>`;
                    result += `合计: ${totalHigh + totalLow}`;

                    return result;
                }
            },
            legend: {
                data: ['Male > 50K', 'Female > 50K', 'Male <= 50K', 'Female <= 50K'],
                top: 20
            },
            grid: {
                left: '3%',
                right: '4%',
                bottom: '0%',
                top: '15%',
                containLabel: true
            },
            xAxis: {
                type: 'category',
                data: ['Not-in-family', 'Unmarried', 'Own-child', 'Other-relative', 'Husband', 'Wife'],
                axisLabel: {
                    interval: 0,
                    rotate: 30
                }
            },
            yAxis: {
                type: 'value',
                name: 'count',
                axisLine: {
                    show: true
                },
                axisLabel: {
                    formatter: '{value}'
                }
            },
            series: [
                {'name': 'Male > 50K', 'data': [572, 106, 42, 23, 5918, 1], 'stack': 'high'},
                {'name': 'Female > 50K', 'data': [284, 112, 25, 14, 0, 744], 'stack': 'high'},
                {'name': 'Male <= 50K', 'data': [3858, 686, 2781, 528, 7274, 1], 'stack': 'high'},
                {'name': 'Female <= 50K', 'data': [3591, 2542, 2220, 416, 1, 822], 'stack': 'high'},
            ].map(item => ({
                ...item,
                type: 'bar',
                emphasis: {
                    focus: 'series'
                },
                itemStyle: {
                    // 为不同系列设置不同颜色
                    color: function(params) {
                        const colors = {
                            'Male > 50K': '#5470C6',
                            'Female > 50K': '#EE6666',
                            'Male <= 50K': '#91CC75',
                            'Female <= 50K': '#FAC858'
                        };
                        return colors[params.seriesName];
                    }
                },
                label: {
                    show: true,
                    position: 'inside',
                    formatter: function(params) {
                        // 只显示非零值
                        return params.value > 0 ? params.value : '';
                    }
                }
            }))
        },
        {
            title: {
                text: `高收入人群婚姻状况`,
                subtext: '收入>50K的人群婚姻状态分布',
                left: 'center',
                textStyle: {
                    fontSize: 18,
                    fontWeight: 'bold'
                }
            },
            tooltip: {
                trigger: 'item',
                formatter: '{a} <br/>{b}: {c} ({d}%)'
            },
            legend: {
                orient: 'vertical',
                left: 'left',
                data: [{'name': 'Married-civ-spouse', 'value': 6692}, {'name': 'Never-married', 'value': 491}, {'name': 'Divorced', 'value': 463}, {'name': 'Other', 'value': 195}].map(item => item.name),
                textStyle: {
                    fontSize: 12
                }
            },
            series: [
                {
                    name: '婚姻状况',
                    type: 'pie',
                    radius: ['50%', '70%'],
                    avoidLabelOverlap: false,
                    itemStyle: {
                        borderRadius: 10,
                        borderColor: '#fff',
                        borderWidth: 2
                    },
                    label: {
                        show: true,
                        formatter: '{b}: {c} ({d}%)',
                        fontSize: 12
                    },
                    emphasis: {
                        label: {
                            show: true,
                            fontSize: '14',
                            fontWeight: 'bold'
                        }
                    },
                    labelLine: {
                        show: true
                    },
                    data: [{'name': 'Married-civ-spouse', 'value': 6692}, {'name': 'Never-married', 'value': 491}, {'name': 'Divorced', 'value': 463}, {'name': 'Other', 'value': 195}],
                    // 漂亮的颜色方案
                    color: ['#5470C6', '#91CC75', '#FAC858', '#EE6666', '#73C0DE', '#3BA272', '#FC8452', '#9A60B4']
                }
            ]
        },

    
    
    ]
}

let inputMap = {
    'O': [[0.5]],
    'S': [[0.5], ['50%']],
    'T': [[0.5, 0.1]],
    'V': [[0.5], ["50%"]]
}

let insightConvertMap ={

}


let A = [10,20,30,40,50,60,70,80,90,100]
// // console.log(clustersID_C(A));
// // console.log(clustersID_S(A));

for(let metric of metrics) {
    let insight_type = insight_type_map[metric];
    // // console.log(metric)
    // // console.log(metric, DPKnobEpsilonRecommendationFromUtility(A, metric+'_'+metric_type_Map[insight_type[0]], insight_type[0], inputMap[insight_type[0]][0]));
    // // console.log(metric, DPKnobEpsilonRecommendationFromUtility(A, metric+'_'+metric_type_Map[insight_type[1]], insight_type[1], inputMap[insight_type[1]][0]));
}
function calculateConfidenceInterval(data, confidenceLevel = 0.95) {
    // 对数据进行排序
    const sortedData = [...data].sort((a, b) => a - b);

    // 计算分位数的索引
    const lowerIndex = Math.floor((1 - confidenceLevel) / 2 * data.length);
    const upperIndex = Math.ceil((1 + confidenceLevel) / 2 * data.length);

    // 获取置信区间
    const lowerBound = sortedData[lowerIndex];
    const upperBound = sortedData[upperIndex];

    return { lowerBound, upperBound };
}

function getErrorData(data, epsilon, algorithm) {
    let time = 200;
    let ErrorDataList = []
    for(let i=0; i<time; i++) {
        let noise_data = getNoisyValues(algorithm, data, epsilon, 1);
        let errorData = noise_data.map((d, i) => {
            return data[i]-d;
        })
        ErrorDataList.push(errorData);
    }
    // 计算每个数据点的均值、标准差和 95% 置信区间
    const ret = ErrorDataList[0].map((_, index) => {
        // 提取每个数据点的所有误差值
        const errors = ErrorDataList.map(errorData => errorData[index]);
        // 计算均值
        // const mean = errors.reduce((sum, value) => sum + value, 0) / errors.length;
        // // 计算标准差
        // const variance = errors.reduce((sum, value) => sum + Math.pow(value - mean, 2), 0) / errors.length;
        // const stdDev = Math.sqrt(variance);
        //
        // // 计算 95% 置信区间（假设正态分布）
        // const confidenceLevel = 1.96; // 95% 置信水平的 Z 值
        // const marginOfError = confidenceLevel * (stdDev / Math.sqrt(errors.length));
        const ConfidenceInterval = calculateConfidenceInterval(errors);
        // 返回误差条数据
        return [
            index,
            data[index]+ConfidenceInterval['lowerBound'], // 置信区间下界
            data[index]+ConfidenceInterval['upperBound'], // 置信区间上界
        ];
    });
    return ret;
}

/**
 * 为柱状图添加 error bar
 * @param {Object} barOption - 原始的柱状图 ECharts 配置对象
 * @param {Array} errorData - error bar 的数据，格式为 [error1, error2, ...]
 * @returns {Object} - 包含 error bar 的新 ECharts 配置对象
 */
function addErrorBarToBarChart(barOption, errorData) {
    let temp = JSON.parse(JSON.stringify(barOption));
    temp['series'].push({
      type: 'custom',
      name: 'error',
      itemStyle: {
        borderWidth: 1.5
      },
      renderItem: function (params, api) {
        var xValue = api.value(0);
        var highPoint = api.coord([xValue, api.value(1)]);
        var lowPoint = api.coord([xValue, api.value(2)]);
        var halfWidth = api.size([1, 0])[0] * 0.1;
        var style = api.style({
          stroke: api.visual('color'),
          fill: undefined
        });
        return {
          type: 'group',
          children: [
            {
              type: 'line',
              transition: ['shape'],
              shape: {
                x1: highPoint[0] - halfWidth,
                y1: highPoint[1],
                x2: highPoint[0] + halfWidth,
                y2: highPoint[1]
              },
              style: style
            },
            {
              type: 'line',
              transition: ['shape'],
              shape: {
                x1: highPoint[0],
                y1: highPoint[1],
                x2: lowPoint[0],
                y2: lowPoint[1]
              },
              style: style
            },
            {
              type: 'line',
              transition: ['shape'],
              shape: {
                x1: lowPoint[0] - halfWidth,
                y1: lowPoint[1],
                x2: lowPoint[0] + halfWidth,
                y2: lowPoint[1]
              },
              style: style
            }
          ]
        };
      },
      encode: {
        x: 0,
        y: [1, 2]
      },
      data: errorData,
      z: 100
    });
    return temp;
}
